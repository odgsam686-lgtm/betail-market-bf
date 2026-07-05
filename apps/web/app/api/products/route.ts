import { NextResponse } from "next/server";

import { getCatalogueProducts } from "@/lib/products/store";

export async function GET() {
  const featuredProducts = await getCatalogueProducts();

  return NextResponse.json({
    items: featuredProducts,
    total: featuredProducts.length
  });
}
