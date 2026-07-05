"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { updateSellerListingAvailability } from "@/lib/sellers/store";

function getStringField(formData: FormData, key: string, fallback = "") {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() || fallback : fallback;
}

function appendQueryParam(path: string, key: string, value: string) {
  return `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(value)}`;
}

export async function toggleSellerListingAvailabilityAction(formData: FormData) {
  const listingId = getStringField(formData, "listingId");
  const nextStatus = getStringField(formData, "nextStatus") as "published" | "paused";
  const returnTo = getStringField(formData, "returnTo", "/vendeur/animaux");

  if (!listingId || !["published", "paused"].includes(nextStatus)) {
    redirect(appendQueryParam(returnTo, "listingError", "save_failed"));
  }

  const result = await updateSellerListingAvailability({
    listingId,
    nextStatus
  });

  if (!result.ok) {
    redirect(appendQueryParam(returnTo, "listingError", result.errorCode));
  }

  revalidatePath("/");
  revalidatePath("/catalogue");
  revalidatePath("/dashboard");
  revalidatePath("/vendeur/dashboard");
  revalidatePath("/vendeur/animaux");
  revalidatePath(`/vendeur/animaux/${result.listingId}`);
  revalidatePath(`/vendeur/annonces/${result.listingId}/modifier`);

  if (result.slug) {
    revalidatePath(`/catalogue/${result.slug}`);
  }

  redirect(appendQueryParam(returnTo, "listingStatus", result.nextStatus));
}
