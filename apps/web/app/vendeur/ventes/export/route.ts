import { NextResponse } from "next/server";

import { requireSession } from "@/lib/auth/session";
import { getSellerSalesData } from "@/lib/sellers/store";

function escapeCsvCell(value: string) {
  const normalized = value.replace(/"/g, '""');
  return `"${normalized}"`;
}

export async function GET() {
  await requireSession();
  const salesData = await getSellerSalesData();

  const header = [
    "Animal",
    "Client",
    "Montant",
    "Paiement",
    "Livraison",
    "Statut",
    "Date"
  ];

  const rows = salesData.sales.map((sale) => [
    sale.animal,
    sale.client,
    sale.amount,
    sale.paymentLabel,
    sale.deliveryLabel,
    sale.status,
    sale.createdAt
  ]);

  const csv = [header, ...rows]
    .map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(","))
    .join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="zeta-betail-ventes.csv"`
    }
  });
}
