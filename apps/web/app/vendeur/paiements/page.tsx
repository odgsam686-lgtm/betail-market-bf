import { SellerPaymentsView } from "@/components/vendor-payments/seller-payments-view";
import { getSellerPaymentsData } from "@/lib/sellers/store";

type SellerPaymentsPageProps = {
  searchParams: Promise<{
    withdrawal?: string;
    error?: string;
  }>;
};

function getFeedback(searchParams: {
  withdrawal?: string;
  error?: string;
}) {
  if (searchParams.withdrawal === "requested") {
    return {
      tone: "success" as const,
      title: "Retrait demande",
      message:
        "Votre demande de retrait a bien ete enregistree. Elle apparait maintenant dans l'historique."
    };
  }

  if (searchParams.withdrawal === "error") {
    switch (searchParams.error) {
      case "already_pending":
        return {
          tone: "error" as const,
          title: "Retrait deja en attente",
          message:
            "Une demande de retrait est deja ouverte. Attendez son traitement avant d'en lancer une autre."
        };
      case "no_funds":
        return {
          tone: "error" as const,
          title: "Aucun fonds disponible",
          message:
            "Les fonds ne sont pas encore liberables. Verifiez les livraisons et les paiements restants."
        };
      case "missing_payout_method":
        return {
          tone: "error" as const,
          title: "Ajoutez un moyen de retrait",
          message:
            "Enregistrez Orange Money, Moov Money ou un compte bancaire dans Parametres avant de demander un retrait."
        };
      case "schema_missing":
        return {
          tone: "error" as const,
          title: "Migration requise",
          message:
            "La base Zeta n'a pas encore les tables de retraits. Lancez la migration 0002 pour activer cette fonction."
        };
      default:
        return {
          tone: "error" as const,
          title: "Retrait impossible",
          message: "La demande n'a pas abouti. Reessayons une fois les donnees synchronisees."
        };
    }
  }

  return null;
}

export default async function SellerPaymentsPage({
  searchParams
}: SellerPaymentsPageProps) {
  const [paymentsData, params] = await Promise.all([
    getSellerPaymentsData(),
    searchParams
  ]);

  return (
    <SellerPaymentsView
      amountToReceive={paymentsData.amountToReceive}
      canRequestWithdrawal={paymentsData.canRequestWithdrawal}
      feedback={getFeedback(params)}
      installments={paymentsData.installments}
      payments={paymentsData.payments}
      payoutMethodLabel={paymentsData.payoutMethodLabel}
      pendingWithdrawalRequest={paymentsData.pendingWithdrawalRequest}
      totalCollected={paymentsData.totalCollected}
      withdrawalAvailable={paymentsData.withdrawalAvailable}
      withdrawalAvailableAmount={paymentsData.withdrawalAvailableAmount}
      withdrawals={paymentsData.withdrawals}
    />
  );
}
