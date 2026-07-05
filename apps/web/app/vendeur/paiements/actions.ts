"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requestSellerWithdrawal } from "@/lib/sellers/store";

function getPaymentsRedirect(status: string, error?: string) {
  const params = new URLSearchParams();
  params.set("withdrawal", status);

  if (error) {
    params.set("error", error);
  }

  return `/vendeur/paiements?${params.toString()}`;
}

export async function requestSellerWithdrawalAction(formData: FormData) {
  const amountRaw = String(formData.get("withdrawal_amount_fcfa") ?? "").trim();
  const amountFcfa =
    amountRaw.length > 0 ? Number.parseInt(amountRaw.replace(/[^\d]/g, ""), 10) : null;

  const result = await requestSellerWithdrawal({
    amountFcfa: Number.isFinite(amountFcfa ?? NaN) ? amountFcfa : null
  });

  if (!result.ok) {
    redirect(getPaymentsRedirect("error", result.reason));
  }

  revalidatePath("/vendeur/paiements");
  redirect(getPaymentsRedirect("requested"));
}
