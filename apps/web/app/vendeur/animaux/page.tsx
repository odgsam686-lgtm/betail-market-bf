import { SellerAnimalsView } from "@/components/vendor-animals/seller-animals-view";
import { getSellerInventoryData } from "@/lib/sellers/store";

type SellerAnimalsPageProps = {
  searchParams: Promise<{
    saved?: string;
    listingError?: string;
    listingStatus?: string;
  }>;
};

export default async function SellerAnimalsPage({
  searchParams
}: SellerAnimalsPageProps) {
  const inventory = await getSellerInventoryData();
  const params = await searchParams;

  return (
    <SellerAnimalsView
      activeCount={inventory.activeCount}
      items={inventory.items}
      listingError={params.listingError}
      listingStatus={params.listingStatus}
      reservedCount={inventory.reservedCount}
      savedMode={params.saved === "created" || params.saved === "updated" ? params.saved : undefined}
      soldCount={inventory.soldCount}
    />
  );
}
