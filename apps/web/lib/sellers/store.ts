import "server-only";

import { cache } from "react";
import { getCurrentSession, updateSession } from "@/lib/auth/session";
import { findAppUserByIdentity } from "@/lib/auth/account";
import { getNotificationReadStateMap } from "@/lib/notifications/store";
import {
  getReminderStage,
  getReminderStageLabel
} from "@/lib/orders/schedule";
import {
  appendSellerReadyMarker,
  isOrderMarkedReadyFromNotes
} from "@/lib/orders/workflow";
import { formatCurrency } from "@/lib/format";
import {
  getStoredLocalSellerProductPhotos,
  getStoredLocalSellerProducts,
  saveStoredLocalSellerProductPhotos,
  saveStoredLocalSellerProducts
} from "@/lib/products/local";
import {
  appendProductMetadata,
  extractProductMetadata,
  sanitizeProductMaxInstallments
} from "@/lib/products/metadata";
import { getSupabaseWriteClient } from "@/lib/supabase/server";
import {
  resolveProductPhotoUrl,
  uploadProductPhotoFiles,
  uploadSellerAvatarFile
} from "@/lib/supabase/storage";
import type {
  DbAppUserRow,
  DbEscrowStatus,
  DbOrderMilestoneRow,
  DbOrderRow,
  DbPaymentRow,
  DbPaymentMethodType,
  DbProductPhotoRow,
  DbProductRow,
  DbProductStatus,
  DbSellerAccountRequestRow,
  DbSellerNotificationPreferencesRow,
  DbSellerPaymentMethodRow,
  DbSellerProfileRow,
  DbVerificationStatus,
  DbWithdrawalRequestRow
} from "@/lib/supabase/types";
import type {
  SellerInventoryData,
  SellerInventoryItem,
  SellerInstallmentPayment,
  SellerNotificationsData,
  SellerNotificationItem,
  SellerNotificationPreferencesData,
  SellerNotificationSettings,
  SellerOrdersData,
  SellerOrderItem,
  SellerOrderStatus,
  SellerPaymentsData,
  SellerPaymentItem,
  SellerSettingsData,
  SellerPaymentStatus,
  SellerSalesData,
  SellerSaleItem,
  SellerWithdrawalItem,
  SellerListing,
  SellerListingFormValues
} from "@/lib/types";

type SellerDashboardStat = {
  label: string;
  value: string;
  description: string;
};

type SellerDashboardData = {
  sellerName: string;
  verificationLabel: string;
  stats: SellerDashboardStat[];
  listings: SellerListing[];
};

type SellerContext = {
  user: DbAppUserRow;
  profile: DbSellerProfileRow;
};

type SellerPaymentMethodMap = {
  orangeMoney: string | null;
  moovMoney: string | null;
  bankAccount: string | null;
};

export type SellerListingEditorContext = {
  sellerName: string;
  verificationLabel: string;
  storageMode: "supabase" | "local";
  activeReservationCount: number;
  criticalFieldsLocked: boolean;
  values: SellerListingFormValues;
  previewPhotos: {
    coverPhotoUrl: string | null;
    galleryPhotoUrls: string[];
  };
};

type SellerListingUploadInput = {
  coverFile?: File | null;
  galleryFiles?: File[];
  galleryOrderingTokens?: string[];
};

export type DeleteSellerListingPhotoResult =
  | {
      ok: true;
    }
  | {
      ok: false;
      errorCode: "not_allowed" | "not_found" | "save_failed";
    };

export type SaveSellerListingResult =
  | {
      ok: true;
      listingId: string;
      mode: "created" | "updated";
    }
  | {
      ok: false;
      errorCode:
        | "not_allowed"
        | "invalid_location"
        | "invalid_quantity"
        | "invalid_title"
        | "invalid_price"
        | "invalid_deposit"
        | "invalid_photos"
        | "listing_locked"
        | "not_found"
        | "save_failed";
    };

export type UpdateSellerListingAvailabilityResult =
  | {
      ok: true;
      listingId: string;
      slug: string | null;
      nextStatus: "published" | "paused";
    }
  | {
      ok: false;
      errorCode: "not_allowed" | "not_found" | "locked" | "sold_locked" | "save_failed";
    };

const ACTIVE_ORDER_STATUSES = new Set([
  "reservation_pending",
  "deposit_paid",
  "partially_paid",
  "fully_paid"
]);

const BLOCKED_ESCROW_STATUSES = new Set<DbEscrowStatus>([
  "funds_blocked",
  "awaiting_release",
  "disputed"
]);

const LOCKED_LISTING_FIELDS = [
  "title",
  "category",
  "species",
  "locationLabel",
  "saleMode",
  "quantityLabel",
  "priceFcfa",
  "depositAmountFcfa",
  "paymentEligible",
  "status"
] as const;

function buildActiveReservationCountByProductId(orders: DbOrderRow[]) {
  const activeReservationsByProductId = new Map<string, number>();

  for (const order of orders) {
    if (!ACTIVE_ORDER_STATUSES.has(order.order_status)) {
      continue;
    }

    const current = activeReservationsByProductId.get(order.product_id) ?? 0;
    activeReservationsByProductId.set(order.product_id, current + 1);
  }

  return activeReservationsByProductId;
}

async function getActiveReservationCountForProduct(input: {
  productId: string;
  sellerId?: string;
}) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return 0;
  }

  let query = supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("product_id", input.productId)
    .in("order_status", Array.from(ACTIVE_ORDER_STATUSES));

  if (input.sellerId) {
    query = query.eq("seller_id", input.sellerId);
  }

  const { count, error } = await query;

  if (error) {
    return 0;
  }

  return count ?? 0;
}

function isOrderMarkedReady(order: DbOrderRow) {
  return isOrderMarkedReadyFromNotes(order.notes);
}

function mapSaleMode(saleMode: DbProductRow["sale_mode"]) {
  return saleMode === "unit" ? "A l'unite" : "Par lot";
}

function mapProductStatus(status: DbProductStatus) {
  switch (status) {
    case "draft":
      return "brouillon";
    case "published":
      return "publie";
    case "paused":
      return "en pause";
    case "sold":
      return "vendu";
  }
}

function mapInventoryCategory(
  category: DbProductRow["category"]
): SellerInventoryItem["category"] {
  switch (category) {
    case "ovins":
      return "Ovins";
    case "caprins":
      return "Caprins";
    case "volailles":
      return "Volailles";
    case "bovins":
    default:
      return "Bovins";
  }
}

function formatFcfa(value: number) {
  return `${new Intl.NumberFormat("fr-FR").format(value).replace(/\u202f/g, " ")} FCFA`;
}

