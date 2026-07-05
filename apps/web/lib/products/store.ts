import "server-only";

import {
  getStoredLocalSellerProductPhotos,
  getStoredLocalSellerProducts
} from "@/lib/products/local";
import { extractProductMetadata } from "@/lib/products/metadata";
import { rankCatalogueProducts } from "@/lib/products/ranking";
import { resolveProductPhotoUrl } from "@/lib/supabase/storage";
import { getSupabaseReadClient } from "@/lib/supabase/server";
import type {
  DbOrderRow,
  DbProductCategory,
  DbProductPhotoRow,
  DbProductRow,
  DbSaleMode,
  DbSellerProfileRow
} from "@/lib/supabase/types";
import type { PaymentMilestone, Product } from "@/lib/types";

const BLOCKED_PUBLIC_ORDER_STATUSES = [
  "reservation_pending",
  "deposit_paid",
  "partially_paid",
  "fully_paid",
  "completed"
] as const;

function mapCategory(category: DbProductCategory): Product["category"] {
  switch (category) {
    case "bovins":
      return "Bovins";
    case "ovins":
      return "Ovins";
    case "caprins":
      return "Caprins";
    case "volailles":
      return "Volailles";
  }
}

function mapSaleMode(saleMode: DbSaleMode) {
  return saleMode === "unit" ? "A l'unite" : "Par lot";
}

function buildDisplayPaymentPlan(
  row: DbProductRow,
  maxInstallments: number
): PaymentMilestone[] {
  if (!row.payment_eligible || row.deposit_amount_fcfa >= row.price_fcfa) {
    return [
      {
        label: "Paiement complet",
        amount: row.price_fcfa,
        dueDate: "Reservation",
        dueAt: null,
        status: "pending"
      }
    ];
  }

  const remaining = row.price_fcfa - row.deposit_amount_fcfa;

  return [
    {
      label: "Acompte minimum",
      amount: row.deposit_amount_fcfa,
      dueDate: "Reservation",
      dueAt: null,
      status: "pending"
    },
    {
      label: "Tranches flexibles",
      amount: remaining,
      dueDate: `Dates choisies a la reservation - jusqu'a ${maxInstallments} tranche${maxInstallments > 1 ? "s" : ""}`,
      dueAt: null,
      status: "locked"
    }
  ];
}

function mapProductRowToProduct(
  row: DbProductRow,
  seller?: DbSellerProfileRow,
  photos: DbProductPhotoRow[] = [],
  isReserved = false
): Product {
  const metadata = extractProductMetadata(row.description);
  const orderedPhotos = [...photos].sort((left, right) => left.sort_order - right.sort_order);
  const coverPhoto =
    resolveProductPhotoUrl(
      orderedPhotos.find((photo) => photo.is_cover)?.storage_path ??
        orderedPhotos[0]?.storage_path ??
        ""
    ) ||
    null;

  return {
    id: row.id,
    sellerId: row.seller_id,
    slug: row.slug,
    title: row.title,
    category: mapCategory(row.category),
    species: row.species,
    location: row.location_label,
    sellerName: seller?.display_name ?? "Vendeur verifie",
    sellerVerified: seller?.verification_status === "verified",
    price: row.price_fcfa,
    depositAmount: row.deposit_amount_fcfa,
    paymentEligible: row.payment_eligible,
    maxInstallments: metadata.maxInstallments,
    paymentPlan: buildDisplayPaymentPlan(row, metadata.maxInstallments),
    saleMode: mapSaleMode(row.sale_mode),
    quantityLabel: row.quantity_label,
    ageEstimate: row.age_estimate ?? "A confirmer",
    weightEstimate: row.weight_estimate ?? "A confirmer",
    summary: row.summary,
    description: metadata.visibleDescription,
    isReserved,
    isPublished: row.status === "published",
    coverPhotoUrl: coverPhoto,
    photoUrls: orderedPhotos.map((photo) => resolveProductPhotoUrl(photo.storage_path)),
    createdAt: row.created_at
  };
}

async function getReservedProductIds(productIds?: string[]) {
  const supabase = getSupabaseReadClient();

  if (!supabase) {
    return new Set<string>();
  }

  let query = supabase
    .from("orders")
    .select("product_id, order_status")
    .in("order_status", [...BLOCKED_PUBLIC_ORDER_STATUSES]);

  if (productIds && productIds.length > 0) {
    query = query.in("product_id", productIds);
  }

  const { data, error } = await query;

  if (error || !data) {
    return new Set<string>();
  }

  return new Set(
    (data as Pick<DbOrderRow, "product_id" | "order_status">[]).map((row) => row.product_id)
  );
}

