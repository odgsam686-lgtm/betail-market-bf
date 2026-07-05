import { NextResponse } from "next/server";

import { getBuyerNotificationsData } from "@/lib/notifications/store";
import { getSellerNotificationsData } from "@/lib/sellers/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope");

  try {
    if (scope === "seller") {
      const data = await getSellerNotificationsData();
      return NextResponse.json({ unreadCount: data.unreadCount });
    }

    const data = await getBuyerNotificationsData();
    return NextResponse.json({ unreadCount: data.unreadCount });
  } catch {
    return NextResponse.json({ unreadCount: 0 });
  }
}
