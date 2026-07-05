import { SellerOrdersView } from "@/components/vendor-orders/seller-orders-view";
import { getSellerOrdersData } from "@/lib/sellers/store";

type SellerOrdersPageProps = {
  searchParams: Promise<{
    updated?: string;
    error?: string;
  }>;
};

function getOrdersFeedback(input: { updated?: string; error?: string }) {
  if (input.updated === "cancelled") {
    return {
      tone: "success" as const,
      title: "Commande annulee",
      message: "La reservation est stoppee. L'animal peut revenir dans le catalogue s'il reste publie."
    };
  }

  if (input.updated === "ready") {
    return {
      tone: "success" as const,
      title: "Commande mise a jour",
      message: "La commande est maintenant prete pour remise et attend la validation du client."
    };
  }

  if (input.error) {
    if (input.error.startsWith("cancel-")) {
      return {
        tone: "error" as const,
        title: "Annulation impossible",
        message: "Nous n'avons pas pu annuler cette commande pour le moment."
      };
    }

    if (input.error === "not_fully_paid") {
      return {
        tone: "error" as const,
        title: "Paiement encore incomplet",
        message: "Attendez le paiement complet avant de marquer cette commande prete pour remise."
      };
    }

    return {
      tone: "error" as const,
      title: "Action non terminee",
      message: "Nous n'avons pas pu mettre a jour cette commande pour le moment."
    };
  }

  return null;
}

export default async function SellerOrdersPage({
  searchParams
}: SellerOrdersPageProps) {
  const ordersData = await getSellerOrdersData();
  const params = await searchParams;
  const feedback = getOrdersFeedback(params);

  return (
    <SellerOrdersView
      completedCount={ordersData.completedCount}
      feedback={feedback}
      newCount={ordersData.newCount}
      orders={ordersData.orders}
      priorities={ordersData.priorities}
      scheduledDeliveryCount={ordersData.scheduledDeliveryCount}
      toPrepareCount={ordersData.toPrepareCount}
    />
  );
}
