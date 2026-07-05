import { SellerSettingsView } from "@/components/vendor-settings/seller-settings-view";
import { getSellerSettingsData } from "@/lib/sellers/store";

type SellerSettingsPageProps = {
  searchParams: Promise<{
    status?: string;
    section?: string;
    error?: string;
  }>;
};

function getActiveSection(searchParams: {
  section?: string;
}): "profile" | "farm" | "payment-methods" | "security" | "notifications" | "danger-zone" | null {
  switch (searchParams.section) {
    case "profile":
    case "farm":
    case "payment-methods":
    case "security":
    case "notifications":
    case "danger-zone":
      return searchParams.section;
    case "phone-verification":
      return "security";
    case "account-deletion":
      return "danger-zone";
    default:
      return null;
  }
}

function getFeedback(searchParams: {
  status?: string;
  section?: string;
  error?: string;
}) {
  if (searchParams.status === "saved") {
    switch (searchParams.section) {
      case "profile":
        return {
          tone: "success" as const,
          title: "Profil mis a jour",
          message: "Vos informations vendeur ont bien ete enregistrees."
        };
      case "farm":
        return {
          tone: "success" as const,
          title: "Ferme mise a jour",
          message: "Les informations de votre ferme sont maintenant a jour."
        };
      case "payment-methods":
        return {
          tone: "success" as const,
          title: "Moyens de paiement enregistres",
          message: "Vos canaux de retrait sont maintenant disponibles pour les paiements."
        };
      case "notifications":
        return {
          tone: "success" as const,
          title: "Preferences enregistrees",
          message: "Vos reglages de notifications ont bien ete appliques."
        };
      case "phone-verification":
        return {
          tone: "success" as const,
          title: "Numero confirme",
          message: "Votre numero vendeur est maintenant marque comme verifie."
        };
      case "account-deletion":
        return {
          tone: "success" as const,
          title: "Demande recue",
          message:
            "Votre demande de suppression de compte a ete enregistree pour traitement."
        };
      default:
        return null;
    }
  }

  if (searchParams.status === "error") {
    switch (searchParams.error) {
      case "schema_missing":
        return {
          tone: "error" as const,
          title: "Migration requise",
          message:
            "La base Zeta n'a pas encore toutes les tables utiles. Lancez les migrations 0002 et 0003 pour activer cette fonction."
        };
      case "already_pending":
        return {
          tone: "error" as const,
          title: "Demande deja en cours",
          message:
            "Une demande de suppression est deja ouverte. Attendez son traitement avant d'en envoyer une autre."
        };
      case "invalid_input":
        return {
          tone: "error" as const,
          title: "Informations incompletes",
          message: "Verifiez les champs obligatoires puis reessayez."
        };
      default:
        return {
          tone: "error" as const,
          title: "Enregistrement impossible",
          message: "Une erreur a bloque la mise a jour. Reessayons tranquillement."
        };
    }
  }

  return null;
}

export default async function SellerSettingsPage({
  searchParams
}: SellerSettingsPageProps) {
  const [settingsData, params] = await Promise.all([
    getSellerSettingsData(),
    searchParams
  ]);

  return (
    <SellerSettingsView
      activeSection={getActiveSection(params)}
      avatarUrl={settingsData.avatarUrl}
      city={settingsData.city}
      farmDescription={settingsData.description}
      farmLocation={settingsData.farmLocation}
      livestockTypes={settingsData.livestockTypes}
      notificationSettings={settingsData.notificationSettings}
      pendingDeletionRequest={settingsData.pendingDeletionRequest}
      paymentMethods={settingsData.paymentMethods}
      phone={settingsData.phone}
      phoneVerified={settingsData.phoneVerified}
      preferences={settingsData.preferences}
      sellerName={settingsData.sellerName}
      verificationLabel={settingsData.verificationLabel}
      feedback={getFeedback(params)}
    />
  );
}
