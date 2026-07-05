import { NextResponse } from "next/server";

import { getCurrentSession } from "@/lib/auth/session";
import { getBuyerOrders } from "@/lib/orders/store";

export async function GET() {
  const session = await getCurrentSession();

  if (!session) {
    return NextResponse.json(
      {
        message: "Authentification requise."
      },
      { status: 401 }
    );
  }

  const buyerOrders = await getBuyerOrders();

  return NextResponse.json({
    items: buyerOrders,
    total: buyerOrders.length
  });
}