function formatSellerDate(value?: string | null) {
  if (!value) {
    return "-";
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(parsed);
}

function formatSellerOrderRef(orderId: string) {
  return `Commande #${orderId.slice(0, 8).toUpperCase()}`;
}

function mapSaleStatus(order: DbOrderRow): SellerSaleItem["status"] {
  if (order.order_status === "cancelled") {
    return "cancelled";
  }

  if (order.order_status === "completed") {
    return "delivered";
  }

  if (isOrderMarkedReady(order)) {
    return "delivery_scheduled";
  }

  if (order.order_status === "fully_paid") {
    return "paid";
  }

  return "in_progress";
}

function mapPaymentLabel(order: DbOrderRow) {
  switch (order.order_status) {
    case "cancelled":
      return "Annule";
    case "fully_paid":
    case "completed":
      return "Paye totalement";
    case "deposit_paid":
    case "partially_paid":
      return "Acompte recu";
    case "reservation_pending":
    default:
      return "Paiement en attente";
  }
}

function mapOrderTrackingStatus(order: DbOrderRow): SellerOrderStatus {
  if (order.order_status === "cancelled") {
    return "cancelled";
  }

  if (order.order_status === "completed") {
    return "delivered";
  }

  if (isOrderMarkedReady(order)) {
    return "delivery_scheduled";
  }

  switch (order.order_status) {
    case "reservation_pending":
      return "new";
    case "deposit_paid":
      return "confirmed";
    case "partially_paid":
    case "fully_paid":
      return "to_prepare";
    default:
      return "new";
  }
}

function mapOrderPaymentLabel(order: DbOrderRow) {
  switch (order.order_status) {
    case "cancelled":
      return "Rembourse";
    case "fully_paid":
    case "completed":
      return "Paye totalement";
    case "deposit_paid":
    case "partially_paid":
      return "Acompte recu";
    case "reservation_pending":
    default:
      return "Paiement a verifier";
  }
}

function mapPaymentStatus(input: {
  payment: DbPaymentRow;
  order?: DbOrderRow;
}): SellerPaymentStatus {
  if (input.payment.status === "refunded") {
    return "refunded";
  }

  if (input.payment.status !== "succeeded") {
    return "pending";
  }

  if (!input.order) {
    return "received";
  }

  if (input.order.order_status === "fully_paid" || input.order.order_status === "completed") {
    return "received";
  }

  if (input.order.order_status === "deposit_paid" || input.order.order_status === "partially_paid") {
    return "partial";
  }

  return "pending";
}

function mapPaymentMethod(payment: DbPaymentRow) {
  if (!payment.provider) {
    return "Orange Money";
  }

  if (payment.provider === "manual_v1") {
    return "Orange Money";
  }

  return payment.provider
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function mapOrderDeliveryLabel(order: DbOrderRow, status: SellerOrderStatus) {
  if (status === "cancelled") {
    return "-";
  }

  if (status === "delivered") {
    return "Livree";
  }

  if (order.event_date) {
    return formatSellerDate(order.event_date);
  }

  if (status === "delivery_scheduled") {
    return "Pret pour remise";
  }

  return "A planifier";
}

function mapDeliveryLabel(order: DbOrderRow, status: SellerSaleItem["status"]) {
  if (status === "cancelled") {
    return "-";
  }

  if (status === "delivered") {
    return "Livree";
  }

  if (order.event_date) {
    return formatSellerDate(order.event_date);
  }

  if (status === "delivery_scheduled") {
    return "Pret pour remise";
  }

  if (status === "paid") {
    return "A planifier";
  }

  return "En attente";
}

function mapVerificationStatus(status?: DbVerificationStatus | null) {
  switch (status) {
    case "verified":
      return "Verifie";
    case "suspended":
      return "Suspendu";
    case "pending":
      return "En verification";
    default:
      return "A connecter";
  }
}

function isMissingRelationError(error: { code?: string } | null | undefined) {
  return error?.code === "42P01";
}

function normalizeOptionalText(value: FormDataEntryValue | string | null | undefined) {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

function mapPaymentMethods(rows: DbSellerPaymentMethodRow[] | null | undefined, fallbackPhone: string) {
  const methods: SellerPaymentMethodMap = {
    orangeMoney: fallbackPhone || null,
    moovMoney: null,
    bankAccount: null
  };

  for (const row of rows ?? []) {
    if (row.method_type === "orange_money") {
      methods.orangeMoney = row.account_value;
    }

    if (row.method_type === "moov_money") {
      methods.moovMoney = row.account_value;
    }

    if (row.method_type === "bank_account") {
      methods.bankAccount = row.account_value;
    }
  }

  return methods;
}

function mapPrimaryPayoutLabel(methods: SellerPaymentMethodMap) {
  if (methods.orangeMoney) {
    return `Orange Money - ${methods.orangeMoney}`;
  }

  if (methods.moovMoney) {
    return `Moov Money - ${methods.moovMoney}`;
  }

  if (methods.bankAccount) {
    return `Compte bancaire - ${methods.bankAccount}`;
  }

  return null;
}

function mapNotificationSettings(
  row?: DbSellerNotificationPreferencesRow | null
): SellerNotificationSettings {
  return {
    orders: row?.order_notifications_enabled ?? true,
    payments: row?.payment_notifications_enabled ?? true,
    deliveries: row?.delivery_notifications_enabled ?? true,
    messages: row?.message_notifications_enabled ?? false
  };
}

function mapLivestockTypes(area?: string | null) {
  if (!area) {
    return ["Bovins", "Ovins", "Caprins"];
  }

  const parsed = area
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  return parsed.length > 0 ? parsed : ["Bovins", "Ovins", "Caprins"];
}

function createDefaultListingValues(): SellerListingFormValues {
  return {
    id: null,
    slug: null,
    title: "",
    category: "bovins",
    species: "",
    locationLabel: "",
    saleMode: "unit",
    quantityLabel: "1",
    ageEstimate: "",
    weightEstimate: "",
    priceFcfa: 0,
    depositAmountFcfa: 0,
    paymentEligible: true,
    maxInstallments: sanitizeProductMaxInstallments(),
    status: "published",
    summary: "",
    description: "",
    coverPhotoUrl: "",
    galleryPhotoUrls: []
  };
}

function parseQuantityCount(rawValue: string) {
  const match = rawValue.match(/\d+/);
  const parsed = match ? Number(match[0]) : Number(rawValue);

  if (!Number.isFinite(parsed)) {
    return 0;
  }

  return Math.max(0, Math.round(parsed));
}

function buildQuantityLabel(
  quantityCount: number,
  category: SellerListingFormValues["category"]
) {
  const safeCount = Math.max(1, quantityCount);

  switch (category) {
    case "bovins":
      return safeCount === 1 ? "1 bovin" : `${safeCount} bovins`;
    case "ovins":
      return safeCount === 1 ? "1 ovin" : `${safeCount} ovins`;
    case "caprins":
      return safeCount === 1 ? "1 caprin" : `${safeCount} caprins`;
    case "volailles":
      return safeCount === 1 ? "1 volaille" : `${safeCount} volailles`;
    default:
      return String(safeCount);
  }
}

function buildAutoListingTitle(input: {
  title: string;
  species: string;
  category: SellerListingFormValues["category"];
  locationLabel: string;
  quantityCount: number;
}) {
  const manualTitle = input.title.trim();

  if (manualTitle.length > 0) {
    return manualTitle;
  }

  const species = input.species.trim();
  const quantityLabel = buildQuantityLabel(input.quantityCount, input.category);
  const location = input.locationLabel.trim();

  if (species) {
    return input.quantityCount > 1 ? `${species} disponibles` : `${species} disponible`;
  }

  if (location) {
    return `${quantityLabel} a ${location}`;
  }

  return input.quantityCount > 1 ? `${quantityLabel} disponibles` : `${quantityLabel} disponible`;
}

function buildAutoListingSummary(input: {
  category: SellerListingFormValues["category"];
  species: string;
  locationLabel: string;
  quantityCount: number;
}) {
  const quantityLabel = buildQuantityLabel(input.quantityCount, input.category).toLowerCase();
  const species = input.species.trim();
  const location = input.locationLabel.trim();

  if (species && location) {
    return `${species} disponible a ${location}.`;
  }

  if (species) {
    return `${species} disponible pour reservation.`;
  }

  if (location) {
    return `${quantityLabel} disponible a ${location}.`;
  }

  return `${quantityLabel} disponible.`;
}

function isLikelyUploadedImageFile(file: File | null | undefined): file is File {
  if (!file || file.size <= 0) {
    return false;
  }

  if (file.type.startsWith("image/")) {
    return true;
  }

  const extension = file.name.split(".").pop()?.trim().toLowerCase() ?? "";
  return ["jpg", "jpeg", "png", "webp", "gif", "bmp", "heic", "heif"].includes(extension);
}

function mapProductRowToFormValues(
  product: DbProductRow,
  photos: DbProductPhotoRow[] = []
): SellerListingFormValues {
  const metadata = extractProductMetadata(product.description);
  const orderedPhotos = [...photos].sort((left, right) => left.sort_order - right.sort_order);
  const coverPhotoUrl =
    orderedPhotos.find((photo) => photo.is_cover)?.storage_path ??
    orderedPhotos[0]?.storage_path ??
    "";
  const galleryPhotoUrls = orderedPhotos
    .filter((photo) => !photo.is_cover && photo.storage_path !== coverPhotoUrl)
    .map((photo) => photo.storage_path);

  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    category: product.category,
    species: product.species,
    locationLabel: product.location_label,
    saleMode: product.sale_mode,
    quantityLabel: product.quantity_label,
    ageEstimate: product.age_estimate ?? "",
    weightEstimate: product.weight_estimate ?? "",
    priceFcfa: product.price_fcfa,
    depositAmountFcfa: product.deposit_amount_fcfa,
    paymentEligible: product.payment_eligible,
    maxInstallments: metadata.maxInstallments,
    status:
      product.status === "sold" ? "paused" : product.status,
    summary: product.summary,
    description: metadata.visibleDescription,
    coverPhotoUrl,
    galleryPhotoUrls
  };
}

function mapProductPhotoPreview(photos: DbProductPhotoRow[] = []) {
  const orderedPhotos = [...photos].sort((left, right) => left.sort_order - right.sort_order);
  const coverPhotoPath =
    orderedPhotos.find((photo) => photo.is_cover)?.storage_path ??
    orderedPhotos[0]?.storage_path ??
    null;
  const galleryPhotoPaths = orderedPhotos
    .filter((photo) => !photo.is_cover && photo.storage_path !== coverPhotoPath)
    .map((photo) => photo.storage_path);

  return {
    coverPhotoUrl: coverPhotoPath ? resolveProductPhotoUrl(coverPhotoPath) : null,
    galleryPhotoUrls: galleryPhotoPaths.map((path) => resolveProductPhotoUrl(path))
  };
}

function normalizePhotoUrls(values: SellerListingFormValues) {
  const coverPhotoUrl = values.coverPhotoUrl.trim();
  const galleryPhotoUrls = values.galleryPhotoUrls
    .map((url) => url.trim())
    .filter((url) => url.length > 0 && url !== coverPhotoUrl);

  return {
    coverPhotoUrl,
    galleryPhotoUrls
  };
}

function buildProductPhotoRows(input: {
  productId: string;
  title: string;
  coverPhotoUrl: string;
  galleryPhotoUrls: string[];
}) {
  const now = new Date().toISOString();
  const allPhotoUrls = [input.coverPhotoUrl, ...input.galleryPhotoUrls].filter(
    (url) => url.length > 0
  );

  return allPhotoUrls.map((url, index) => ({
    id: `${input.productId}-photo-${index + 1}`,
    product_id: input.productId,
    storage_path: url,
    alt_text: `${input.title} - photo ${index + 1}`,
    sort_order: index,
    is_cover: index === 0,
    created_at: now
  })) satisfies DbProductPhotoRow[];
}

function groupPhotosByProductId(photos: DbProductPhotoRow[]) {
  const photoMap = new Map<string, DbProductPhotoRow[]>();

  for (const photo of photos) {
    const existing = photoMap.get(photo.product_id) ?? [];
    existing.push(photo);
    photoMap.set(photo.product_id, existing);
  }

  return photoMap;
}

function buildEmptySellerDashboard(input: {
  sellerName: string;
  verificationLabel: string;
}): SellerDashboardData {
  return {
    sellerName: input.sellerName,
    verificationLabel: input.verificationLabel,
    stats: [
      {
        label: "Annonces actives",
        value: "0",
        description: "Aucune annonce publiee n'est encore connectee a cette session vendeur."
      },
      {
        label: "Reservations",
        value: "0",
        description: "Les commandes recues apparaitront ici avec leur statut de paiement."
      },
      {
        label: "Fonds bloques",
        value: formatCurrency(0),
        description: "Les montants securises seront calcules a partir des paiements encaisses."
      },
      {
        label: "Profil",
        value: input.verificationLabel,
        description: "Le profil vendeur existe, mais il n'a pas encore d'annonces raccordees."
      }
    ],
    listings: []
  };
}

async function ensureSellerContextByIdentity(input: {
  fullName: string;
  phone: string;
}): Promise<SellerContext | null> {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return null;
  }

  const { data: existingUser, error: existingUserError } = await supabase
    .from("app_users")
    .select("*")
    .eq("phone", input.phone)
    .maybeSingle();

  if (existingUserError) {
    return null;
  }

  let sellerUser = existingUser as DbAppUserRow | null;

  if (!sellerUser) {
    const { data: createdUser, error: createdUserError } = await supabase
      .from("app_users")
      .insert({
        role: "seller",
        full_name: input.fullName,
        phone: input.phone,
        status: "active"
      })
      .select("*")
      .single();

    if (createdUserError || !createdUser) {
      return null;
    }

    sellerUser = createdUser as DbAppUserRow;
  }

  const { data: sellerProfile, error: sellerProfileError } = await supabase
    .from("seller_profiles")
    .upsert({
      user_id: sellerUser.id,
      display_name: input.fullName
    })
    .select("*")
    .single();

  if (sellerProfileError || !sellerProfile) {
    return null;
  }

  return {
    user: sellerUser,
    profile: sellerProfile as DbSellerProfileRow
  };
}

const ensureSellerContextFromSession = cache(async function ensureSellerContextFromSession(): Promise<SellerContext | null> {
  const session = await getCurrentSession();
  const supabase = getSupabaseWriteClient();

  if (!session || !supabase) {
    return null;
  }

  const existingUser = await findAppUserByIdentity({
    userId: session.id,
    email: session.email,
    phone: session.phone
  });
  const existingUserError = null;

  if (existingUserError || !existingUser) {
    return null;
  }

  const { data: sellerProfile, error: sellerProfileError } = await supabase
    .from("seller_profiles")
    .select("*")
    .eq("user_id", existingUser.id)
    .maybeSingle();

  if (sellerProfileError || !sellerProfile) {
    return null;
  }

  return {
    user: existingUser as DbAppUserRow,
    profile: sellerProfile as DbSellerProfileRow
  };
});

async function ensureWritableSellerContextFromSession(): Promise<SellerContext | null> {
  const session = await getCurrentSession();

  if (!session) {
    return null;
  }

  return ensureSellerContextByIdentity({
    fullName: session.fullName,
    phone: session.phone
  });
}

function buildSellerStats(input: {
  products: DbProductRow[];
  orders: DbOrderRow[];
  payments: DbPaymentRow[];
  verificationLabel: string;
}) {
  const activeOrders = input.orders.filter((order) =>
    ACTIVE_ORDER_STATUSES.has(order.order_status)
  );
  const reservedProductIds = new Set(activeOrders.map((order) => order.product_id));
  const activeListingsCount = input.products.filter(
    (product) => product.status === "published" && !reservedProductIds.has(product.id)
  ).length;
  const paymentsByOrderId = new Map<string, number>();

  for (const payment of input.payments) {
    const current = paymentsByOrderId.get(payment.order_id) ?? 0;
    paymentsByOrderId.set(payment.order_id, current + payment.amount_fcfa);
  }

  const blockedFunds = input.orders.reduce((total, order) => {
    if (!BLOCKED_ESCROW_STATUSES.has(order.escrow_status)) {
      return total;
    }

    return total + (paymentsByOrderId.get(order.id) ?? 0);
  }, 0);

  return [
    {
      label: "Annonces actives",
      value: String(activeListingsCount),
      description: "Produits actuellement visibles et commandables dans le catalogue."
    },
    {
      label: "Reservations",
      value: String(activeOrders.length),
      description: "Commandes en cours avec paiements lances ou encore attendus."
    },
    {
      label: "Fonds bloques",
      value: formatCurrency(blockedFunds),
      description: "Montants deja encaisses mais encore retenus avant validation finale."
    },
    {
      label: "Profil",
      value: input.verificationLabel,
      description: "Le vendeur publie et suit ses ventes depuis le meme espace de travail."
    }
  ];
}

function buildSellerListings(input: {
  products: DbProductRow[];
  orders: DbOrderRow[];
  photosByProductId: Map<string, DbProductPhotoRow[]>;
}) {
  const activeReservationsByProductId = buildActiveReservationCountByProductId(input.orders);

  return input.products.map((product) => {
    const productPhotos = input.photosByProductId.get(product.id) ?? [];
    const coverPhotoUrl =
      resolveProductPhotoUrl(
        productPhotos.find((photo) => photo.is_cover)?.storage_path ??
          productPhotos[0]?.storage_path ??
          ""
      ) ||
      null;

    return {
      id: product.id,
      slug: product.slug,
      title: product.title,
      price: product.price_fcfa,
      location: product.location_label,
      saleMode: mapSaleMode(product.sale_mode),
      depositAmount: product.deposit_amount_fcfa,
      activeReservationCount: activeReservationsByProductId.get(product.id) ?? 0,
      status: mapProductStatus(product.status),
      coverPhotoUrl,
      photoCount: productPhotos.length
    };
  });
}

function buildSellerInventoryItems(input: {
  products: DbProductRow[];
  orders: DbOrderRow[];
  photosByProductId: Map<string, DbProductPhotoRow[]>;
}): SellerInventoryItem[] {
  const activeReservationsByProductId = buildActiveReservationCountByProductId(input.orders);

  return input.products.map((product) => {
    const productPhotos = input.photosByProductId.get(product.id) ?? [];
    const coverPhotoUrl =
      resolveProductPhotoUrl(
        productPhotos.find((photo) => photo.is_cover)?.storage_path ??
          productPhotos[0]?.storage_path ??
          ""
      ) || null;
    const reservationCount = activeReservationsByProductId.get(product.id) ?? 0;
    const status: SellerInventoryItem["status"] =
      product.status === "sold"
        ? "sold"
        : reservationCount > 0
          ? "reserved"
          : product.status === "paused"
            ? "paused"
          : "available";

    return {
      id: product.id,
      slug: product.slug,
      name: product.title,
      price: formatCurrency(product.price_fcfa),
      weight: product.weight_estimate?.trim() || "Non renseigne",
      age: product.age_estimate?.trim() || "Non renseigne",
      location: product.location_label,
      category: mapInventoryCategory(product.category),
      status,
      photoUrl: coverPhotoUrl,
      activeReservationCount: reservationCount,
      canToggleAvailability: product.status !== "sold" && reservationCount === 0,
      criticalFieldsLocked: reservationCount > 0
    };
  });
}

function buildSellerInventoryData(input: {
  sellerName: string;
  products: DbProductRow[];
  orders: DbOrderRow[];
  photos: DbProductPhotoRow[];
}): SellerInventoryData {
  const items = buildSellerInventoryItems({
    products: input.products,
    orders: input.orders,
    photosByProductId: groupPhotosByProductId(input.photos)
  });

  const reservedCount = items.filter((item) => item.status === "reserved").length;
  const soldCount = items.filter((item) => item.status === "sold").length;
  const activeCount = items.filter(
    (item) => item.status === "available" || item.status === "reserved"
  ).length;

  return {
    sellerName: input.sellerName,
    activeCount,
    reservedCount,
    soldCount,
    items
  };
}

const DEFAULT_NOTIFICATION_PREFERENCES: SellerNotificationPreferencesData = {
  orderNotificationsEnabled: true,
  paymentNotificationsEnabled: true,
  deliveryNotificationsEnabled: true
};

const DEFAULT_NOTIFICATION_SETTINGS: SellerNotificationSettings = {
  orders: true,
  payments: true,
  deliveries: true,
  messages: false
};

function buildEmptySellerSalesData(): SellerSalesData {
  return {
    inProgressCount: 0,
    paidCount: 0,
    scheduledDeliveryCount: 0,
    totalCollected: formatFcfa(0),
    sales: [],
    recentActivity: []
  };
}

function buildEmptySellerOrdersData(): SellerOrdersData {
  return {
    newCount: 0,
    toPrepareCount: 0,
    scheduledDeliveryCount: 0,
    completedCount: 0,
    orders: [],
    priorities: []
  };
}

function buildEmptySellerPaymentsState(): SellerPaymentsData {
  return {
    totalCollected: formatFcfa(0),
    amountToReceive: formatFcfa(0),
    pendingPaymentsCount: 0,
    withdrawalAvailable: formatFcfa(0),
    withdrawalAvailableAmount: 0,
    canRequestWithdrawal: false,
    pendingWithdrawalRequest: false,
    payoutMethodLabel: null,
    payments: [],
    installments: [],
    withdrawals: []
  };
}

function buildEmptySellerNotificationsState(): SellerNotificationsData {
  return {
    unreadCount: 0,
    todayCount: 0,
    importantCount: 0,
    items: [],
    preferences: DEFAULT_NOTIFICATION_PREFERENCES
  };
}

function buildRecentSalesActivity(sales: SellerSaleItem[]) {
  const activities: string[] = [];

  for (const sale of sales) {
    if (sale.status === "delivery_scheduled" || sale.status === "paid") {
      activities.push(`Paiement recu pour ${sale.animal}`);
    }

    if (sale.status === "delivered") {
      activities.push(`Livraison confirmee pour ${sale.animal}`);
    }

    if (sale.status === "in_progress") {
      activities.push(`Nouvelle vente en cours pour ${sale.animal}`);
    }

    if (activities.length >= 3) {
      break;
    }
  }

  return activities;
}

function buildOrderPriorities(orders: SellerOrderItem[]) {
  const priorities: string[] = [];

  for (const order of orders) {
    if (order.status === "to_prepare") {
      priorities.push(`Preparer ${order.animal}`);
    } else if (order.status === "delivery_scheduled") {
      priorities.push(`Attendre validation client ${order.animal}`);
    } else if (order.status === "new") {
      priorities.push(`Verifier paiement ${order.animal}`);
    }

    if (priorities.length >= 3) {
      break;
    }
  }

  return priorities;
}

function buildInstallmentCards(input: {
  orders: DbOrderRow[];
  products: DbProductRow[];
  buyers: DbAppUserRow[];
  payments: DbPaymentRow[];
  milestones: DbOrderMilestoneRow[];
}): SellerInstallmentPayment[] {
  const productsById = new Map(input.products.map((product) => [product.id, product]));
  const buyersById = new Map(input.buyers.map((buyer) => [buyer.id, buyer]));
  const paymentsByOrderId = new Map<string, number>();
  const milestonesByOrderId = new Map<string, DbOrderMilestoneRow[]>();

  for (const payment of input.payments) {
    if (payment.status !== "succeeded") {
      continue;
    }

    const current = paymentsByOrderId.get(payment.order_id) ?? 0;
    paymentsByOrderId.set(payment.order_id, current + payment.amount_fcfa);
  }

  for (const milestone of input.milestones) {
    const existing = milestonesByOrderId.get(milestone.order_id) ?? [];
    existing.push(milestone);
    milestonesByOrderId.set(milestone.order_id, existing);
  }

  return input.orders
    .filter(
      (order) =>
        order.payment_mode === "installment" &&
        order.order_status !== "cancelled" &&
        order.order_status !== "completed"
    )
    .map((order) => {
      const product = productsById.get(order.product_id);
      const buyer = buyersById.get(order.buyer_id);

      if (!product || !buyer) {
        return null;
      }

      const paidAmount = paymentsByOrderId.get(order.id) ?? 0;
      const remainingAmount = Math.max(order.total_amount_fcfa - paidAmount, 0);

      if (remainingAmount <= 0) {
        return null;
      }

      const progress =
        order.total_amount_fcfa > 0
          ? Math.min(100, Math.round((paidAmount / order.total_amount_fcfa) * 100))
          : 0;
      const milestones =
        (milestonesByOrderId.get(order.id) ?? []).sort(
          (left, right) => left.sort_order - right.sort_order
        );
      const nextPendingMilestone =
        milestones.find((milestone) => milestone.status === "pending") ?? null;
      const nextDueDate = nextPendingMilestone
        ? nextPendingMilestone.due_label ||
          (nextPendingMilestone.due_at ? formatSellerDate(nextPendingMilestone.due_at) : "") ||
          "A confirmer"
        : "A confirmer";

      return {
        id: order.id,
        orderRef: formatSellerOrderRef(order.id),
        animal: product.title,
        client: buyer.full_name,
        totalAmount: formatFcfa(order.total_amount_fcfa),
        paidAmount: formatFcfa(paidAmount),
        remainingAmount: formatFcfa(remainingAmount),
        nextMilestoneLabel: nextPendingMilestone?.label ?? "Prochaine echeance",
        nextMilestoneAmount: formatFcfa(nextPendingMilestone?.amount_fcfa ?? remainingAmount),
        nextDueDate,
        nextDueAt: nextPendingMilestone?.due_at ?? null,
        progress
      } satisfies SellerInstallmentPayment;
    })
    .filter((item): item is SellerInstallmentPayment => item !== null)
    .slice(0, 6);
}

function buildPaymentItems(input: {
  payments: DbPaymentRow[];
  orders: DbOrderRow[];
  products: DbProductRow[];
  buyers: DbAppUserRow[];
}): SellerPaymentItem[] {
  const ordersById = new Map(input.orders.map((order) => [order.id, order]));
  const productsById = new Map(input.products.map((product) => [product.id, product]));
  const buyersById = new Map(input.buyers.map((buyer) => [buyer.id, buyer]));

  return input.payments
    .map((payment, index) => {
      const order = ordersById.get(payment.order_id);
      const product = order ? productsById.get(order.product_id) : null;
      const buyer = order ? buyersById.get(order.buyer_id) : null;

      if (!order || !product || !buyer) {
        return null;
      }

      return {
        id: payment.id,
        orderRef: formatSellerOrderRef(order.id),
        transactionRef: `Transaction #PAY-${2041 + index}`,
        animal: product.title,
        client: buyer.full_name,
        amount: formatFcfa(payment.amount_fcfa),
        method: mapPaymentMethod(payment),
        status: mapPaymentStatus({ payment, order }),
        dateLabel: formatSellerDate(payment.paid_at ?? payment.created_at),
        createdAt: payment.paid_at ?? payment.created_at
      } satisfies SellerPaymentItem;
    })
    .filter((item): item is SellerPaymentItem => item !== null);
}

function buildWithdrawalHistory(withdrawals?: DbWithdrawalRequestRow[] | null): SellerWithdrawalItem[] {
  if (!withdrawals || withdrawals.length === 0) {
    return [];
  }

  return withdrawals.map((item) => ({
    id: `Retrait #${item.id.slice(0, 8).toUpperCase()}`,
    amount: formatFcfa(item.amount_fcfa),
    status:
      item.status === "processed"
        ? "Traite"
        : item.status === "rejected"
          ? "Refuse"
          : "En attente",
    requestedAt: formatSellerDate(item.requested_at)
  }));
}

function formatRelativeNotificationTime(value?: string | null) {
  if (!value) {
    return "A l'instant";
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  const now = Date.now();
  const diff = now - parsed.getTime();

  if (diff < 0) {
    return formatSellerDate(value);
  }

  const minutes = Math.floor(diff / (60 * 1000));

  if (minutes < 1) {
    return "A l'instant";
  }

  if (minutes < 60) {
    return `Il y a ${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `Il y a ${hours} h`;
  }

  if (hours < 48) {
    return "Hier";
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return `Il y a ${days} j`;
  }

  return formatSellerDate(value);
}

function buildNotificationCounts(items: SellerNotificationItem[]) {
  const unreadCount = items.filter((item) => item.state === "unread").length;
  const importantCount = items.filter((item) => item.isImportant).length;
  const todayDate = new Date().toDateString();
  const todayCount = items.filter((item) => {
    const parsed = new Date(item.createdAt);

    if (Number.isNaN(parsed.getTime())) {
      return false;
    }

    return parsed.toDateString() === todayDate;
  }).length;

  return {
    unreadCount,
    todayCount,
    importantCount
  };
}

function shouldIncludeSellerNotification(
  category: SellerNotificationItem["category"],
  preferences?: DbSellerNotificationPreferencesRow | null
) {
  switch (category) {
    case "order":
    case "animal":
      return preferences?.order_notifications_enabled ?? true;
    case "payment":
      return preferences?.payment_notifications_enabled ?? true;
    case "delivery":
      return preferences?.delivery_notifications_enabled ?? true;
    case "system":
    default:
      return true;
  }
}

function buildSellerPaymentsData(input: {
  payments: DbPaymentRow[];
  orders: DbOrderRow[];
  products: DbProductRow[];
  buyers: DbAppUserRow[];
  milestones: DbOrderMilestoneRow[];
  withdrawalRequests?: DbWithdrawalRequestRow[];
  paymentMethods?: DbSellerPaymentMethodRow[];
  sellerPhone?: string;
}): SellerPaymentsData {
  const paymentItems = buildPaymentItems(input);
  const totalCollected = input.payments
    .filter((payment) => payment.status === "succeeded")
    .reduce((sum, payment) => sum + payment.amount_fcfa, 0);
  const receivedByOrder = new Map<string, number>();

  for (const payment of input.payments) {
    if (payment.status !== "succeeded") {
      continue;
    }

    const current = receivedByOrder.get(payment.order_id) ?? 0;
    receivedByOrder.set(payment.order_id, current + payment.amount_fcfa);
  }

  const amountToReceive = input.orders.reduce((sum, order) => {
    if (order.order_status === "cancelled") {
      return sum;
    }

    return sum + order.total_amount_fcfa;
  }, 0);

  const pendingPaymentsCount = paymentItems.filter((payment) =>
    payment.status === "pending" || payment.status === "partial"
  ).length;
  const processedWithdrawalAmount = (input.withdrawalRequests ?? [])
    .filter((request) => request.status === "processed")
    .reduce((sum, request) => sum + request.amount_fcfa, 0);
  const pendingWithdrawalAmount = (input.withdrawalRequests ?? [])
    .filter((request) => request.status === "pending")
    .reduce((sum, request) => sum + request.amount_fcfa, 0);
  const releasedCollected = input.orders.reduce((sum, order) => {
    if (order.escrow_status !== "released") {
      return sum;
    }

    return sum + (receivedByOrder.get(order.id) ?? 0);
  }, 0);
  const withdrawalAvailable = Math.max(
    releasedCollected - processedWithdrawalAmount - pendingWithdrawalAmount,
    0
  );
  const payoutMethods = mapPaymentMethods(
    input.paymentMethods,
    input.sellerPhone ?? "+226 XX XX XX XX"
  );
  const payoutMethodLabel = mapPrimaryPayoutLabel(payoutMethods);

  return {
    totalCollected: formatFcfa(totalCollected),
    amountToReceive: formatFcfa(Math.max(amountToReceive - processedWithdrawalAmount, 0)),
    pendingPaymentsCount,
    withdrawalAvailable: formatFcfa(withdrawalAvailable),
    withdrawalAvailableAmount: withdrawalAvailable,
    canRequestWithdrawal: withdrawalAvailable > 0 && payoutMethodLabel !== null,
    pendingWithdrawalRequest: pendingWithdrawalAmount > 0,
    payoutMethodLabel,
    payments: paymentItems,
    installments: buildInstallmentCards(input),
    withdrawals: buildWithdrawalHistory(input.withdrawalRequests)
  };
}

function buildSellerNotificationsData(input: {
  orders: DbOrderRow[];
  products: DbProductRow[];
  buyers: DbAppUserRow[];
  payments: DbPaymentRow[];
  milestones: DbOrderMilestoneRow[];
  verificationLabel: string;
  preferences?: DbSellerNotificationPreferencesRow | null;
  readStateMap?: Map<string, boolean>;
}): SellerNotificationsData {
  const productsById = new Map(input.products.map((product) => [product.id, product]));
  const buyersById = new Map(input.buyers.map((buyer) => [buyer.id, buyer]));
  const milestonesByOrderId = new Map<string, DbOrderMilestoneRow[]>();

  for (const milestone of input.milestones) {
    const existing = milestonesByOrderId.get(milestone.order_id) ?? [];
    existing.push(milestone);
    milestonesByOrderId.set(milestone.order_id, existing);
  }

  const paymentNotifications = input.payments
    .filter((payment) => payment.status === "succeeded")
    .slice(0, 4)
    .map((payment): SellerNotificationItem => {
      const order = input.orders.find((item) => item.id === payment.order_id);
      const product = order ? productsById.get(order.product_id) : null;

      return {
        id: `payment-${payment.id}`,
        category: "payment",
        title: "Paiement recu",
        message: `${formatFcfa(payment.amount_fcfa)} recus pour ${product?.title ?? "cet animal"}.`,
        timeLabel: formatRelativeNotificationTime(payment.paid_at ?? payment.created_at),
        createdAt: payment.paid_at ?? payment.created_at,
        state: "unread",
        isImportant: false,
        actionLabel: "Voir paiement",
        actionHref: "/vendeur/paiements"
      };
    });

  const installmentReminderNotifications: SellerNotificationItem[] = input.orders
    .map((order) => {
      if (
        order.payment_mode !== "installment" ||
        order.order_status === "cancelled" ||
        order.order_status === "completed"
      ) {
        return null;
      }

      const product = productsById.get(order.product_id);
      const buyer = buyersById.get(order.buyer_id);
      const pendingMilestone = (milestonesByOrderId.get(order.id) ?? [])
        .sort((left, right) => left.sort_order - right.sort_order)
        .find((milestone) => milestone.status === "pending");
      const reminderStage = getReminderStage(pendingMilestone?.due_at);

      if (!product || !buyer || !pendingMilestone || !reminderStage) {
        return null;
      }

      return {
        id: `payment-reminder-${reminderStage}-${order.id}`,
        category: "payment",
        title: `Rappel paiement - ${getReminderStageLabel(reminderStage)}`,
        message: `${buyer.full_name} doit regler ${formatFcfa(pendingMilestone.amount_fcfa)} pour ${product.title}.`,
        timeLabel: getReminderStageLabel(reminderStage),
        createdAt: pendingMilestone.due_at ?? order.updated_at ?? order.created_at,
        state: "unread",
        isImportant: reminderStage !== "three_days",
        actionLabel: "Voir paiements",
        actionHref: "/vendeur/paiements"
      } satisfies SellerNotificationItem;
    })
    .filter(Boolean) as SellerNotificationItem[];

  const orderNotifications: SellerNotificationItem[] = input.orders.slice(0, 8).map((order) => {
    const product = productsById.get(order.product_id);
    const buyer = buyersById.get(order.buyer_id);
    const buyerName = buyer?.full_name ?? "Client";
    const baseDate = order.updated_at ?? order.created_at;
    const eventDateLabel = order.event_date ? formatSellerDate(order.event_date) : "a planifier";
    const deliveryPrompt = order.event_date
      ? `Preparez la remise ${eventDateLabel}.`
      : "Preparez maintenant la remise finale.";
    const eventDate = order.event_date ? new Date(order.event_date) : null;
    const now = Date.now();
    const isDeliverySoon =
      eventDate &&
      !Number.isNaN(eventDate.getTime()) &&
      eventDate.getTime() - now <= 2 * 24 * 60 * 60 * 1000 &&
      eventDate.getTime() >= now;

    switch (order.order_status) {
      case "reservation_pending":
        return {
          id: `order-${order.id}`,
          category: "order",
          title: "Nouvelle reservation recue",
          message: `${buyerName} a reserve ${product?.title ?? "un animal"}.`,
          timeLabel: formatRelativeNotificationTime(baseDate),
          createdAt: baseDate,
          state: "unread",
          isImportant: false,
          actionLabel: "Voir commande",
          actionHref: "/vendeur/commandes"
        } satisfies SellerNotificationItem;
      case "deposit_paid":
      case "partially_paid":
        return {
          id: `animal-${order.id}`,
          category: "animal",
          title: "Animal reserve",
          message: `${product?.title ?? "Cet animal"} est maintenant reserve pour ${buyerName}.`,
          timeLabel: formatRelativeNotificationTime(baseDate),
          createdAt: baseDate,
          state: "unread",
          isImportant: false,
          actionLabel: "Voir animal",
          actionHref: "/vendeur/animaux"
        } satisfies SellerNotificationItem;
      case "fully_paid":
        if (isOrderMarkedReady(order)) {
          return {
            id: `delivery-${order.id}`,
            category: "delivery",
            title: "Remise en attente de validation",
            message: `${product?.title ?? "Cet animal"} est pret. Le client doit maintenant valider la remise.`,
            timeLabel: formatRelativeNotificationTime(baseDate),
            createdAt: baseDate,
            state: "unread",
            isImportant: Boolean(isDeliverySoon),
            actionLabel: "Voir details",
            actionHref: "/vendeur/commandes"
          } satisfies SellerNotificationItem;
        }

        return {
          id: `delivery-${order.id}`,
          category: "delivery",
          title: "Paiement complet recu",
          message: `${product?.title ?? "Cet animal"} est paye. ${deliveryPrompt}`,
          timeLabel: formatRelativeNotificationTime(baseDate),
          createdAt: baseDate,
          state: "unread",
          isImportant: Boolean(isDeliverySoon),
          actionLabel: "Voir details",
          actionHref: "/vendeur/commandes"
        } satisfies SellerNotificationItem;
      case "completed":
        return {
          id: `completed-${order.id}`,
          category: "delivery",
          title: "Livraison confirmee",
          message: `${product?.title ?? "Cet animal"} a ete livre et valide par le client.`,
          timeLabel: formatRelativeNotificationTime(baseDate),
          createdAt: baseDate,
          state: "read",
          isImportant: false,
          actionLabel: "Voir details",
          actionHref: "/vendeur/commandes"
        } satisfies SellerNotificationItem;
      case "cancelled":
      default:
        return {
          id: `system-${order.id}`,
          category: "system",
          title: "Commande annulee",
          message: `La commande pour ${product?.title ?? "cet animal"} a ete annulee.`,
          timeLabel: formatRelativeNotificationTime(baseDate),
          createdAt: baseDate,
          state: "read",
          isImportant: false,
          actionLabel: "Voir commande",
          actionHref: "/vendeur/commandes"
        } satisfies SellerNotificationItem;
    }
  });

  const systemNotifications: SellerNotificationItem[] =
    input.verificationLabel === "Verifie"
      ? [
          {
            id: "system-profile-verified",
            category: "system",
            title: "Profil vendeur verifie",
            message: "Votre profil vendeur est maintenant verifie.",
            timeLabel: formatSellerDate(new Date().toISOString()),
            createdAt: new Date().toISOString(),
            state: "read",
            isImportant: false
          }
        ]
      : [];

  const mergedNotifications = [
    ...paymentNotifications,
    ...installmentReminderNotifications,
    ...orderNotifications,
    ...systemNotifications
  ]
    .filter((item) => shouldIncludeSellerNotification(item.category, input.preferences))
    .sort(
      (left, right) =>
        new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
    )
    .slice(0, 12)
    .map((item) => ({
      ...item,
      state: input.readStateMap?.get(item.id) ? "read" : item.state
    }));

  return {
    ...buildNotificationCounts(mergedNotifications),
    items: mergedNotifications,
    preferences: {
      orderNotificationsEnabled:
        input.preferences?.order_notifications_enabled ??
        DEFAULT_NOTIFICATION_PREFERENCES.orderNotificationsEnabled,
      paymentNotificationsEnabled:
        input.preferences?.payment_notifications_enabled ??
        DEFAULT_NOTIFICATION_PREFERENCES.paymentNotificationsEnabled,
      deliveryNotificationsEnabled:
        input.preferences?.delivery_notifications_enabled ??
        DEFAULT_NOTIFICATION_PREFERENCES.deliveryNotificationsEnabled
    }
  };
}

function buildSellerSalesData(input: {
  orders: DbOrderRow[];
  products: DbProductRow[];
  buyers: DbAppUserRow[];
  payments: DbPaymentRow[];
}): SellerSalesData {
  const productsById = new Map(input.products.map((product) => [product.id, product]));
  const buyersById = new Map(input.buyers.map((buyer) => [buyer.id, buyer]));

  const sales = input.orders
    .map((order) => {
      const product = productsById.get(order.product_id);
      const buyer = buyersById.get(order.buyer_id);

      if (!product || !buyer) {
        return null;
      }

      const status = mapSaleStatus(order);

      return {
        id: order.id,
        orderRef: formatSellerOrderRef(order.id),
        createdAt: order.created_at,
        animal: product.title,
        client: buyer.full_name,
        clientPhone: buyer.phone,
        amount: formatFcfa(order.total_amount_fcfa),
        paymentLabel: mapPaymentLabel(order),
        deliveryLabel: mapDeliveryLabel(order, status),
        status
      } satisfies SellerSaleItem;
    })
    .filter((sale): sale is SellerSaleItem => sale !== null);

  const inProgressCount = sales.filter((sale) => sale.status === "in_progress").length;
  const paidCount = sales.filter((sale) =>
    sale.status === "paid" ||
    sale.status === "delivery_scheduled" ||
    sale.status === "delivered"
  ).length;
  const scheduledDeliveryCount = sales.filter(
    (sale) => sale.status === "delivery_scheduled"
  ).length;
  const totalCollected = input.payments
    .filter((payment) => payment.status === "succeeded")
    .reduce((sum, payment) => sum + payment.amount_fcfa, 0);

  return {
    inProgressCount,
    paidCount,
    scheduledDeliveryCount,
    totalCollected: formatFcfa(totalCollected),
    sales,
    recentActivity: buildRecentSalesActivity(sales)
  };
}

function buildSellerOrdersData(input: {
  orders: DbOrderRow[];
  products: DbProductRow[];
  buyers: DbAppUserRow[];
}): SellerOrdersData {
  const productsById = new Map(input.products.map((product) => [product.id, product]));
  const buyersById = new Map(input.buyers.map((buyer) => [buyer.id, buyer]));

  const orders = input.orders
    .map((order, index) => {
      const product = productsById.get(order.product_id);
      const buyer = buyersById.get(order.buyer_id);

      if (!product || !buyer) {
        return null;
      }

      const status = mapOrderTrackingStatus(order);

      return {
        id: order.id,
        orderRef: `Commande #ZT-${1024 + index}`,
        animal: product.title,
        client: buyer.full_name,
        clientPhone: buyer.phone,
        deliveryLabel: mapOrderDeliveryLabel(order, status),
        paymentLabel: mapOrderPaymentLabel(order),
        status,
        createdAt: order.created_at,
        canMarkReady: order.order_status === "fully_paid" && !isOrderMarkedReady(order),
        canCancel: order.order_status !== "completed" && order.order_status !== "cancelled"
      } satisfies SellerOrderItem;
    })
    .filter((order): order is SellerOrderItem => order !== null);

  return {
    newCount: orders.filter((order) => order.status === "new").length,
    toPrepareCount: orders.filter((order) =>
      order.status === "confirmed" || order.status === "to_prepare"
    ).length,
    scheduledDeliveryCount: orders.filter(
      (order) => order.status === "delivery_scheduled"
    ).length,
    completedCount: orders.filter((order) => order.status === "delivered").length,
    priorities: buildOrderPriorities(orders),
    orders
  };
}

