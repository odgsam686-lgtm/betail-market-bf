import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";

import { getCurrentSession } from "@/lib/auth/session";
import { findAppUserByIdentity } from "@/lib/auth/account";
import {
  isOrderMarkedReadyFromNotes,
  stripInternalOrderMarkers
} from "@/lib/orders/workflow";
import {
  getProductById as getLiveProductById,
  getProductBySlug as getLiveProductBySlug,
  getProductsByIds as getLiveProductsByIds
} from "@/lib/products/store";
import { sanitizeProductMaxInstallments } from "@/lib/products/metadata";
import { getSupabaseWriteClient } from "@/lib/supabase/server";
import type { DbAppUserRow, DbOrderMilestoneRow, DbOrderRow, DbProductRow } from "@/lib/supabase/types";
import type {
  BuyerType,
  EscrowStatus,
  Order,
  OrderStatus,
  PaymentMilestone,
  PaymentMode,
  Product
} from "@/lib/types";

const ORDER_COOKIE_NAME = "betail-market-bf-orders";
const MIN_INSTALLMENT_COUNT = 1;
const MAX_INSTALLMENT_COUNT = 6;

function encodeOrders(orders: Order[]) {
  return encodeURIComponent(JSON.stringify(orders));
}

function decodeOrders(value?: string | null) {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as Order[];
    return Array.isArray(parsed)
      ? parsed.map((order) => ({
          ...order,
          sellerReady: order.sellerReady ?? false
        }))
      : [];
  } catch {
    return [];
  }
}

async function saveOrders(orders: Order[]) {
  const cookieStore = await cookies();
  cookieStore.set(ORDER_COOKIE_NAME, encodeOrders(orders), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });
}

function cloneMilestones(milestones: PaymentMilestone[]) {
  return milestones.map((milestone) => ({ ...milestone }));
}

function splitAmountAcrossInstallments(totalAmount: number, installmentCount: number) {
  const safeCount = Math.max(1, installmentCount);
  const baseAmount = Math.floor(totalAmount / safeCount);
  const remainder = totalAmount - baseAmount * safeCount;

  return Array.from({ length: safeCount }, (_, index) =>
    index === safeCount - 1 ? baseAmount + remainder : baseAmount
  );
}

function sanitizeInstallmentCount(value?: number | null) {
  if (!value || !Number.isFinite(value)) {
    return 2;
  }

  return Math.min(MAX_INSTALLMENT_COUNT, Math.max(MIN_INSTALLMENT_COUNT, Math.floor(value)));
}

function sanitizeInstallmentCountForProduct(input: {
  requestedCount?: number | null;
  maxInstallments?: number | null;
}) {
  return Math.min(
    sanitizeProductMaxInstallments(input.maxInstallments),
    sanitizeInstallmentCount(input.requestedCount)
  );
}

function formatMilestoneDueLabel(date: string, index: number, totalCount: number) {
  const formattedDate = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(`${date}T00:00:00`));

  if (totalCount === 1) {
    return `Solde - ${formattedDate}`;
  }

  if (index === totalCount - 1) {
    return `Solde final - ${formattedDate}`;
  }

  return `Echeance ${index + 1} - ${formattedDate}`;
}

function normalizeInstallmentDates(dates: string[]) {
  return dates
    .map((date) => date.trim())
    .filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date))
    .sort((left, right) => left.localeCompare(right));
}

function trimInstallmentDates(dates: string[], installmentCount?: number | null) {
  const normalizedDates = normalizeInstallmentDates(dates);
  const safeCount = sanitizeInstallmentCount(
    installmentCount ?? (normalizedDates.length > 0 ? normalizedDates.length : 2)
  );
  return {
    safeCount,
    dates: normalizedDates.slice(0, safeCount)
  };
}

