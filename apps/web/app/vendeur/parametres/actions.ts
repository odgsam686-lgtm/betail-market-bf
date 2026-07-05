"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  deactivateSellerProfile,
  invalidateSellerSessions,
  requestSellerAccountDeletion,
  saveSellerFarmInfo,
  saveSellerNotificationSettings,
  saveSellerPaymentMethods,
  saveSellerProfileSettings,
  verifySellerPhone
} from "@/lib/sellers/store";
import { clearSession } from "@/lib/auth/session";

function getSettingsRedirect(status: string, section: string, error?: string) {
  const params = new URLSearchParams();
  params.set("status", status);
  params.set("section", section);

  if (error) {
    params.set("error", error);
  }

  return `/vendeur/parametres?${params.toString()}`;
}

export async function saveSellerProfileAction(formData: FormData) {
  const avatarFileEntry = formData.get("avatar_file");
  const result = await saveSellerProfileSettings({
    sellerName: String(formData.get("seller_name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    city: String(formData.get("city") ?? ""),
    avatarFile:
      avatarFileEntry instanceof File && avatarFileEntry.size > 0
        ? avatarFileEntry
        : null
  });

  if (!result.ok) {
    redirect(getSettingsRedirect("error", "profile", result.reason));
  }

  revalidatePath("/vendeur/parametres");
  revalidatePath("/vendeur/dashboard");
  redirect(getSettingsRedirect("saved", "profile"));
}

export async function saveSellerFarmInfoAction(formData: FormData) {
  const selectedTypes = formData
    .getAll("livestock_types")
    .map((entry) => String(entry))
    .filter(Boolean);

  const result = await saveSellerFarmInfo({
    farmName: String(formData.get("farm_name") ?? ""),
    location: String(formData.get("farm_location") ?? ""),
    description: String(formData.get("farm_description") ?? ""),
    livestockTypes: selectedTypes
  });

  if (!result.ok) {
    redirect(getSettingsRedirect("error", "farm", result.reason));
  }

  revalidatePath("/vendeur/parametres");
  revalidatePath("/vendeur/dashboard");
  redirect(getSettingsRedirect("saved", "farm"));
}

export async function saveSellerPaymentMethodsAction(formData: FormData) {
  const result = await saveSellerPaymentMethods({
    orangeMoney: String(formData.get("orange_money") ?? "").trim() || null,
    moovMoney: String(formData.get("moov_money") ?? "").trim() || null,
    bankAccount: String(formData.get("bank_account") ?? "").trim() || null
  });

  if (!result.ok) {
    redirect(getSettingsRedirect("error", "payment-methods", result.reason));
  }

  revalidatePath("/vendeur/parametres");
  revalidatePath("/vendeur/paiements");
  redirect(getSettingsRedirect("saved", "payment-methods"));
}

export async function saveSellerNotificationSettingsAction(formData: FormData) {
  const result = await saveSellerNotificationSettings({
    orders: formData.get("notifications_orders") === "on",
    payments: formData.get("notifications_payments") === "on",
    deliveries: formData.get("notifications_deliveries") === "on",
    messages: formData.get("notifications_messages") === "on"
  });

  if (!result.ok) {
    redirect(getSettingsRedirect("error", "notifications", result.reason));
  }

  revalidatePath("/vendeur/parametres");
  revalidatePath("/vendeur/notifications");
  redirect(getSettingsRedirect("saved", "notifications"));
}

export async function verifySellerPhoneAction() {
  const result = await verifySellerPhone();

  if (!result.ok) {
    redirect(getSettingsRedirect("error", "security", result.reason));
  }

  revalidatePath("/vendeur/parametres");
  redirect(getSettingsRedirect("saved", "phone-verification"));
}

export async function signOutAllDevicesAction() {
  const result = await invalidateSellerSessions();

  if (!result.ok) {
    redirect(getSettingsRedirect("error", "security", result.reason));
  }

  await clearSession();
  redirect("/connexion?revoked=1");
}

export async function deactivateSellerProfileAction() {
  const result = await deactivateSellerProfile();

  if (!result.ok) {
    redirect(getSettingsRedirect("error", "danger-zone", result.reason));
  }

  await clearSession();
  redirect("/connexion?disabled=1");
}

export async function requestSellerAccountDeletionAction() {
  const result = await requestSellerAccountDeletion();

  if (!result.ok) {
    redirect(getSettingsRedirect("error", "danger-zone", result.reason));
  }

  revalidatePath("/vendeur/parametres");
  redirect(getSettingsRedirect("saved", "account-deletion"));
}