async function buildLocalSellerDashboard(sessionName?: string | null): Promise<SellerDashboardData> {
  const products = await getStoredLocalSellerProducts();
  const photos = await getStoredLocalSellerProductPhotos();
  const verificationLabel = "Mode local";

  return {
    sellerName: sessionName ?? "Vendeur",
    verificationLabel,
    stats: buildSellerStats({
      products,
      orders: [],
      payments: [],
      verificationLabel
    }),
    listings: buildSellerListings({
      products,
      orders: [],
      photosByProductId: groupPhotosByProductId(photos)
    })
  };
}

function slugify(value: string) {
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || `annonce-${Date.now()}`;
}

async function buildUniqueSlug(baseTitle: string, currentId?: string | null) {
  const baseSlug = slugify(baseTitle);
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    const products = await getStoredLocalSellerProducts();
    let candidate = baseSlug;
    let attempt = 1;

    while (
      products.some(
        (product) => product.slug === candidate && product.id !== currentId
      )
    ) {
      attempt += 1;
      candidate = `${baseSlug}-${attempt}`;
    }

    return candidate;
  }

  let candidate = baseSlug;
  let attempt = 1;

  while (true) {
    const { data } = await supabase
      .from("products")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();

    if (!data || (data as { id: string }).id === currentId) {
      return candidate;
    }

    attempt += 1;
    candidate = `${baseSlug}-${attempt}`;
  }
}

