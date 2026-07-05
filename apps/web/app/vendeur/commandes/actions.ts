"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { sanitizeInternalPath } from "@/lib/auth/shared";
import { cancelSellerOrder } from "@/lib/orders/store";
import { markSellerOrderReady } from "@/lib/sellers/store";

export async function markSellerOrderReadyAction(formData: FormData) {
  const orderId = String(formData.get("orderId") ?? "").trim();
  const redirectTo = sanitizeInternalPath(
    String(formData.get("redirectTo") ?? "/vendeur/commandes").trim(),
    "/vendeur/commandes"
  );

  if (!orderId) {
    redirect(`${redirectTo}?error=missing-order`);
  }

  const result = await markSellerOrderReady(orderId);

  if (!result.ok) {
    redirect(`${redirectTo}?error=${result.reason}`);
  }

  revalidatePath("/vendeur/dashboard");
  revalidatePath("/vendeur/ventes");
  revalidatePath("/vendeur/commandes");
  revalidatePath(`/vendeur/commandes/${orderId}`);
  revalidatePath("/vendeur/paiements");
  revalidatePath("/vendeur/notifications");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/commandes");
  revalidatePath(`/dashboard/commandes/${orderId}`);
  revalidatePath("/dashboard/notifications");

  redirect(`${redirectTo}?updated=ready`);
}

export async function cancelSellerOrderAction(formData: FormData) {
  const orderId = String(formData.get("orderId") ?? "").trim();
  const redirectTo = sanitizeInternalPath(
    String(formData.get("redirectTo") ?? "/vendeur/commandes").trim(),
    "/vendeur/commandes"
  );

  if (!orderId) {
    redirect(`${redirectTo}?error=missing-order`);
  }

  const result = await cancelSellerOrder(orderId);

  if (!result.ok) {
    redirect(`${redirectTo}?error=cancel-${result.reason}`);
  }

  revalidatePath("/");
  revalidatePath("/catalogue");
  revalidatePath("/vendeur/dashboard");
  revalidatePath("/vendeur/animaux");
  revalidatePath(`/vendeur/animaux/${result.productId}`);
  revalidatePath("/vendeur/ventes");
  revalidatePath("/vendeur/commandes");
  revalidatePath(`/vendeur/commandes/${orderId}`);
  revalidatePath("/vendeur/paiements");
  revalidatePath("/vendeur/notifications");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/commandes");
  revalidatePath(`/dashboard/commandes/${orderId}`);
  revalidatePath("/dashboard/notifications");

  if (result.productSlug) {
    revalidatePath(`/catalogue/${result.productSlug}`);
  }

  redirect(`${redirectTo}?updated=cancelled`);
}