async function getProductPhotosByProductIds(productIds: string[]) {
  const supabase = getSupabaseReadClient();

  if (!supabase || productIds.length === 0) {
    return new Map<string, DbProductPhotoRow[]>();
  }

  const { data, error } = await supabase
    .from("product_photos")
    .select("*")
    .in("product_id", productIds)
    .order("sort_order", { ascending: true });

  if (error || !data) {
    return new Map<string, DbProductPhotoRow[]>();
  }

  const photosByProductId = new Map<string, DbProductPhotoRow[]>();

  for (const photo of data as DbProductPhotoRow[]) {
    const existing = photosByProductId.get(photo.product_id) ?? [];
    existing.push(photo);
    photosByProductId.set(photo.product_id, existing);
  }

  return photosByProductId;
}

async function getSellerProfilesByIds(sellerIds: string[]) {
  const supabase = getSupabaseReadClient();

  if (!supabase || sellerIds.length === 0) {
    return new Map<string, DbSellerProfileRow>();
  }

  const { data, error } = await supabase
    .from("seller_profiles")
    .select("*")
    .in("user_id", sellerIds);

  if (error || !data) {
    return new Map<string, DbSellerProfileRow>();
  }

  return new Map(
    (data as DbSellerProfileRow[]).map((profile) => [profile.user_id, profile])
  );
}

async function getLocalCatalogueProducts() {
  const rows = await getStoredLocalSellerProducts();
  const photos = await getStoredLocalSellerProductPhotos();
  const photosByProductId = new Map<string, DbProductPhotoRow[]>();

  for (const photo of photos) {
    const existing = photosByProductId.get(photo.product_id) ?? [];
    existing.push(photo);
    photosByProductId.set(photo.product_id, existing);
  }

  return rows.map((row) =>
    mapProductRowToProduct(
      row,
      {
        user_id: row.seller_id,
        display_name: "Vendeur local",
        avatar_path: null,
        verification_status: "verified",
        city: null,
        area: null,
        description: null,
        verified_at: null,
        suspended_at: null,
        created_at: row.created_at,
        updated_at: row.updated_at
      },
      photosByProductId.get(row.id) ?? [],
      false
    )
  );
}

async function mapLocalProductsByIds(productIds: string[]) {
  const ids = new Set(productIds);
  const products = await getLocalCatalogueProducts();
  return products.filter((product) => ids.has(product.id));
}

export async function getCatalogueProducts() {
  const supabase = getSupabaseReadClient();

  if (!supabase) {
    const localProducts = await getLocalCatalogueProducts();
    return rankCatalogueProducts(localProducts);
  }

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (error || !data || data.length === 0) {
    const localProducts = await getLocalCatalogueProducts();
    return rankCatalogueProducts(localProducts);
  }

  const rows = data as DbProductRow[];
  const [sellerProfiles, photosByProductId, reservedProductIds] = await Promise.all([
    getSellerProfilesByIds([...new Set(rows.map((row) => row.seller_id))]),
    getProductPhotosByProductIds(rows.map((row) => row.id)),
    getReservedProductIds(rows.map((row) => row.id))
  ]);

  const mappedProducts = rows
    .filter((row) => !reservedProductIds.has(row.id))
    .map((row) =>
      mapProductRowToProduct(
        row,
        sellerProfiles.get(row.seller_id),
        photosByProductId.get(row.id) ?? [],
        false
      )
    );

  return rankCatalogueProducts(mappedProducts);
}

export async function getProductsByIds(productIds: string[]) {
  if (productIds.length === 0) {
    return [];
  }

  const supabase = getSupabaseReadClient();

  if (!supabase) {
    return mapLocalProductsByIds(productIds);
  }

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .in("id", productIds);

  if (error || !data || data.length === 0) {
    return mapLocalProductsByIds(productIds);
  }

  const rows = data as DbProductRow[];
  const [sellerProfiles, photosByProductId, reservedProductIds] = await Promise.all([
    getSellerProfilesByIds([...new Set(rows.map((row) => row.seller_id))]),
    getProductPhotosByProductIds(rows.map((row) => row.id)),
    getReservedProductIds(rows.map((row) => row.id))
  ]);

  return rows.map((row) =>
    mapProductRowToProduct(
      row,
      sellerProfiles.get(row.seller_id),
      photosByProductId.get(row.id) ?? [],
      reservedProductIds.has(row.id)
    )
  );
}

export async function getProductById(productId: string) {
  const products = await getProductsByIds([productId]);
  return products[0] ?? null;
}

export async function getProductBySlug(slug: string) {
  const supabase = getSupabaseReadClient();

  if (!supabase) {
    const products = await getLocalCatalogueProducts();
    return products.find((product) => product.slug === slug) ?? null;
  }

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) {
    const products = await getLocalCatalogueProducts();
    return products.find((product) => product.slug === slug) ?? null;
  }

  const row = data as DbProductRow;
  const [sellerProfiles, photosByProductId, reservedProductIds] = await Promise.all([
    getSellerProfilesByIds([row.seller_id]),
    getProductPhotosByProductIds([row.id]),
    getReservedProductIds([row.id])
  ]);

  return mapProductRowToProduct(
    row,
    sellerProfiles.get(row.seller_id),
    photosByProductId.get(row.id) ?? [],
    reservedProductIds.has(row.id)
  );
}