function validateListingPayload(
  input: SellerListingFormValues,
  uploadInput?: SellerListingUploadInput
) {
  if (input.locationLabel.trim().length < 2) {
    return "invalid_location" as const;
  }

  if (parseQuantityCount(input.quantityLabel) <= 0) {
    return "invalid_quantity" as const;
  }

  if (input.title.trim().length > 0 && input.title.trim().length < 6) {
    return "invalid_title" as const;
  }

  if (!Number.isFinite(input.priceFcfa) || input.priceFcfa <= 0) {
    return "invalid_price" as const;
  }

  if (!Number.isFinite(input.depositAmountFcfa) || input.depositAmountFcfa <= 0) {
    return "invalid_deposit" as const;
  }

  if (input.depositAmountFcfa > input.priceFcfa) {
    return "invalid_deposit" as const;
  }

  if (
    input.coverPhotoUrl.trim().length === 0 &&
    !(uploadInput?.coverFile && uploadInput.coverFile.size > 0)
  ) {
    return "invalid_photos" as const;
  }

  return null;
}

function normalizeListingValues(
  input: SellerListingFormValues
): SellerListingFormValues {
  const quantityCount = parseQuantityCount(input.quantityLabel);
  const summary = input.summary.trim();
  const title = buildAutoListingTitle({
    title: input.title,
    species: input.species,
    category: input.category,
    locationLabel: input.locationLabel,
    quantityCount
  });
  const paymentEligible = input.paymentEligible;
  const maxInstallments = sanitizeProductMaxInstallments(input.maxInstallments);
  const priceFcfa = Math.round(input.priceFcfa);
  const depositAmountFcfa = Math.round(input.depositAmountFcfa);

  return {
    ...input,
    title,
    species: input.species.trim(),
    locationLabel: input.locationLabel.trim(),
    saleMode: quantityCount > 1 ? "lot" : "unit",
    quantityLabel: buildQuantityLabel(quantityCount, input.category),
    ageEstimate: input.ageEstimate.trim(),
    weightEstimate: input.weightEstimate.trim(),
    priceFcfa,
    depositAmountFcfa,
    paymentEligible,
    maxInstallments,
    summary:
      summary.length > 0
        ? summary
        : buildAutoListingSummary({
            category: input.category,
            species: input.species,
            locationLabel: input.locationLabel,
            quantityCount
          }),
    description: input.description.trim() || summary || buildAutoListingSummary({
      category: input.category,
      species: input.species,
      locationLabel: input.locationLabel,
      quantityCount
    }),
    ...normalizePhotoUrls(input)
  };
}

