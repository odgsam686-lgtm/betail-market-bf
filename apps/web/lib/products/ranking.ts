import type { Product } from "@/lib/types";

export type CatalogueRankingFilters = {
  q?: string;
  category?: string;
  payment?: "installment" | "";
  verified?: "1" | "";
};

function normalizeValue(value?: string | null) {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function getFreshnessScore(createdAt: string) {
  const createdAtTime = new Date(createdAt).getTime();

  if (Number.isNaN(createdAtTime)) {
    return 0;
  }

  const dayDifference = Math.max(
    0,
    Math.floor((Date.now() - createdAtTime) / (1000 * 60 * 60 * 24))
  );

  if (dayDifference <= 2) return 20;
  if (dayDifference <= 7) return 14;
  if (dayDifference <= 14) return 8;
  if (dayDifference <= 30) return 4;
  return 0;
}

function computeProductScore(
  product: Product,
  filters: CatalogueRankingFilters,
  sellerFrequency: Map<string, number>
) {
  const normalizedQuery = normalizeValue(filters.q);
  let score = 0;

  if (filters.category && product.category === filters.category) {
    score += 120;
  }

  if (normalizedQuery.length > 0) {
    const normalizedTitle = normalizeValue(product.title);
    const normalizedLocation = normalizeValue(product.location);
    const normalizedSpecies = normalizeValue(product.species);
    const normalizedSummary = normalizeValue(product.summary);
    const normalizedSellerName = normalizeValue(product.sellerName);

    if (normalizedTitle.includes(normalizedQuery)) score += 90;
    if (normalizedLocation.includes(normalizedQuery)) score += 55;
    if (normalizedSpecies.includes(normalizedQuery)) score += 40;
    if (normalizedSummary.includes(normalizedQuery)) score += 20;
    if (normalizedSellerName.includes(normalizedQuery)) score += 20;
  }

  if (product.paymentEligible) {
    score += 30;
    score += Math.max(0, product.maxInstallments - 1) * 4;
  }

  if (product.sellerVerified) score += 25;
  if (product.coverPhotoUrl) score += 20;
  if (product.photoUrls.length > 1) score += 10;
  if (normalizeValue(product.summary).length > 0) score += 15;

  score += getFreshnessScore(product.createdAt);

  const sellerVisibleCount = sellerFrequency.get(product.sellerId) ?? 0;
  if (sellerVisibleCount > 2) {
    score -= (sellerVisibleCount - 2) * 15;
  }

  return score;
}

export function rankCatalogueProducts(
  products: Product[],
  filters: CatalogueRankingFilters = {}
) {
  const normalizedQuery = normalizeValue(filters.q);

  const filteredProducts = products.filter((product) => {
    if (!product.isPublished || product.isReserved) {
      return false;
    }

    if (filters.category && product.category !== filters.category) {
      return false;
    }

    if (filters.payment === "installment" && !product.paymentEligible) {
      return false;
    }

    if (filters.verified === "1" && !product.sellerVerified) {
      return false;
    }

    if (normalizedQuery.length === 0) {
      return true;
    }

    const searchableText = [
      product.title,
      product.location,
      product.sellerName,
      product.species,
      product.summary,
      product.category
    ]
      .map((value) => normalizeValue(value))
      .join(" ");

    return searchableText.includes(normalizedQuery);
  });

  const sellerFrequency = new Map<string, number>();
  for (const product of filteredProducts) {
    sellerFrequency.set(
      product.sellerId,
      (sellerFrequency.get(product.sellerId) ?? 0) + 1
    );
  }

  return filteredProducts
    .map((product) => ({
      product,
      score: computeProductScore(product, filters, sellerFrequency)
    }))
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }

      const rightCreatedAt = new Date(right.product.createdAt).getTime();
      const leftCreatedAt = new Date(left.product.createdAt).getTime();

      if (!Number.isNaN(rightCreatedAt) && !Number.isNaN(leftCreatedAt)) {
        return rightCreatedAt - leftCreatedAt;
      }

      return right.product.title.localeCompare(left.product.title);
    })
    .map(({ product }) => product);
}
