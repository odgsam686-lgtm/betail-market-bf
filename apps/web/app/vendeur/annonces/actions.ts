"use server";

import { redirect } from "next/navigation";

import { sanitizeInternalPath } from "@/lib/auth/shared";
import {
  deleteSellerListingPhoto,
  saveSellerListing,
  type SaveSellerListingResult
} from "@/lib/sellers/store";
import type { SellerListingFormValues } from "@/lib/types";

function getStringField(formData: FormData, key: string, fallback = "") {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() || fallback : fallback;
}

function getNumberField(formData: FormData, key: string) {
  const raw = getStringField(formData, key);
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function getMultilineField(formData: FormData, key: string) {
  const rawValues = formData
    .getAll(key)
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim())
    .filter((value) => value.length > 0);

  if (rawValues.length === 0) {
    return [];
  }

  return rawValues
    .flatMap((value) => value.split(/\r?\n/))
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function getOptionalFile(formData: FormData, key: string) {
  const value = formData.get(key);
  return value instanceof File && value.size > 0 ? value : null;
}

function getOptionalFiles(formData: FormData, key: string) {
  return formData
    .getAll(key)
    .filter((value): value is File => value instanceof File && value.size > 0);
}

function splitSelectedPhotoFiles(input: {
  coverFile: File | null;
  galleryFiles: File[];
}) {
  if (input.coverFile) {
    return {
      coverFile: input.coverFile,
      galleryFiles: input.galleryFiles,
      consumedFirstGalleryAsCover: false
    };
  }

  const [firstGalleryFile, ...remainingGalleryFiles] = input.galleryFiles;

  return {
    coverFile: firstGalleryFile ?? null,
    galleryFiles: remainingGalleryFiles,
    consumedFirstGalleryAsCover: Boolean(firstGalleryFile)
  };
}

function buildRedirectWithError(path: string, result: SaveSellerListingResult) {
  if (result.ok) {
    return path;
  }

  return `${path}${path.includes("?") ? "&" : "?"}error=${result.errorCode}`;
}

export async function upsertSellerListingAction(formData: FormData) {
  const redirectTo = sanitizeInternalPath(
    getStringField(formData, "redirectTo", "/vendeur/annonces/nouvelle"),
    "/vendeur/annonces/nouvelle"
  );

  const values: SellerListingFormValues = {
    id: getStringField(formData, "listingId") || null,
    slug: getStringField(formData, "slug") || null,
    title: getStringField(formData, "title"),
    category: getStringField(formData, "category", "bovins") as SellerListingFormValues["category"],
    species: getStringField(formData, "species"),
    locationLabel: getStringField(formData, "locationLabel"),
    saleMode: getStringField(formData, "saleMode", "unit") as SellerListingFormValues["saleMode"],
    quantityLabel: getStringField(formData, "quantityLabel"),
    ageEstimate: getStringField(formData, "ageEstimate"),
    weightEstimate: getStringField(formData, "weightEstimate"),
    priceFcfa: getNumberField(formData, "priceFcfa"),
    depositAmountFcfa: getNumberField(formData, "depositAmountFcfa"),
    paymentEligible: formData.get("paymentEligible") === "on",
    maxInstallments: getNumberField(formData, "maxInstallments"),
    status: getStringField(formData, "status", "draft") as SellerListingFormValues["status"],
    summary: getStringField(formData, "summary"),
    description: getStringField(formData, "description"),
    coverPhotoUrl: getStringField(formData, "coverPhotoUrl"),
    galleryPhotoUrls: getMultilineField(formData, "galleryPhotoUrls")
  };
  const selectedPhotoFiles = splitSelectedPhotoFiles({
    coverFile: getOptionalFile(formData, "coverPhotoFile"),
    galleryFiles: getOptionalFiles(formData, "galleryPhotoFiles")
  });
  const galleryOrderingTokens = selectedPhotoFiles.consumedFirstGalleryAsCover
    ? []
    : getMultilineField(formData, "galleryOrdering");

  const result = await saveSellerListing(values, {
    coverFile: selectedPhotoFiles.coverFile,
    galleryFiles: selectedPhotoFiles.galleryFiles,
    galleryOrderingTokens
  });

  if (!result.ok) {
    redirect(buildRedirectWithError(redirectTo, result));
  }

  redirect(`/vendeur/animaux?saved=${result.mode}`);
}

export async function deleteSellerListingPhotoAction(formData: FormData) {
  const listingId = getStringField(formData, "listingId");
  const photoStoragePath = getStringField(formData, "photoStoragePath");

  if (!listingId || !photoStoragePath) {
    redirect("/vendeur/animaux");
  }

  const result = await deleteSellerListingPhoto({
    listingId,
    photoStoragePath
  });

  if (!result.ok) {
    redirect(`/vendeur/annonces/${listingId}/modifier?photoError=${result.errorCode}`);
  }

  redirect(`/vendeur/annonces/${listingId}/modifier?photo=removed`);
}