function hasLockedCriticalListingChanges(
  existingProduct: DbProductRow,
  nextValues: SellerListingFormValues
) {
  const existingValues = normalizeListingValues(
    mapProductRowToFormValues(existingProduct)
  );

  return LOCKED_LISTING_FIELDS.some((field) => existingValues[field] !== nextValues[field]);
}

function mergeUploadedPhotoPaths(
  values: SellerListingFormValues,
  uploadedPaths: {
    coverPath: string | null;
    galleryPaths: string[];
  },
  galleryOrderingTokens: string[] = []
): SellerListingFormValues {
  if (galleryOrderingTokens.length === 0) {
    return {
      ...values,
      coverPhotoUrl: uploadedPaths.coverPath ?? values.coverPhotoUrl,
      galleryPhotoUrls: [...values.galleryPhotoUrls, ...uploadedPaths.galleryPaths]
    };
  }

  const existingPhotos = new Map(
    values.galleryPhotoUrls.map((url) => [url, url] as const)
  );
  const usedNewIndexes = new Set<number>();
  const orderedGalleryPaths: string[] = [];

  for (const token of galleryOrderingTokens) {
    if (token.startsWith("existing:")) {
      const decodedPath = decodeURIComponent(token.slice("existing:".length));
      const existingPath = existingPhotos.get(decodedPath);

      if (existingPath) {
        orderedGalleryPaths.push(existingPath);
        existingPhotos.delete(decodedPath);
      }
      continue;
    }

    if (token.startsWith("new:")) {
      const index = Number(token.slice("new:".length));

      if (Number.isInteger(index) && index >= 0 && index < uploadedPaths.galleryPaths.length) {
        orderedGalleryPaths.push(uploadedPaths.galleryPaths[index]);
        usedNewIndexes.add(index);
      }
    }
  }

  for (const remainingExistingPath of existingPhotos.values()) {
    orderedGalleryPaths.push(remainingExistingPath);
  }

  uploadedPaths.galleryPaths.forEach((path, index) => {
    if (!usedNewIndexes.has(index)) {
      orderedGalleryPaths.push(path);
    }
  });

  return {
    ...values,
    coverPhotoUrl: uploadedPaths.coverPath ?? values.coverPhotoUrl,
    galleryPhotoUrls: orderedGalleryPaths
  };
}

function mapListingValuesToProductRow(input: {
  values: SellerListingFormValues;
  sellerId: string;
  slug: string;
  existing?: DbProductRow | null;
}) {
  const now = new Date().toISOString();

  return {
    id: input.existing?.id ?? `local-prod-${Date.now()}`,
    seller_id: input.sellerId,
    slug: input.slug,
    title: input.values.title,
    category: input.values.category,
    species: input.values.species,
    location_label: input.values.locationLabel,
    sale_mode: input.values.saleMode,
    quantity_label: input.values.quantityLabel,
    age_estimate: normalizeOptionalText(input.values.ageEstimate),
    weight_estimate: normalizeOptionalText(input.values.weightEstimate),
    price_fcfa: input.values.priceFcfa,
    deposit_amount_fcfa: input.values.depositAmountFcfa,
    payment_eligible: input.values.paymentEligible,
    status: input.values.status,
    summary: input.values.summary,
    description: appendProductMetadata({
      description: input.values.description,
      maxInstallments: input.values.maxInstallments
    }),
    available_from: input.existing?.available_from ?? null,
    created_at: input.existing?.created_at ?? now,
    updated_at: now
  } satisfies DbProductRow;
}

async function persistLocalProductPhotos(input: {
  productId: string;
  title: string;
  values: SellerListingFormValues;
}) {
  const existingPhotos = await getStoredLocalSellerProductPhotos();
  const nextPhotos = existingPhotos.filter(
    (photo) => photo.product_id !== input.productId
  );

  nextPhotos.unshift(
    ...buildProductPhotoRows({
      productId: input.productId,
      title: input.title,
      coverPhotoUrl: input.values.coverPhotoUrl,
      galleryPhotoUrls: input.values.galleryPhotoUrls
    })
  );

  await saveStoredLocalSellerProductPhotos(nextPhotos);
}

async function persistDatabaseProductPhotos(input: {
  productId: string;
  title: string;
  values: SellerListingFormValues;
}) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return false;
  }

  const deleteResult = await supabase
    .from("product_photos")
    .delete()
    .eq("product_id", input.productId);

  if (deleteResult.error) {
    return false;
  }

  const photoRows = buildProductPhotoRows({
    productId: input.productId,
    title: input.title,
    coverPhotoUrl: input.values.coverPhotoUrl,
    galleryPhotoUrls: input.values.galleryPhotoUrls
  });

  if (photoRows.length === 0) {
    return false;
  }

  const insertResult = await supabase
    .from("product_photos")
    .insert(photoRows.map((photo) => ({
      product_id: photo.product_id,
      storage_path: photo.storage_path,
      alt_text: photo.alt_text,
      sort_order: photo.sort_order,
      is_cover: photo.is_cover
    })));

  return !insertResult.error;
}

function reorderRetainedPhotoRows(photos: DbProductPhotoRow[]) {
  return photos.map((photo, index) => ({
    ...photo,
    sort_order: index,
    is_cover: index === 0
  }));
}

async function getLocalProductById(listingId: string) {
  const products = await getStoredLocalSellerProducts();
  return products.find((product) => product.id === listingId) ?? null;
}

async function getLocalProductPhotosByProductId(listingId: string) {
  const photos = await getStoredLocalSellerProductPhotos();
  return photos.filter((photo) => photo.product_id === listingId);
}

async function getDatabaseProductPhotosByProductId(productId: string) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return [];
  }

  const { data } = await supabase
    .from("product_photos")
    .select("*")
    .eq("product_id", productId)
    .order("sort_order", { ascending: true });

  return (data ?? []) as DbProductPhotoRow[];
}

export async function getSellerListingEditorContext(
  listingId?: string
): Promise<SellerListingEditorContext | null> {
  const session = await getCurrentSession();
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    const localProduct = listingId ? await getLocalProductById(listingId) : null;
    const localPhotos = localProduct
      ? await getLocalProductPhotosByProductId(localProduct.id)
      : [];

    if (listingId && !localProduct) {
      return null;
    }

    return {
      sellerName: session?.fullName ?? "Vendeur",
      verificationLabel: "Mode local",
      storageMode: "local",
      activeReservationCount: 0,
      criticalFieldsLocked: false,
      previewPhotos: localProduct
        ? mapProductPhotoPreview(localPhotos)
        : {
            coverPhotoUrl: null,
            galleryPhotoUrls: []
          },
      values: localProduct
        ? mapProductRowToFormValues(localProduct, localPhotos)
        : createDefaultListingValues()
    };
  }

  const sellerContext = listingId
    ? await ensureSellerContextFromSession()
    : await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return null;
  }

  if (!listingId) {
    return {
      sellerName: sellerContext.profile.display_name,
      verificationLabel: mapVerificationStatus(
        sellerContext.profile.verification_status
      ),
      storageMode: "supabase",
      activeReservationCount: 0,
      criticalFieldsLocked: false,
      previewPhotos: {
        coverPhotoUrl: null,
        galleryPhotoUrls: []
      },
      values: createDefaultListingValues()
    };
  }

  const { data: productRow, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", listingId)
    .eq("seller_id", sellerContext.user.id)
    .maybeSingle();

  if (error || !productRow) {
    return null;
  }

  const productPhotos = await getDatabaseProductPhotosByProductId(
    (productRow as DbProductRow).id
  );
  const activeReservationCount = await getActiveReservationCountForProduct({
    productId: (productRow as DbProductRow).id,
    sellerId: sellerContext.user.id
  });

  return {
    sellerName: sellerContext.profile.display_name,
    verificationLabel: mapVerificationStatus(
      sellerContext.profile.verification_status
    ),
    storageMode: "supabase",
    activeReservationCount,
    criticalFieldsLocked: activeReservationCount > 0,
    previewPhotos: mapProductPhotoPreview(productPhotos),
    values: mapProductRowToFormValues(productRow as DbProductRow, productPhotos)
  };
}