function buildMilestones(
  product: Product,
  paymentMode: PaymentMode,
  installmentDates: string[] = [],
  installmentCount?: number | null
): PaymentMilestone[] {
  if (!product.paymentEligible || paymentMode === "full") {
    return [
      {
        label: "Paiement complet",
        amount: product.price,
        dueDate: "Reservation",
        dueAt: null,
        status: "pending" as const
      }
    ];
  }

  const { dates: normalizedDates, safeCount: installmentCountSafe } = trimInstallmentDates(
    installmentDates,
    installmentCount
  );
  const remainingAmount = Math.max(product.price - product.depositAmount, 0);
  const installmentAmounts = splitAmountAcrossInstallments(
    remainingAmount,
    installmentCountSafe
  );

  return [
    {
      label: "Acompte",
      amount: product.depositAmount,
      dueDate: "Reservation",
      dueAt: null,
      status: "pending" as const
    },
    ...installmentAmounts.map((amount, index) => ({
      label:
        installmentCountSafe === 1
          ? "Solde"
          : index === installmentCountSafe - 1
            ? "Solde final"
            : `Echeance ${index + 1}`,
      amount,
      dueDate:
        normalizedDates[index]
          ? formatMilestoneDueLabel(normalizedDates[index], index, installmentCountSafe)
          : `Date a confirmer ${index + 1}`,
      dueAt: normalizedDates[index] ?? null,
      status: "locked" as const
    }))
  ];
}

function buildDatabaseMilestones(
  product: Product,
  paymentMode: PaymentMode,
  installmentDates: string[] = [],
  installmentCount?: number | null
) {
  const milestones = buildMilestones(product, paymentMode, installmentDates, installmentCount);
  const { dates: normalizedDates } = trimInstallmentDates(installmentDates, installmentCount);

  return milestones.map((milestone, index) => ({
    label: milestone.label,
    amount_fcfa: milestone.amount,
    due_at: paymentMode === "installment" && index > 0 ? normalizedDates[index - 1] ?? null : null,
    due_label: milestone.dueDate,
    status: milestone.status,
    sort_order: index
  }));
}

function deriveOrderStatus(milestones: PaymentMilestone[]): {
  orderStatus: OrderStatus;
  escrowStatus: EscrowStatus;
} {
  const paidCount = milestones.filter((milestone) => milestone.status === "paid").length;
  const totalCount = milestones.length;

  if (paidCount === 0) {
    return {
      orderStatus: "reservation_pending",
      escrowStatus: "awaiting_deposit"
    };
  }

  if (paidCount === totalCount) {
    return {
      orderStatus: "fully_paid",
      escrowStatus: "awaiting_release"
    };
  }

  if (paidCount === 1) {
    return {
      orderStatus: "deposit_paid",
      escrowStatus: "funds_blocked"
    };
  }

  return {
    orderStatus: "partially_paid",
    escrowStatus: "funds_blocked"
  };
}

function advanceMilestones(milestones: PaymentMilestone[]) {
  const updated = cloneMilestones(milestones);
  const pendingIndex = updated.findIndex((milestone) => milestone.status === "pending");

  if (pendingIndex === -1) {
    return updated;
  }

  updated[pendingIndex] = {
    ...updated[pendingIndex],
    status: "paid"
  };

  const nextLockedIndex = updated.findIndex(
    (milestone, index) => index > pendingIndex && milestone.status === "locked"
  );

  if (nextLockedIndex !== -1) {
    updated[nextLockedIndex] = {
      ...updated[nextLockedIndex],
      status: "pending"
    };
  }

  return updated;
}

function cancelMilestones(milestones: PaymentMilestone[]) {
  return milestones.map((milestone) => ({
    ...milestone,
    status: "cancelled" as const
  }));
}

function mapDbMilestone(row: DbOrderMilestoneRow): PaymentMilestone {
  return {
    label: row.label,
    amount: row.amount_fcfa,
    dueDate: row.due_label ?? row.due_at ?? "A confirmer",
    dueAt: row.due_at,
    status: row.status
  };
}

function mapDbOrderToOrder(input: {
  orderRow: DbOrderRow;
  product: Product;
  buyer: DbAppUserRow;
  milestones: DbOrderMilestoneRow[];
}): Order {
  return {
    id: input.orderRow.id,
    productId: input.product.id,
    productSlug: input.product.slug,
    productTitle: input.product.title,
    productSummary: input.product.summary,
    buyerType: input.orderRow.buyer_type,
    paymentMode: input.orderRow.payment_mode,
    totalAmount: input.orderRow.total_amount_fcfa,
    depositAmount: input.orderRow.deposit_amount_fcfa,
    escrowStatus: input.orderRow.escrow_status,
    orderStatus: input.orderRow.order_status,
    sellerName: input.product.sellerName,
    location: input.product.location,
    createdAt: input.orderRow.created_at,
    buyerName: input.buyer.full_name,
    buyerPhone: input.buyer.phone,
    eventDate: input.orderRow.event_date ?? "",
    notes: stripInternalOrderMarkers(input.orderRow.notes),
    sellerReady: isOrderMarkedReadyFromNotes(input.orderRow.notes),
    milestones: input.milestones
      .sort((left, right) => left.sort_order - right.sort_order)
      .map(mapDbMilestone)
  };
}

