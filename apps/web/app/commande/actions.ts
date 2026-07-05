"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getSessionContactLabel, sanitizeInternalPath } from "@/lib/auth/shared";
import {
  cancelBuyerOrder,
  confirmBuyerOrderDelivery,
  createOrderDraft,
  payNextMilestone
} from "@/lib/orders/store";
import { getCurrentSession } from "@/lib/auth/session";
import { enforceRateLimits } from "@/lib/security/rate-limit";
import type { BuyerType, PaymentMode } from "@/lib/types";

function withRateLimit(productSlug: string, retryAfterSeconds: number) {
  const retry = Math.max(1, Math.ceil(retryAfterSeconds));
  return `/commande/nouvelle?product=${encodeURIComponent(productSlug)}&error=rate&retry=${retry}`;
}

function getStringField(formData: FormData, key: string, fallback = "") {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() || fallback : fallback;
}

function getStringListField(formData: FormData, key: string) {
  return formData
    .getAll(key)
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter(Boolean);
}

function getIntegerField(formData: FormData, key: string, fallback: number) {
  const value = formData.get(key);

  if (typeof value !== "string") {
    return fallback;
  }

  const parsed = Number.parseInt(value.trim(), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export async function createReservation(formData: FormData) {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/connexion");
  }

  const productSlug = getStringField(formData, "productSlug");
  const buyerType = getStringField(formData, "buyerType", "ceremonie") as BuyerType;
  const requestedMode = getStringField(formData, "paymentMode", "installment") as PaymentMode;
  const eventDate = getStringField(formData, "eventDate");
  const notes = getStringField(formData, "notes");
  const installmentDates = getStringListField(formData, "installmentDates");
  const installmentCount = getIntegerField(formData, "installmentCount", installmentDates.length || 2);

  const reservationRateLimit = await enforceRateLimits([
    {
      action: "orders:create:session",
      keyParts: [session.id],
      limit: 8,
      windowMs: 15 * 60 * 1000
    },
    {
      action: "orders:create:session-product",
      keyParts: [session.id, productSlug],
      limit: 3,
      windowMs: 10 * 60 * 1000
    }
  ]);

  if (!reservationRateLimit.allowed) {
    redirect(withRateLimit(productSlug, reservationRateLimit.retryAfterSeconds));
  }

  let order;

  try {
    order = await createOrderDraft({
      productSlug,
      buyerName: session.fullName,
      buyerPhone: getSessionContactLabel(session),
      buyerType,
      paymentMode: requestedMode,
      eventDate,
      notes,
      installmentDates,
      installmentCount
    });
  } catch (error) {
    if (error instanceof Error && error.message === "product_reserved") {
      redirect(`/catalogue/${productSlug}?reserved=1`);
    }

    if (error instanceof Error && error.message === "product_unavailable") {
      redirect(`/catalogue/${productSlug}?paused=1`);
    }

    throw error;
  }

  redirect(`/commande/${order.id}/paiement`);
}

export async function payReservationDeposit(formData: FormData) {
  const orderId = getStringField(formData, "orderId");
  const order = await payNextMilestone(orderId);

  if (!order) {
    redirect("/dashboard/commandes");
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/commandes");
  revalidatePath(`/dashboard/commandes/${order.id}`);
  revalidatePath("/dashboard/notifications");
  revalidatePath("/vendeur/dashboard");
  revalidatePath("/vendeur/ventes");
  revalidatePath("/vendeur/commandes");
  revalidatePath("/vendeur/paiements");
  revalidatePath("/vendeur/notifications");

  redirect(`/dashboard/commandes/${order.id}`);
}

export async function payRemainingMilestone(formData: FormData) {
  const orderId = getStringField(formData, "orderId");
  const order = await payNextMilestone(orderId);

  if (!order) {
    redirect("/dashboard/commandes");
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/commandes");
  revalidatePath(`/dashboard/commandes/${order.id}`);
  revalidatePath("/dashboard/notifications");
  revalidatePath("/vendeur/dashboard");
  revalidatePath("/vendeur/ventes");
  revalidatePath("/vendeur/commandes");
  revalidatePath("/vendeur/paiements");
  revalidatePath("/vendeur/notifications");

  redirect(`/dashboard/commandes/${order.id}`);
}

export async function confirmReservationDelivery(formData: FormData) {
  const orderId = getStringField(formData, "orderId");
  const result = await confirmBuyerOrderDelivery(orderId);

  if (!result.ok) {
    redirect(`/dashboard/commandes/${orderId}?delivery_error=${result.reason}`);
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/commandes");
  revalidatePath(`/dashboard/commandes/${result.orderId}`);
  revalidatePath("/dashboard/notifications");
  revalidatePath("/vendeur/dashboard");
  revalidatePath("/vendeur/ventes");
  revalidatePath("/vendeur/commandes");
  revalidatePath("/vendeur/paiements");
  revalidatePath("/vendeur/notifications");

  redirect(`/dashboard/commandes/${result.orderId}?delivery=confirmed`);
}

export async function cancelBuyerReservation(formData: FormData) {
  const orderId = getStringField(formData, "orderId");
  const redirectTo = sanitizeInternalPath(
    getStringField(formData, "redirectTo", "/dashboard/commandes"),
    "/dashboard/commandes"
  );
  const result = await cancelBuyerOrder(orderId);

  if (!result.ok) {
    redirect(`${redirectTo}?cancel_error=${result.reason}`);
  }

  revalidatePath("/");
  revalidatePath("/catalogue");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/commandes");
  revalidatePath(`/dashboard/commandes/${result.orderId}`);
  revalidatePath("/dashboard/notifications");
  revalidatePath("/vendeur/dashboard");
  revalidatePath("/vendeur/animaux");
  revalidatePath(`/vendeur/animaux/${result.productId}`);
  revalidatePath("/vendeur/ventes");
  revalidatePath("/vendeur/commandes");
  revalidatePath(`/vendeur/commandes/${result.orderId}`);
  revalidatePath("/vendeur/paiements");
  revalidatePath("/vendeur/notifications");

  if (result.productSlug) {
    revalidatePath(`/catalogue/${result.productSlug}`);
  }

  redirect(`${redirectTo}?cancelled=1`);
}