export async function saveSellerListing(
  rawValues: SellerListingFormValues,
  uploadInput: SellerListingUploadInput = {}
): Promise<SaveSellerListingResult> {
  const session = await getCurrentSession();

  if (!session) {
    return {
      ok: false,
      errorCode: "not_allowed"
    };
  }

  const values = normalizeListingValues(rawValues);
  const validationError = validateListingPayload(values, uploadInput);

  if (validationError) {
    return {
      ok: false,
      errorCode: validationError
    };
  }

  const supabase = getSupabaseWriteClient();
  const uploadRequested = Boolean(
    (uploadInput.coverFile && uploadInput.coverFile.size > 0) ||
      (uploadInput.galleryFiles && uploadInput.galleryFiles.length > 0)
  );

  if (!supabase) {
    if (uploadRequested && values.coverPhotoUrl.trim().length === 0) {
      return {
        ok: false,
        errorCode: "invalid_photos"
      };
    }

    const existingProducts = await getStoredLocalSellerProducts();
    const existingProduct = values.id
      ? existingProducts.find((product) => product.id === values.id) ?? null
      : null;

    if (values.id && !existingProduct) {
      return {
        ok: false,
        errorCode: "not_found"
      };
    }

    const slug = await buildUniqueSlug(values.title, values.id);
    const productRow = mapListingValuesToProductRow({
      values,
      sellerId: "local-seller",
      slug,
      existing: existingProduct
    });
    const nextProducts = existingProduct
      ? existingProducts.map((product) =>
          product.id === productRow.id ? productRow : product
        )
      : [productRow, ...existingProducts];

    await saveStoredLocalSellerProducts(nextProducts);
    await persistLocalProductPhotos({
      productId: productRow.id,
      title: productRow.title,
      values
    });

    return {
      ok: true,
      listingId: productRow.id,
      mode: existingProduct ? "updated" : "created"
    };
  }

  const sellerContext = await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return {
      ok: false,
      errorCode: "not_allowed"
    };
  }

  let existingProduct: DbProductRow | null = null;

  if (values.id) {
    const { data: productRow, error } = await supabase
      .from("products")
      .select("*")
      .eq("id", values.id)
      .eq("seller_id", sellerContext.user.id)
      .maybeSingle();

    if (error || !productRow) {
      return {
        ok: false,
        errorCode: "not_found"
      };
    }

    existingProduct = productRow as DbProductRow;
  }

  if (existingProduct) {
    const activeReservationCount = await getActiveReservationCountForProduct({
      productId: existingProduct.id,
      sellerId: sellerContext.user.id
    });

    if (
      activeReservationCount > 0 &&
      hasLockedCriticalListingChanges(existingProduct, values)
    ) {
      return {
        ok: false,
        errorCode: "listing_locked"
      };
    }
  }

  const slug = await buildUniqueSlug(values.title, existingProduct?.id ?? null);
  const payload = mapListingValuesToProductRow({
    values,
    sellerId: sellerContext.user.id,
    slug,
    existing: existingProduct
  });

  if (existingProduct) {
    const { error } = await supabase
      .from("products")
      .update({
        slug: payload.slug,
        title: payload.title,
        category: payload.category,
        species: payload.species,
        location_label: payload.location_label,
        sale_mode: payload.sale_mode,
        quantity_label: payload.quantity_label,
        age_estimate: payload.age_estimate,
        weight_estimate: payload.weight_estimate,
        price_fcfa: payload.price_fcfa,
        deposit_amount_fcfa: payload.deposit_amount_fcfa,
        payment_eligible: payload.payment_eligible,
        status: payload.status,
        summary: payload.summary,
        description: payload.description
      })
      .eq("id", existingProduct.id)
      .eq("seller_id", sellerContext.user.id);

    if (error) {
      return {
        ok: false,
        errorCode: "save_failed"
      };
    }

    const uploadedPaths = await uploadProductPhotoFiles({
      sellerId: sellerContext.user.id,
      productId: existingProduct.id,
      coverFile: uploadInput.coverFile,
      galleryFiles: uploadInput.galleryFiles
    });
    const expectedGalleryUploads =
      uploadInput.galleryFiles?.filter((file) => isLikelyUploadedImageFile(file)).length ?? 0;
    const expectedCoverUploads =
      isLikelyUploadedImageFile(uploadInput.coverFile) ? 1 : 0;

    if (
      uploadedPaths.failedCount > 0 ||
      (expectedCoverUploads > 0 && !uploadedPaths.coverPath) ||
      uploadedPaths.galleryPaths.length !== expectedGalleryUploads
    ) {
      return {
        ok: false,
        errorCode: "invalid_photos"
      };
    }

    const photosSaved = await persistDatabaseProductPhotos({
      productId: existingProduct.id,
      title: payload.title,
      values: mergeUploadedPhotoPaths(
        values,
        uploadedPaths,
        uploadInput.galleryOrderingTokens
      )
    });

    if (!photosSaved) {
      return {
        ok: false,
        errorCode: "save_failed"
      };
    }

    return {
      ok: true,
      listingId: existingProduct.id,
      mode: "updated"
    };
  }

  const insertPayload = { ...payload };
  delete (insertPayload as { id?: string }).id;
  const { data: createdProduct, error: createError } = await supabase
    .from("products")
    .insert(insertPayload)
    .select("id")
    .single();

  if (createError || !createdProduct) {
    return {
      ok: false,
      errorCode: "save_failed"
    };
  }

  const createdId = (createdProduct as { id: string }).id;
  const uploadedPaths = await uploadProductPhotoFiles({
    sellerId: sellerContext.user.id,
    productId: createdId,
    coverFile: uploadInput.coverFile,
    galleryFiles: uploadInput.galleryFiles
  });
  const expectedGalleryUploads =
    uploadInput.galleryFiles?.filter((file) => isLikelyUploadedImageFile(file)).length ?? 0;
  const expectedCoverUploads =
    isLikelyUploadedImageFile(uploadInput.coverFile) ? 1 : 0;

    if (
      uploadedPaths.failedCount > 0 ||
      (expectedCoverUploads > 0 && !uploadedPaths.coverPath) ||
      uploadedPaths.galleryPaths.length !== expectedGalleryUploads
    ) {
      return {
        ok: false,
        errorCode: "invalid_photos"
      };
    }

  const photosSaved = await persistDatabaseProductPhotos({
    productId: createdId,
    title: payload.title,
    values: mergeUploadedPhotoPaths(
      values,
      uploadedPaths,
      uploadInput.galleryOrderingTokens
    )
  });

  if (!photosSaved) {
    return {
      ok: false,
      errorCode: "save_failed"
    };
  }

  return {
    ok: true,
    listingId: createdId,
    mode: "created"
  };
}

export async function updateSellerListingAvailability(input: {
  listingId: string;
  nextStatus: "published" | "paused";
}): Promise<UpdateSellerListingAvailabilityResult> {
  const session = await getCurrentSession();

  if (!session) {
    return {
      ok: false,
      errorCode: "not_allowed"
    };
  }

  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    const products = await getStoredLocalSellerProducts();
    const existingProduct =
      products.find((product) => product.id === input.listingId) ?? null;

    if (!existingProduct) {
      return {
        ok: false,
        errorCode: "not_found"
      };
    }

    if (existingProduct.status === "sold") {
      return {
        ok: false,
        errorCode: "sold_locked"
      };
    }

    const nextProducts = products.map((product) =>
      product.id === input.listingId
        ? { ...product, status: input.nextStatus as DbProductStatus }
        : product
    );

    await saveStoredLocalSellerProducts(nextProducts);

    return {
      ok: true,
      listingId: existingProduct.id,
      slug: existingProduct.slug,
      nextStatus: input.nextStatus
    };
  }

  const sellerContext = await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return {
      ok: false,
      errorCode: "not_allowed"
    };
  }

  const { data: productRow, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", input.listingId)
    .eq("seller_id", sellerContext.user.id)
    .maybeSingle();

  if (error || !productRow) {
    return {
      ok: false,
      errorCode: "not_found"
    };
  }

  const existingProduct = productRow as DbProductRow;

  if (existingProduct.status === "sold") {
    return {
      ok: false,
      errorCode: "sold_locked"
    };
  }

  const activeReservationCount = await getActiveReservationCountForProduct({
    productId: existingProduct.id,
    sellerId: sellerContext.user.id
  });

  if (activeReservationCount > 0) {
    return {
      ok: false,
      errorCode: "locked"
    };
  }

  const { error: updateError } = await supabase
    .from("products")
    .update({
      status: input.nextStatus
    })
    .eq("id", existingProduct.id)
    .eq("seller_id", sellerContext.user.id);

  if (updateError) {
    return {
      ok: false,
      errorCode: "save_failed"
    };
  }

  return {
    ok: true,
    listingId: existingProduct.id,
    slug: existingProduct.slug,
    nextStatus: input.nextStatus
  };
}

export async function deleteSellerListingPhoto(input: {
  listingId: string;
  photoStoragePath: string;
}): Promise<DeleteSellerListingPhotoResult> {
  const session = await getCurrentSession();

  if (!session) {
    return {
      ok: false,
      errorCode: "not_allowed"
    };
  }

  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    const localProduct = await getLocalProductById(input.listingId);

    if (!localProduct) {
      return {
        ok: false,
        errorCode: "not_found"
      };
    }

    const existingPhotos = await getStoredLocalSellerProductPhotos();
    const targetPhotos = existingPhotos.filter(
      (photo) => photo.product_id === input.listingId
    );
    const remainingPhotos = targetPhotos.filter(
      (photo) => photo.storage_path !== input.photoStoragePath
    );

    if (remainingPhotos.length === targetPhotos.length) {
      return {
        ok: false,
        errorCode: "not_found"
      };
    }

    const nextPhotos = existingPhotos.filter(
      (photo) => photo.product_id !== input.listingId
    );

    nextPhotos.unshift(...reorderRetainedPhotoRows(remainingPhotos));
    await saveStoredLocalSellerProductPhotos(nextPhotos);

    return {
      ok: true
    };
  }

  const sellerContext = await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return {
      ok: false,
      errorCode: "not_allowed"
    };
  }

  const { data: productRow, error: productError } = await supabase
    .from("products")
    .select("id")
    .eq("id", input.listingId)
    .eq("seller_id", sellerContext.user.id)
    .maybeSingle();

  if (productError || !productRow) {
    return {
      ok: false,
      errorCode: "not_found"
    };
  }

  const targetPhotos = await getDatabaseProductPhotosByProductId(input.listingId);
  const remainingPhotos = targetPhotos.filter(
    (photo) => photo.storage_path !== input.photoStoragePath
  );

  if (remainingPhotos.length === targetPhotos.length) {
    return {
      ok: false,
      errorCode: "not_found"
    };
  }

  const deleteResult = await supabase
    .from("product_photos")
    .delete()
    .eq("product_id", input.listingId);

  if (deleteResult.error) {
    return {
      ok: false,
      errorCode: "save_failed"
    };
  }

  if (remainingPhotos.length === 0) {
    return {
      ok: true
    };
  }

  const insertResult = await supabase.from("product_photos").insert(
    reorderRetainedPhotoRows(remainingPhotos).map((photo) => ({
      product_id: photo.product_id,
      storage_path: photo.storage_path,
      alt_text: photo.alt_text,
      sort_order: photo.sort_order,
      is_cover: photo.is_cover
    }))
  );

  if (insertResult.error) {
    return {
      ok: false,
      errorCode: "save_failed"
    };
  }

  return {
    ok: true
  };
}

export const getSellerDashboardData = cache(async function getSellerDashboardData(): Promise<SellerDashboardData> {
  const session = await getCurrentSession();
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return buildLocalSellerDashboard(session?.fullName);
  }

  const sellerContext = await ensureSellerContextFromSession();

  if (!sellerContext) {
    return buildEmptySellerDashboard({
      sellerName: session?.fullName ?? "Vendeur",
      verificationLabel: "Session non raccordee"
    });
  }

  const [
    { data: productRows, error: productRowsError },
    { data: orderRows, error: orderRowsError }
  ] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .eq("seller_id", sellerContext.user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("*")
      .eq("seller_id", sellerContext.user.id)
      .order("created_at", { ascending: false })
  ]);

  if (productRowsError || orderRowsError) {
    return buildEmptySellerDashboard({
      sellerName: sellerContext.profile.display_name,
      verificationLabel: mapVerificationStatus(
        sellerContext.profile.verification_status
      )
    });
  }

  const products = (productRows ?? []) as DbProductRow[];
  const orders = (orderRows ?? []) as DbOrderRow[];
  const orderIds = orders.map((order) => order.id);
  const productIds = products.map((product) => product.id);

  let payments: DbPaymentRow[] = [];
  let productPhotos: DbProductPhotoRow[] = [];

  const [paymentRowsResult, photoRowsResult] = await Promise.all([
    orderIds.length > 0
      ? supabase
          .from("payments")
          .select("*")
          .in("order_id", orderIds)
          .eq("status", "succeeded")
      : Promise.resolve({ data: [] as DbPaymentRow[] }),
    productIds.length > 0
      ? supabase
          .from("product_photos")
          .select("*")
          .in("product_id", productIds)
          .order("sort_order", { ascending: true })
      : Promise.resolve({ data: [] as DbProductPhotoRow[] })
  ]);

  payments = (paymentRowsResult.data ?? []) as DbPaymentRow[];
  productPhotos = (photoRowsResult.data ?? []) as DbProductPhotoRow[];

  const verificationLabel = mapVerificationStatus(
    sellerContext.profile.verification_status
  );

  return {
    sellerName: sellerContext.profile.display_name,
    verificationLabel,
    stats: buildSellerStats({
      products,
      orders,
      payments,
      verificationLabel
    }),
    listings: buildSellerListings({
      products,
      orders,
      photosByProductId: groupPhotosByProductId(productPhotos)
    })
  };
});

export async function ensureSellerSessionContext(input: {
  fullName: string;
  phone: string;
}) {
  return ensureSellerContextByIdentity(input);
}

export const getSellerInventoryData = cache(async function getSellerInventoryData(): Promise<SellerInventoryData> {
  const session = await getCurrentSession();
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    const products = await getStoredLocalSellerProducts();
    const photos = await getStoredLocalSellerProductPhotos();

    return buildSellerInventoryData({
      sellerName: session?.fullName ?? "Vendeur",
      products,
      orders: [],
      photos
    });
  }

  const sellerContext = await ensureSellerContextFromSession();

  if (!sellerContext) {
    return {
      sellerName: session?.fullName ?? "Vendeur",
      activeCount: 0,
      reservedCount: 0,
      soldCount: 0,
      items: []
    };
  }

  const [
    { data: productRows, error: productRowsError },
    { data: orderRows, error: orderRowsError }
  ] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .eq("seller_id", sellerContext.user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("*")
      .eq("seller_id", sellerContext.user.id)
      .order("created_at", { ascending: false })
  ]);

  if (productRowsError || orderRowsError) {
    return {
      sellerName: sellerContext.profile.display_name,
      activeCount: 0,
      reservedCount: 0,
      soldCount: 0,
      items: []
    };
  }

  const products = (productRows ?? []) as DbProductRow[];
  const orders = (orderRows ?? []) as DbOrderRow[];
  const productIds = products.map((product) => product.id);

  const photoRowsResult =
    productIds.length > 0
      ? await supabase
          .from("product_photos")
          .select("*")
          .in("product_id", productIds)
          .order("sort_order", { ascending: true })
      : { data: [] as DbProductPhotoRow[] };

  const productPhotos = (photoRowsResult.data ?? []) as DbProductPhotoRow[];

  return buildSellerInventoryData({
    sellerName: sellerContext.profile.display_name,
    products,
    orders,
    photos: productPhotos
  });
});

