import type {
  BuyerType,
  EscrowStatus,
  OrderStatus,
  PaymentMilestone
} from "@/lib/types";

export function getEscrowLabel(status: EscrowStatus | string) {
  switch (status) {
    case "awaiting_deposit":
      return "En attente d'acompte";
    case "funds_blocked":
      return "Fonds bloques";
    case "awaiting_release":
      return "En attente de remise";
    case "released":
      return "Fonds liberes";
    case "disputed":
      return "Litige en cours";
    case "refunded":
      return "Rembourse";
    default:
      return status;
  }
}

export function getOrderStatusLabel(status: OrderStatus | string) {
  switch (status) {
    case "reservation_pending":
      return "En attente paiement";
    case "deposit_paid":
      return "Reservee";
    case "partially_paid":
      return "Paiement en cours";
    case "fully_paid":
      return "Payee";
    case "completed":
      return "Livree";
    case "cancelled":
      return "Annulee";
    default:
      return status;
  }
}

export function getMilestoneStatusLabel(status: PaymentMilestone["status"] | string) {
  switch (status) {
    case "paid":
      return "Paye";
    case "pending":
      return "A payer";
    case "locked":
      return "Verrouille";
    default:
      return status;
  }
}

export function getBuyerTypeLabel(type: BuyerType | string) {
  switch (type) {
    case "ceremonie":
      return "Achat standard";
    case "professionnel":
      return "Achat professionnel";
    default:
      return type;
  }
}
