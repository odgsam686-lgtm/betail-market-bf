import { SellerSalesView } from "@/components/vendor-sales/seller-sales-view";
import { getSellerSalesData } from "@/lib/sellers/store";

export default async function SellerSalesPage() {
  const salesData = await getSellerSalesData();

  return (
    <SellerSalesView
      inProgressCount={salesData.inProgressCount}
      paidCount={salesData.paidCount}
      recentActivity={salesData.recentActivity}
      sales={salesData.sales}
      totalCollected={salesData.totalCollected}
    />
  );
}