export const getSellerSalesData = cache(async function getSellerSalesData(): Promise<SellerSalesData> {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return buildEmptySellerSalesData();
  }

  const sellerContext = await ensureSellerContextFromSession();

  if (!sellerContext) {
    return buildEmptySellerSalesData();
  }

  const { data: orderRows, error: orderRowsError } = await supabase
    .from("orders")
    .select("*")
    .eq("seller_id", sellerContext.user.id)
    .order("created_at", { ascending: false });

  if (orderRowsError || !orderRows || orderRows.length === 0) {
    return buildEmptySellerSalesData();
  }

  const orders = orderRows as DbOrderRow[];
  const productIds = [...new Set(orders.map((order) => order.product_id))];
  const buyerIds = [...new Set(orders.map((order) => order.buyer_id))];
  const orderIds = orders.map((order) => order.id);

  const [{ data: productRows }, { data: buyerRows }, { data: paymentRows }] = await Promise.all([
    supabase.from("products").select("*").in("id", productIds),
    supabase.from("app_users").select("*").in("id", buyerIds),
    supabase.from("payments").select("*").in("order_id", orderIds).eq("status", "succeeded")
  ]);

  return buildSellerSalesData({
    orders,
    products: (productRows ?? []) as DbProductRow[],
    buyers: (buyerRows ?? []) as DbAppUserRow[],
    payments: (paymentRows ?? []) as DbPaymentRow[]
  });
});

export const getSellerOrdersData = cache(async function getSellerOrdersData(): Promise<SellerOrdersData> {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return buildEmptySellerOrdersData();
  }

  const sellerContext = await ensureSellerContextFromSession();

  if (!sellerContext) {
    return buildEmptySellerOrdersData();
  }

  const { data: orderRows, error: orderRowsError } = await supabase
    .from("orders")
    .select("*")
    .eq("seller_id", sellerContext.user.id)
    .order("created_at", { ascending: false });

  if (orderRowsError || !orderRows || orderRows.length === 0) {
    return buildEmptySellerOrdersData();
  }

  const orders = orderRows as DbOrderRow[];
  const productIds = [...new Set(orders.map((order) => order.product_id))];
  const buyerIds = [...new Set(orders.map((order) => order.buyer_id))];

  const [{ data: productRows }, { data: buyerRows }] = await Promise.all([
    supabase.from("products").select("*").in("id", productIds),
    supabase.from("app_users").select("*").in("id", buyerIds)
  ]);

  return buildSellerOrdersData({
    orders,
    products: (productRows ?? []) as DbProductRow[],
    buyers: (buyerRows ?? []) as DbAppUserRow[]
  });
});

export const getSellerPaymentsData = cache(async function getSellerPaymentsData(): Promise<SellerPaymentsData> {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return buildEmptySellerPaymentsState();
  }

  const sellerContext = await ensureSellerContextFromSession();

  if (!sellerContext) {
    return buildEmptySellerPaymentsState();
  }

  const { data: orderRows, error: orderRowsError } = await supabase
    .from("orders")
    .select("*")
    .eq("seller_id", sellerContext.user.id)
    .order("created_at", { ascending: false });

  if (orderRowsError || !orderRows || orderRows.length === 0) {
    return buildEmptySellerPaymentsState();
  }

  const orders = orderRows as DbOrderRow[];
  const productIds = [...new Set(orders.map((order) => order.product_id))];
  const buyerIds = [...new Set(orders.map((order) => order.buyer_id))];
  const orderIds = orders.map((order) => order.id);

  const [
    { data: productRows },
    { data: buyerRows },
    { data: paymentRows },
    { data: milestoneRows },
    withdrawalRequestResult,
    paymentMethodResult
  ] = await Promise.all([
    supabase.from("products").select("*").in("id", productIds),
    supabase.from("app_users").select("*").in("id", buyerIds),
    supabase
      .from("payments")
      .select("*")
      .in("order_id", orderIds)
      .order("created_at", { ascending: false }),
    supabase
      .from("order_milestones")
      .select("*")
      .in("order_id", orderIds)
      .order("sort_order", { ascending: true }),
    supabase
      .from("withdrawal_requests")
      .select("*")
      .eq("seller_user_id", sellerContext.user.id)
      .order("requested_at", { ascending: false }),
    supabase
      .from("seller_payment_methods")
      .select("*")
      .eq("seller_user_id", sellerContext.user.id)
      .order("created_at", { ascending: true })
  ]);

  const withdrawalRequests = isMissingRelationError(withdrawalRequestResult.error)
    ? []
    : ((withdrawalRequestResult.data ?? []) as DbWithdrawalRequestRow[]);
  const paymentMethods = isMissingRelationError(paymentMethodResult.error)
    ? []
    : ((paymentMethodResult.data ?? []) as DbSellerPaymentMethodRow[]);

  return buildSellerPaymentsData({
    orders,
    products: (productRows ?? []) as DbProductRow[],
    buyers: (buyerRows ?? []) as DbAppUserRow[],
    payments: (paymentRows ?? []) as DbPaymentRow[],
    milestones: (milestoneRows ?? []) as DbOrderMilestoneRow[],
    withdrawalRequests,
    paymentMethods,
    sellerPhone: sellerContext.user.phone
  });
});

export const getSellerNotificationsData = cache(async function getSellerNotificationsData(): Promise<SellerNotificationsData> {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return buildEmptySellerNotificationsState();
  }

  const sellerContext = await ensureSellerContextFromSession();

  if (!sellerContext) {
    return buildEmptySellerNotificationsState();
  }

  const { data: orderRows, error: orderRowsError } = await supabase
    .from("orders")
    .select("*")
    .eq("seller_id", sellerContext.user.id)
    .order("updated_at", { ascending: false });

  if (orderRowsError || !orderRows || orderRows.length === 0) {
    return buildEmptySellerNotificationsState();
  }

  const orders = orderRows as DbOrderRow[];
  const productIds = [...new Set(orders.map((order) => order.product_id))];
  const buyerIds = [...new Set(orders.map((order) => order.buyer_id))];
  const orderIds = orders.map((order) => order.id);

  const [
    { data: productRows },
    { data: buyerRows },
    { data: paymentRows },
    { data: milestoneRows },
    notificationPrefsResult
  ] = await Promise.all([
    supabase.from("products").select("*").in("id", productIds),
    supabase.from("app_users").select("*").in("id", buyerIds),
    supabase
      .from("payments")
      .select("*")
      .in("order_id", orderIds)
      .order("created_at", { ascending: false }),
    supabase
      .from("order_milestones")
      .select("*")
      .in("order_id", orderIds)
      .order("sort_order", { ascending: true }),
    supabase
      .from("seller_notification_preferences")
      .select("*")
      .eq("seller_user_id", sellerContext.user.id)
      .maybeSingle()
  ]);

  const notificationsData = buildSellerNotificationsData({
    orders,
    products: (productRows ?? []) as DbProductRow[],
    buyers: (buyerRows ?? []) as DbAppUserRow[],
    payments: (paymentRows ?? []) as DbPaymentRow[],
    milestones: (milestoneRows ?? []) as DbOrderMilestoneRow[],
    verificationLabel: mapVerificationStatus(sellerContext.profile.verification_status),
    preferences: isMissingRelationError(notificationPrefsResult.error)
      ? null
      : ((notificationPrefsResult.data as DbSellerNotificationPreferencesRow | null) ?? null)
  });

  const readStateMap = await getNotificationReadStateMap(
    sellerContext.user.id,
    notificationsData.items.map((item) => item.id)
  );

  if (readStateMap.size === 0) {
    return notificationsData;
  }

  const items = notificationsData.items.map((item) => ({
    ...item,
    state: readStateMap.get(item.id) ? "read" : item.state
  }));

  return {
    ...notificationsData,
    ...buildNotificationCounts(items),
    items
  };
});

export const getSellerSettingsData = cache(async function getSellerSettingsData(): Promise<SellerSettingsData> {
  const session = await getCurrentSession();
  const supabase = getSupabaseWriteClient();

  const fallbackName = session?.fullName || "Ferme Yamba";
  const fallbackPhone = session?.phone || "+226 XX XX XX XX";

  if (!supabase) {
    return {
      sellerName: fallbackName,
      avatarUrl: null,
      phone: fallbackPhone,
      city: "Ouagadougou",
      verificationLabel: "Local",
      phoneVerified: false,
      farmName: fallbackName,
      farmLocation: "Ouagadougou",
      livestockTypes: ["Bovins", "Ovins", "Caprins"],
      description:
        "Elevage familial specialise dans les bovins, ovins et caprins avec suivi terrain et reservation securisee.",
      pendingDeletionRequest: false,
      paymentMethods: {
        orangeMoney: fallbackPhone,
        moovMoney: null,
        bankAccount: null
      },
      notificationSettings: DEFAULT_NOTIFICATION_SETTINGS,
      preferences: {
        language: "Francais",
        currency: "FCFA",
        primaryZone: "Ouagadougou"
      }
    };
  }

  const sellerContext = await ensureSellerContextFromSession();

  if (!sellerContext) {
    return {
      sellerName: fallbackName,
      avatarUrl: null,
      phone: fallbackPhone,
      city: "Ouagadougou",
      verificationLabel: "Session non raccordee",
      phoneVerified: false,
      farmName: fallbackName,
      farmLocation: "Ouagadougou",
      livestockTypes: ["Bovins", "Ovins", "Caprins"],
      description:
        "Elevage familial specialise dans les bovins, ovins et caprins avec suivi terrain et reservation securisee.",
      pendingDeletionRequest: false,
      paymentMethods: {
        orangeMoney: fallbackPhone,
        moovMoney: null,
        bankAccount: null
      },
      notificationSettings: DEFAULT_NOTIFICATION_SETTINGS,
      preferences: {
        language: "Francais",
        currency: "FCFA",
        primaryZone: "Ouagadougou"
      }
    };
  }

  const [paymentMethodsResult, notificationPrefsResult, accountRequestsResult] = await Promise.all([
    supabase
      .from("seller_payment_methods")
      .select("*")
      .eq("seller_user_id", sellerContext.user.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("seller_notification_preferences")
      .select("*")
      .eq("seller_user_id", sellerContext.user.id)
      .maybeSingle(),
    supabase
      .from("seller_account_requests")
      .select("*")
      .eq("seller_user_id", sellerContext.user.id)
      .eq("status", "open")
  ]);

  const paymentMethods = isMissingRelationError(paymentMethodsResult.error)
    ? []
    : ((paymentMethodsResult.data ?? []) as DbSellerPaymentMethodRow[]);
  const notificationPrefs =
    isMissingRelationError(notificationPrefsResult.error)
      ? null
      : ((notificationPrefsResult.data as DbSellerNotificationPreferencesRow | null) ?? null);
  const pendingDeletionRequest = isMissingRelationError(accountRequestsResult.error)
    ? false
    : (((accountRequestsResult.data ?? []) as DbSellerAccountRequestRow[]).some(
        (request) => request.request_type === "account_deletion"
      ));
  const mappedMethods = mapPaymentMethods(paymentMethods, sellerContext.user.phone);

  return {
    sellerName: sellerContext.profile.display_name,
    avatarUrl: sellerContext.profile.avatar_path
      ? resolveProductPhotoUrl(sellerContext.profile.avatar_path)
      : null,
    phone: sellerContext.user.phone,
    city: sellerContext.profile.city ?? "Ouagadougou",
    verificationLabel: mapVerificationStatus(sellerContext.profile.verification_status),
    phoneVerified: Boolean(sellerContext.user.phone_verified_at),
    farmName: sellerContext.profile.display_name,
    farmLocation: sellerContext.profile.city ?? "Ouagadougou",
    livestockTypes: mapLivestockTypes(sellerContext.profile.area),
    description:
      sellerContext.profile.description ??
      "Elevage familial specialise dans les bovins, ovins et caprins avec suivi terrain et reservation securisee.",
    pendingDeletionRequest,
    paymentMethods: mappedMethods,
    notificationSettings: mapNotificationSettings(notificationPrefs),
    preferences: {
      language: "Francais",
      currency: "FCFA",
      primaryZone: sellerContext.profile.city ?? "Ouagadougou"
    }
  };
});

export async function saveSellerProfileSettings(input: {
  sellerName: string;
  phone: string;
  city: string;
  avatarFile?: File | null;
}) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return { ok: false as const, reason: "storage_unavailable" as const };
  }

  const sellerContext = await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return { ok: false as const, reason: "not_allowed" as const };
  }

  const sellerName = input.sellerName.trim();
  const phone = input.phone.trim();
  const city = input.city.trim();

  if (sellerName.length < 2 || phone.length < 8 || city.length < 2) {
    return { ok: false as const, reason: "invalid_input" as const };
  }

  let avatarPath = sellerContext.profile.avatar_path;

  if (input.avatarFile && input.avatarFile.size > 0) {
    const avatarUpload = await uploadSellerAvatarFile({
      sellerId: sellerContext.user.id,
      file: input.avatarFile
    });

    if (avatarUpload.error === "invalid_file") {
      return { ok: false as const, reason: "invalid_input" as const };
    }

    if (avatarUpload.error === "storage_unavailable") {
      return { ok: false as const, reason: "storage_unavailable" as const };
    }

    if (avatarUpload.error || !avatarUpload.path) {
      return { ok: false as const, reason: "save_failed" as const };
    }

    avatarPath = avatarUpload.path;
  }

  const { error: userError } = await supabase
    .from("app_users")
    .update({
      full_name: sellerName,
      phone
    })
    .eq("id", sellerContext.user.id);

  if (userError) {
    return { ok: false as const, reason: "save_failed" as const };
  }

  const { error: profileError } = await supabase
    .from("seller_profiles")
    .update({
      display_name: sellerName,
      city,
      avatar_path: avatarPath
    })
    .eq("user_id", sellerContext.user.id);

  if (profileError) {
    return { ok: false as const, reason: "save_failed" as const };
  }

  await updateSession({
    fullName: sellerName,
    phone,
    avatarUrl: avatarPath ? resolveProductPhotoUrl(avatarPath) : null
  });

  return { ok: true as const };
}