async function ensureBuyerUser(input: {
  fullName: string;
  phone: string;
}) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return null;
  }

  const { data: existing } = await supabase
    .from("app_users")
    .select("*")
    .eq("phone", input.phone)
    .maybeSingle();

  if (existing) {
    return existing as DbAppUserRow;
  }

  const { data: created, error } = await supabase
    .from("app_users")
    .insert({
      role: "buyer",
      full_name: input.fullName,
      phone: input.phone,
      status: "active"
    })
    .select("*")
    .single();

  if (error || !created) {
    return null;
  }

  await supabase.from("buyer_profiles").upsert({
    user_id: created.id
  });

  return created as DbAppUserRow;
}

const getBuyerUserFromSession = cache(async function getBuyerUserFromSession() {
  const session = await getCurrentSession();

  if (!session) {
    return null;
  }

  return findAppUserByIdentity({
    userId: session.id,
    email: session.email,
    phone: session.phone
  });
});

const getCurrentAppUserFromSession = cache(async function getCurrentAppUserFromSession() {
  const session = await getCurrentSession();

  if (!session) {
    return null;
  }

  return findAppUserByIdentity({
    userId: session.id,
    email: session.email,
    phone: session.phone
  });
});

const getOrdersFromDatabaseForBuyer = cache(async function getOrdersFromDatabaseForBuyer() {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return null;
  }

  const buyer = await getBuyerUserFromSession();

  if (!buyer) {
    return [];
  }

  const { data: orderRows, error } = await supabase
    .from("orders")
    .select("*")
    .eq("buyer_id", buyer.id)
    .order("created_at", { ascending: false });

  if (error || !orderRows) {
    return null;
  }

  if (orderRows.length === 0) {
    return [];
  }

  const rows = orderRows as DbOrderRow[];
  const productIds = [...new Set(rows.map((row) => row.product_id))];
  const orderIds = rows.map((row) => row.id);

  const [{ data: milestoneRows }, liveProducts] = await Promise.all([
    supabase
      .from("order_milestones")
      .select("*")
      .in("order_id", orderIds)
      .order("sort_order", { ascending: true }),
    getLiveProductsByIds(productIds)
  ]);
  const productsById = new Map(
    liveProducts.map((product) => [product.id, product])
  );
  const milestonesByOrder = new Map<string, DbOrderMilestoneRow[]>();

  for (const milestone of (milestoneRows ?? []) as DbOrderMilestoneRow[]) {
    const existing = milestonesByOrder.get(milestone.order_id) ?? [];
    existing.push(milestone);
    milestonesByOrder.set(milestone.order_id, existing);
  }

  const mapped: Order[] = [];

  for (const row of rows) {
    const product = productsById.get(row.product_id);

    if (!product) {
      continue;
    }

    mapped.push(
      mapDbOrderToOrder({
        orderRow: row,
        product,
        buyer,
        milestones: milestonesByOrder.get(row.id) ?? []
      })
    );
  }

  return mapped;
});

export async function getStoredOrders() {
  const cookieStore = await cookies();
  return decodeOrders(cookieStore.get(ORDER_COOKIE_NAME)?.value);
}

export const getBuyerOrders = cache(async function getBuyerOrders() {
  const supabase = getSupabaseWriteClient();

  if (supabase) {
    const dbOrders = await getOrdersFromDatabaseForBuyer();
    return dbOrders ?? [];
  }

  const stored = await getStoredOrders();
  return stored;
});

export async function getBuyerOrderById(orderId: string) {
  const supabase = getSupabaseWriteClient();

  if (supabase) {
    const dbOrders = await getOrdersFromDatabaseForBuyer();
    return dbOrders?.find((order) => order.id === orderId) ?? null;
  }

  const stored = await getStoredOrders();
  const storedOrder = stored.find((order) => order.id === orderId);

  if (storedOrder) {
    return storedOrder;
  }

  return null;
}

