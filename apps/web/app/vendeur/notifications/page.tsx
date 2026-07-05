import { SellerNotificationsView } from "@/components/vendor-notifications/seller-notifications-view";
import { getSellerNotificationsData } from "@/lib/sellers/store";

export default async function SellerNotificationsPage() {
  const notificationsData = await getSellerNotificationsData();

  return (
    <SellerNotificationsView
      importantCount={notificationsData.importantCount}
      items={notificationsData.items}
      preferences={notificationsData.preferences}
      todayCount={notificationsData.todayCount}
    />
  );
}
