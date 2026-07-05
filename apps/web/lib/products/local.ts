import "server-only";

import { cookies } from "next/headers";

import { featuredProducts } from "@/lib/mock-data";
import { appendProductMetadata } from "@/lib/products/metadata";
import type {
  DbProductCategory,
  DbProductPhotoRow,
  DbProductRow,
  DbSaleMode
} from "@/lib/supabase/types";

const LOCAL_SELLER_PRODUCTS_COOKIE_NAME = "betail-market-bf-seller-products";
const LOCAL_SELLER_PRODUCT_PHOTOS_COOKIE_NAME = "betail-market-bf-seller-product-photos";

function mapDisplayCategoryToDb(category: (typeof featuredProducts)[number]["category"]): DbProductCategory {
  switch (category) {
    case "Bovins":
      return "bovins";
    case "Ovins":
      return "ovins";
    case "Caprins":
      return "caprins";
    case "Volailles":
      return "volailles";
  }
}

function mapDisplaySaleModeToDb(saleMode: string): DbSaleMode {
  return saleMode === "Par lot" ? "lot" : "unit";
}

function buildSeedProducts(): DbProductRow[] {
  const now = new Date().toISOString();

  return featuredProducts.map((product) => ({
    id: product.id,
    seller_id: "local-seller",
    slug: product.slug,
    title: product.title,
    category: mapDisplayCategoryToDb(product.category),
    species: product.species,
    location_label: product.location,
    sale_mode: mapDisplaySaleModeToDb(product.saleMode),
    quantity_label: product.quantityLabel,
    age_estimate: product.ageEstimate,
    weight_estimate: product.weightEstimate,
    price_fcfa: product.price,
    deposit_amount_fcfa: product.paymentEligible ? product.depositAmount : product.price,
    payment_eligible: product.paymentEligible,
    status: "published",
    summary: product.summary,
    description: appendProductMetadata({
      description: product.description,
      maxInstallments: product.maxInstallments
    }),
    available_from: null,
    created_at: now,
    updated_at: now
  }));
}

function buildSeedProductPhotos(): DbProductPhotoRow[] {
  const now = new Date().toISOString();

  return featuredProducts.flatMap((product) =>
    product.photoUrls.map((url, index) => ({
      id: `${product.id}-photo-${index + 1}`,
      product_id: product.id,
      storage_path: url,
      alt_text: `${product.title} - photo ${index + 1}`,
      sort_order: index,
      is_cover: index === 0,
      created_at: now
    }))
  );
}

function encodeLocalProducts(products: DbProductRow[]) {
  return encodeURIComponent(JSON.stringify(products));
}

function decodeLocalProducts(value?: string | null) {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as DbProductRow[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function encodeLocalProductPhotos(photos: DbProductPhotoRow[]) {
  return encodeURIComponent(JSON.stringify(photos));
}

function decodeLocalProductPhotos(value?: string | null) {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as DbProductPhotoRow[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function getStoredLocalSellerProducts() {
  const cookieStore = await cookies();
  const stored = decodeLocalProducts(
    cookieStore.get(LOCAL_SELLER_PRODUCTS_COOKIE_NAME)?.value
  );

  return stored.length > 0 ? stored : buildSeedProducts();
}

export async function getStoredLocalSellerProductPhotos() {
  const cookieStore = await cookies();
  const stored = decodeLocalProductPhotos(
    cookieStore.get(LOCAL_SELLER_PRODUCT_PHOTOS_COOKIE_NAME)?.value
  );

  return stored.length > 0 ? stored : buildSeedProductPhotos();
}

export async function saveStoredLocalSellerProducts(products: DbProductRow[]) {
  const cookieStore = await cookies();

  cookieStore.set(
    LOCAL_SELLER_PRODUCTS_COOKIE_NAME,
    encodeLocalProducts(products),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7
    }
  );
}

export async function saveStoredLocalSellerProductPhotos(photos: DbProductPhotoRow[]) {
  const cookieStore = await cookies();

  cookieStore.set(
    LOCAL_SELLER_PRODUCT_PHOTOS_COOKIE_NAME,
    encodeLocalProductPhotos(photos),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7
    }
  );
}