export async function createOrderDraft(input: {
  productSlug: string;
  buyerName: string;
  buyerPhone: string;
  buyerType: BuyerType;
  paymentMode: PaymentMode;
  eventDate: string;
  notes: string;
  installmentDates?: string[];
  installmentCount?: number;
}) {
  const product = await getLiveProductBySlug(input.productSlug);

  if (!product) {
    throw new Error("Produit introuvable.");
  }

  if (!product.isPublished) {
    throw new Error("product_unavailable");
  }

  if (product.isReserved) {
    throw new Error("product_reserved");
  }

  const supabase = getSupabaseWriteClient();
  const normalizedEventDate =
    /^\d{4}-\d{2}-\d{2}$/.test(input.eventDate.trim()) ? input.eventDate.trim() : null;

  if (supabase) {
    const sessionBuyer = await getBuyerUserFromSession();
    const buyer =
      sessionBuyer ??
      (await ensureBuyerUser({
        fullName: input.buyerName,
        phone: input.buyerPhone
      }));

    if (sessionBuyer) {
      await supabase.from("buyer_profiles").upsert({
        user_id: sessionBuyer.id
      });
    }

    const { data: productRow } = await supabase
      .from("products")
      .select("*")
      .eq("slug", input.productSlug)
      .maybeSingle();

    if (buyer && productRow) {
      const normalizedMode: PaymentMode =
        product.paymentEligible && input.paymentMode === "installment"
          ? "installment"
          : "full";
      const normalizedInstallmentCount =
        normalizedMode === "installment"
          ? sanitizeInstallmentCountForProduct({
              requestedCount: input.installmentCount,
              maxInstallments: product.maxInstallments
            })
          : 0;
      const normalizedInstallmentDates =
        normalizedMode === "installment"
          ? trimInstallmentDates(input.installmentDates ?? [], normalizedInstallmentCount).dates
          : [];

      const { data: createdOrder, error: orderError } = await supabase
        .from("orders")
        .insert({
          product_id: (productRow as DbProductRow).id,
          buyer_id: buyer.id,
          seller_id: (productRow as DbProductRow).seller_id,
          buyer_type: input.buyerType,
          payment_mode: normalizedMode,
          order_status: "reservation_pending",
          escrow_status: "awaiting_deposit",
          total_amount_fcfa: product.price,
          deposit_amount_fcfa:
            normalizedMode === "installment" ? product.depositAmount : product.price,
          event_date: normalizedEventDate,
          notes: input.notes || null
        })
        .select("*")
        .single();

      if (!orderError && createdOrder) {
        const milestonePayload = buildDatabaseMilestones(
          product,
          normalizedMode,
          normalizedInstallmentDates,
          normalizedInstallmentCount
        ).map(
          (milestone) => ({
            ...milestone,
            order_id: createdOrder.id
          })
        );

        const { data: createdMilestones } = await supabase
          .from("order_milestones")
          .insert(milestonePayload)
          .select("*");

        return mapDbOrderToOrder({
          orderRow: createdOrder as DbOrderRow,
          product,
          buyer,
          milestones: (createdMilestones ?? []) as DbOrderMilestoneRow[]
        });
      }
    }
  }

  const normalizedMode: PaymentMode =
    product.paymentEligible && input.paymentMode === "installment" ? "installment" : "full";
  const normalizedInstallmentCount =
    normalizedMode === "installment"
      ? sanitizeInstallmentCountForProduct({
          requestedCount: input.installmentCount,
          maxInstallments: product.maxInstallments
        })
      : 0;
  const milestones = buildMilestones(
    product,
    normalizedMode,
    normalizedMode === "installment" ? input.installmentDates ?? [] : [],
    normalizedInstallmentCount
  );
  const { orderStatus, escrowStatus } = deriveOrderStatus(milestones);
  const order: Order = {
    id: `ord-${Date.now()}`,
    productId: product.id,
    productSlug: product.slug,
    productTitle: product.title,
    productSummary: product.summary,
    buyerType: input.buyerType,
    paymentMode: normalizedMode,
    totalAmount: product.price,
    depositAmount: normalizedMode === "installment" ? product.depositAmount : product.price,
    escrowStatus,
    orderStatus,
    sellerName: product.sellerName,
    location: product.location,
    createdAt: new Date().toISOString(),
    buyerName: input.buyerName,
    buyerPhone: input.buyerPhone,
    eventDate: normalizedEventDate ?? "A confirmer",
    notes: input.notes,
    sellerReady: false,
    milestones
  };

  const stored = await getStoredOrders();
  await saveOrders([order, ...stored]);

  return order;
}