export async function saveSellerFarmInfo(input: {
  farmName: string;
  location: string;
  description: string;
  livestockTypes: string[];
}) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return { ok: false as const, reason: "storage_unavailable" as const };
  }

  const sellerContext = await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return { ok: false as const, reason: "not_allowed" as const };
  }

  const farmName = input.farmName.trim();
  const location = input.location.trim();
  const description = input.description.trim();
  const livestockTypes = input.livestockTypes.filter(Boolean);

  if (farmName.length < 2 || location.length < 2 || description.length < 12) {
    return { ok: false as const, reason: "invalid_input" as const };
  }

  const { error } = await supabase
    .from("seller_profiles")
    .update({
      display_name: farmName,
      city: location,
      area: livestockTypes.join(", "),
      description
    })
    .eq("user_id", sellerContext.user.id);

  if (error) {
    return { ok: false as const, reason: "save_failed" as const };
  }

  await updateSession({
    fullName: farmName
  });

  return { ok: true as const };
}

export async function saveSellerPaymentMethods(input: {
  orangeMoney: string | null;
  moovMoney: string | null;
  bankAccount: string | null;
}) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return { ok: false as const, reason: "storage_unavailable" as const };
  }

  const sellerContext = await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return { ok: false as const, reason: "not_allowed" as const };
  }

  const entries: Array<{
    methodType: DbPaymentMethodType;
    value: string | null;
    label: string;
  }> = [
    {
      methodType: "orange_money",
      value: input.orangeMoney,
      label: "Orange Money"
    },
    {
      methodType: "moov_money",
      value: input.moovMoney,
      label: "Moov Money"
    },
    {
      methodType: "bank_account",
      value: input.bankAccount,
      label: "Compte bancaire"
    }
  ];

  const payload = entries
    .map((entry) => ({
      seller_user_id: sellerContext.user.id,
      method_type: entry.methodType,
      account_label: entry.label,
      account_value: entry.value?.trim() ?? "",
      is_primary: entry.methodType === "orange_money"
    }))
    .filter((entry) => entry.account_value.length > 0);

  const { error: deleteError } = await supabase
    .from("seller_payment_methods")
    .delete()
    .eq("seller_user_id", sellerContext.user.id);

  if (deleteError) {
    return {
      ok: false as const,
      reason: isMissingRelationError(deleteError) ? "schema_missing" as const : "save_failed" as const
    };
  }

  if (payload.length === 0) {
    return { ok: true as const };
  }

  const { error: insertError } = await supabase.from("seller_payment_methods").insert(payload);

  if (insertError) {
    return {
      ok: false as const,
      reason: isMissingRelationError(insertError) ? "schema_missing" as const : "save_failed" as const
    };
  }

  return { ok: true as const };
}

export async function saveSellerNotificationSettings(input: SellerNotificationSettings) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return { ok: false as const, reason: "storage_unavailable" as const };
  }

  const sellerContext = await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return { ok: false as const, reason: "not_allowed" as const };
  }

  const { error } = await supabase
    .from("seller_notification_preferences")
    .upsert({
      seller_user_id: sellerContext.user.id,
      order_notifications_enabled: input.orders,
      payment_notifications_enabled: input.payments,
      delivery_notifications_enabled: input.deliveries,
      message_notifications_enabled: input.messages
    });

  if (error) {
    return {
      ok: false as const,
      reason: isMissingRelationError(error) ? "schema_missing" as const : "save_failed" as const
    };
  }

  return { ok: true as const };
}

export async function requestSellerWithdrawal(input?: { amountFcfa?: number | null }) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return { ok: false as const, reason: "storage_unavailable" as const };
  }

  const sellerContext = await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return { ok: false as const, reason: "not_allowed" as const };
  }

  const { data: orderRows, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .eq("seller_id", sellerContext.user.id);

  if (orderError) {
    return { ok: false as const, reason: "save_failed" as const };
  }

  const orders = (orderRows ?? []) as DbOrderRow[];
  const orderIds = orders.map((order) => order.id);

  const [paymentRowsResult, withdrawalRowsResult, paymentMethodRowsResult] =
    await Promise.all([
      orderIds.length > 0
        ? supabase.from("payments").select("*").in("order_id", orderIds)
        : Promise.resolve({ data: [], error: null }),
      supabase
        .from("withdrawal_requests")
        .select("*")
        .eq("seller_user_id", sellerContext.user.id)
        .order("requested_at", { ascending: false }),
      supabase
        .from("seller_payment_methods")
        .select("*")
        .eq("seller_user_id", sellerContext.user.id)
        .order("created_at", { ascending: true })
    ]);

  if (paymentRowsResult.error) {
    return { ok: false as const, reason: "save_failed" as const };
  }

  if (withdrawalRowsResult.error && isMissingRelationError(withdrawalRowsResult.error)) {
    return { ok: false as const, reason: "schema_missing" as const };
  }

  if (paymentMethodRowsResult.error && isMissingRelationError(paymentMethodRowsResult.error)) {
    return { ok: false as const, reason: "schema_missing" as const };
  }

  const paymentsData = buildSellerPaymentsData({
    orders,
    products: [],
    buyers: [],
    payments: (paymentRowsResult.data ?? []) as DbPaymentRow[],
    milestones: [],
    withdrawalRequests: (withdrawalRowsResult.data ?? []) as DbWithdrawalRequestRow[],
    paymentMethods: (paymentMethodRowsResult.data ?? []) as DbSellerPaymentMethodRow[],
    sellerPhone: sellerContext.user.phone
  });

  if (paymentsData.pendingWithdrawalRequest) {
    return { ok: false as const, reason: "already_pending" as const };
  }

  if (!paymentsData.canRequestWithdrawal) {
    return {
      ok: false as const,
      reason: paymentsData.payoutMethodLabel ? "no_funds" as const : "missing_payout_method" as const
    };
  }

  const amountFcfa = input?.amountFcfa ?? paymentsData.withdrawalAvailableAmount;

  if (!amountFcfa || amountFcfa <= 0 || amountFcfa > paymentsData.withdrawalAvailableAmount) {
    return { ok: false as const, reason: "invalid_amount" as const };
  }

  const payoutMethods = mapPaymentMethods(
    (paymentMethodRowsResult.data ?? []) as DbSellerPaymentMethodRow[],
    sellerContext.user.phone
  );
  const payoutMethodLabel = mapPrimaryPayoutLabel(payoutMethods);

  const { error: insertError } = await supabase.from("withdrawal_requests").insert({
    seller_user_id: sellerContext.user.id,
    amount_fcfa: amountFcfa,
    payout_method_type: payoutMethods.orangeMoney
      ? "orange_money"
      : payoutMethods.moovMoney
        ? "moov_money"
        : payoutMethods.bankAccount
          ? "bank_account"
          : null,
    payout_target: payoutMethodLabel
  });

  if (insertError) {
    return {
      ok: false as const,
      reason: isMissingRelationError(insertError) ? "schema_missing" as const : "save_failed" as const
    };
  }

  return { ok: true as const, amountFcfa };
}

export async function verifySellerPhone() {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return { ok: false as const, reason: "storage_unavailable" as const };
  }

  const sellerContext = await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return { ok: false as const, reason: "not_allowed" as const };
  }

  const { error } = await supabase
    .from("app_users")
    .update({
      phone_verified_at: new Date().toISOString()
    })
    .eq("id", sellerContext.user.id);

  if (error) {
    return {
      ok: false as const,
      reason: isMissingRelationError(error) ? "schema_missing" as const : "save_failed" as const
    };
  }

  return { ok: true as const };
}

export async function invalidateSellerSessions() {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return { ok: false as const, reason: "storage_unavailable" as const };
  }

  const sellerContext = await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return { ok: false as const, reason: "not_allowed" as const };
  }

  const { error } = await supabase
    .from("app_users")
    .update({
      session_version: (sellerContext.user.session_version ?? 1) + 1
    })
    .eq("id", sellerContext.user.id);

  if (error) {
    return {
      ok: false as const,
      reason: isMissingRelationError(error) ? "schema_missing" as const : "save_failed" as const
    };
  }

  return { ok: true as const };
}

export async function deactivateSellerProfile() {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return { ok: false as const, reason: "storage_unavailable" as const };
  }

  const sellerContext = await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return { ok: false as const, reason: "not_allowed" as const };
  }

  const now = new Date().toISOString();

  const [{ error: userError }, { error: profileError }] = await Promise.all([
    supabase
      .from("app_users")
      .update({
        status: "suspended",
        session_version: (sellerContext.user.session_version ?? 1) + 1
      })
      .eq("id", sellerContext.user.id),
    supabase
      .from("seller_profiles")
      .update({
        verification_status: "suspended",
        suspended_at: now
      })
      .eq("user_id", sellerContext.user.id)
  ]);

  if (userError || profileError) {
    const error = userError ?? profileError;
    return {
      ok: false as const,
      reason: isMissingRelationError(error) ? "schema_missing" as const : "save_failed" as const
    };
  }

  return { ok: true as const };
}

export async function requestSellerAccountDeletion() {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return { ok: false as const, reason: "storage_unavailable" as const };
  }

  const sellerContext = await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return { ok: false as const, reason: "not_allowed" as const };
  }

  const { data: existingRows, error: existingError } = await supabase
    .from("seller_account_requests")
    .select("*")
    .eq("seller_user_id", sellerContext.user.id)
    .eq("request_type", "account_deletion")
    .eq("status", "open");

  if (existingError) {
    return {
      ok: false as const,
      reason: isMissingRelationError(existingError) ? "schema_missing" as const : "save_failed" as const
    };
  }

  if ((existingRows ?? []).length > 0) {
    return { ok: false as const, reason: "already_pending" as const };
  }

  const { error } = await supabase.from("seller_account_requests").insert({
    seller_user_id: sellerContext.user.id,
    request_type: "account_deletion",
    status: "open",
    note: "Demande creee depuis l'espace vendeur."
  });

  if (error) {
    return {
      ok: false as const,
      reason: isMissingRelationError(error) ? "schema_missing" as const : "save_failed" as const
    };
  }

  return { ok: true as const };
}

export async function getSellerInventoryItemById(itemId: string) {
  const inventory = await getSellerInventoryData();
  return inventory.items.find((item) => item.id === itemId) ?? null;
}

export async function getSellerSaleById(saleId: string) {
  const salesData = await getSellerSalesData();
  return salesData.sales.find((sale) => sale.id === saleId) ?? null;
}

export async function getSellerOrderById(orderId: string) {
  const ordersData = await getSellerOrdersData();
  return ordersData.orders.find((order) => order.id === orderId) ?? null;
}

export async function getSellerPaymentById(paymentId: string) {
  const paymentsData = await getSellerPaymentsData();
  return paymentsData.payments.find((payment) => payment.id === paymentId) ?? null;
}

export async function markSellerOrderReady(orderId: string) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return { ok: false as const, reason: "storage_unavailable" as const };
  }

  const sellerContext = await ensureWritableSellerContextFromSession();

  if (!sellerContext) {
    return { ok: false as const, reason: "not_allowed" as const };
  }

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .eq("seller_id", sellerContext.user.id)
    .maybeSingle();

  if (orderError || !orderRow) {
    return { ok: false as const, reason: "not_found" as const };
  }

  const order = orderRow as DbOrderRow;

  if (order.order_status === "completed" || order.order_status === "cancelled") {
    return { ok: false as const, reason: "locked" as const };
  }

  if (order.order_status !== "fully_paid") {
    return { ok: false as const, reason: "not_fully_paid" as const };
  }

  const notes = appendSellerReadyMarker(order.notes);

  const { error: updateError } = await supabase
    .from("orders")
    .update({
      notes,
      updated_at: new Date().toISOString()
    })
    .eq("id", orderId)
    .eq("seller_id", sellerContext.user.id);

  if (updateError) {
    return { ok: false as const, reason: "save_failed" as const };
  }

  return { ok: true as const };
}