export async function payNextMilestone(orderId: string) {
  const supabase = getSupabaseWriteClient();

  if (supabase) {
    const buyer = await getBuyerUserFromSession();

    if (buyer) {
      const { data: orderRow } = await supabase
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .eq("buyer_id", buyer.id)
        .maybeSingle();

      if (orderRow) {
        const { data: milestoneRows } = await supabase
          .from("order_milestones")
          .select("*")
          .eq("order_id", orderId)
          .order("sort_order", { ascending: true });

        const rawMilestones = (milestoneRows ?? []) as DbOrderMilestoneRow[];
        const pendingMilestone = rawMilestones.find(
          (milestone) => milestone.status === "pending"
        );

        if (pendingMilestone) {
          await supabase
            .from("order_milestones")
            .update({ status: "paid" })
            .eq("id", pendingMilestone.id);

          await supabase.from("payments").insert({
            order_id: orderId,
            milestone_id: pendingMilestone.id,
            amount_fcfa: pendingMilestone.amount_fcfa,
            provider: "manual_v1",
            status: "succeeded",
            paid_at: new Date().toISOString()
          });

          const nextLockedMilestone = rawMilestones.find(
            (milestone) =>
              milestone.sort_order > pendingMilestone.sort_order &&
              milestone.status === "locked"
          );

          if (nextLockedMilestone) {
            await supabase
              .from("order_milestones")
              .update({ status: "pending" })
              .eq("id", nextLockedMilestone.id);
          }
        }

        const { data: refreshedMilestones } = await supabase
          .from("order_milestones")
          .select("*")
          .eq("order_id", orderId)
          .order("sort_order", { ascending: true });

        const mappedMilestones = ((refreshedMilestones ?? []) as DbOrderMilestoneRow[]).map(
          mapDbMilestone
        );
        const statuses = deriveOrderStatus(mappedMilestones);

        await supabase
          .from("orders")
          .update({
            order_status: statuses.orderStatus,
            escrow_status: statuses.escrowStatus
          })
          .eq("id", orderId);

        const { data: updatedOrderRow } = await supabase
          .from("orders")
          .select("*")
          .eq("id", orderId)
          .maybeSingle();

        if (updatedOrderRow) {
          const product = await getLiveProductById((updatedOrderRow as DbOrderRow).product_id);

          if (product) {
            return mapDbOrderToOrder({
              orderRow: updatedOrderRow as DbOrderRow,
              product,
              buyer,
              milestones: (refreshedMilestones ?? []) as DbOrderMilestoneRow[]
            });
          }
        }
      }
    }
  }

  const stored = await getStoredOrders();
  const sourceOrders = stored;
  const index = sourceOrders.findIndex((order) => order.id === orderId);

  if (index === -1) {
    return null;
  }

  const existing = sourceOrders[index];
  const milestones = advanceMilestones(existing.milestones);
  const statuses = deriveOrderStatus(milestones);
  const updated: Order = {
    ...existing,
    milestones,
    ...statuses
  };

  const nextOrders = [...sourceOrders];
  nextOrders[index] = updated;
  await saveOrders(nextOrders);

  return updated;
}

async function cancelOrderByOwner(input: {
  orderId: string;
  owner: "buyer" | "seller";
}) {
  const supabase = getSupabaseWriteClient();

  if (supabase) {
    const currentUser = await getCurrentAppUserFromSession();

    if (!currentUser) {
      return { ok: false as const, reason: "not_allowed" as const };
    }

    const ownerColumn = input.owner === "buyer" ? "buyer_id" : "seller_id";
    const { data: orderRow, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .eq("id", input.orderId)
      .eq(ownerColumn, currentUser.id)
      .maybeSingle();

    if (orderError || !orderRow) {
      return { ok: false as const, reason: "not_found" as const };
    }

    const order = orderRow as DbOrderRow;

    if (order.order_status === "completed" || order.order_status === "cancelled") {
      return { ok: false as const, reason: "locked" as const };
    }

    const { error: milestoneError } = await supabase
      .from("order_milestones")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString()
      })
      .eq("order_id", order.id);

    if (milestoneError) {
      return { ok: false as const, reason: "save_failed" as const };
    }

    const { error: paymentError } = await supabase
      .from("payments")
      .update({
        status: "refunded"
      })
      .eq("order_id", order.id)
      .eq("status", "succeeded");

    if (paymentError) {
      return { ok: false as const, reason: "save_failed" as const };
    }

    const { error: updateError } = await supabase
      .from("orders")
      .update({
        order_status: "cancelled",
        escrow_status: "refunded",
        updated_at: new Date().toISOString()
      })
      .eq("id", order.id);

    if (updateError) {
      return { ok: false as const, reason: "save_failed" as const };
    }

    const product = await getLiveProductById(order.product_id);

    return {
      ok: true as const,
      orderId: order.id,
      productId: order.product_id,
      productSlug: product?.slug ?? null
    };
  }

  const stored = await getStoredOrders();
  const index = stored.findIndex((order) => order.id === input.orderId);

  if (index === -1) {
    return { ok: false as const, reason: "not_found" as const };
  }

  const existing = stored[index];

  if (existing.orderStatus === "completed" || existing.orderStatus === "cancelled") {
    return { ok: false as const, reason: "locked" as const };
  }

  const updated: Order = {
    ...existing,
    orderStatus: "cancelled",
    escrowStatus: "refunded",
    milestones: cancelMilestones(existing.milestones),
    sellerReady: false
  };

  const nextOrders = [...stored];
  nextOrders[index] = updated;
  await saveOrders(nextOrders);

  return {
    ok: true as const,
    orderId: updated.id,
    productId: updated.productId,
    productSlug: updated.productSlug
  };
}

export async function cancelBuyerOrder(orderId: string) {
  return cancelOrderByOwner({
    orderId,
    owner: "buyer"
  });
}

export async function cancelSellerOrder(orderId: string) {
  return cancelOrderByOwner({
    orderId,
    owner: "seller"
  });
}

export async function confirmBuyerOrderDelivery(orderId: string) {
  const supabase = getSupabaseWriteClient();

  if (supabase) {
    const buyer = await getBuyerUserFromSession();

    if (!buyer) {
      return { ok: false as const, reason: "not_allowed" as const };
    }

    const { data: orderRow, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .eq("buyer_id", buyer.id)
      .maybeSingle();

    if (orderError || !orderRow) {
      return { ok: false as const, reason: "not_found" as const };
    }

    const order = orderRow as DbOrderRow;

    if (order.order_status === "completed") {
      return { ok: true as const, orderId: order.id };
    }

    if (order.order_status !== "fully_paid") {
      return { ok: false as const, reason: "not_fully_paid" as const };
    }

    if (!isOrderMarkedReadyFromNotes(order.notes)) {
      return { ok: false as const, reason: "seller_not_ready" as const };
    }

    const { error: updateError } = await supabase
      .from("orders")
      .update({
        order_status: "completed",
        escrow_status: "released",
        updated_at: new Date().toISOString()
      })
      .eq("id", orderId)
      .eq("buyer_id", buyer.id);

    if (updateError) {
      return { ok: false as const, reason: "save_failed" as const };
    }

    await supabase
      .from("products")
      .update({
        status: "sold"
      })
      .eq("id", order.product_id);

    const { error: releaseError } = await supabase.from("escrow_releases").insert({
      order_id: order.id,
      decision: "release",
      amount_fcfa: order.total_amount_fcfa,
      decided_by: buyer.id,
      note: "Validation finale du client"
    });

    if (releaseError) {
      return { ok: false as const, reason: "save_failed" as const };
    }

    return { ok: true as const, orderId: order.id };
  }

  const stored = await getStoredOrders();
  const index = stored.findIndex((order) => order.id === orderId);

  if (index === -1) {
    return { ok: false as const, reason: "not_found" as const };
  }

  const existing = stored[index];

  if (existing.orderStatus === "completed") {
    return { ok: true as const, orderId: existing.id };
  }

  if (existing.orderStatus !== "fully_paid") {
    return { ok: false as const, reason: "not_fully_paid" as const };
  }

  if (!existing.sellerReady) {
    return { ok: false as const, reason: "seller_not_ready" as const };
  }

  const updated: Order = {
    ...existing,
    orderStatus: "completed",
    escrowStatus: "released"
  };

  const nextOrders = [...stored];
  nextOrders[index] = updated;
  await saveOrders(nextOrders);

  return { ok: true as const, orderId: updated.id };
}

export function getPendingMilestone(order: Order) {
  return order.milestones.find((milestone) => milestone.status === "pending") ?? null;
}
