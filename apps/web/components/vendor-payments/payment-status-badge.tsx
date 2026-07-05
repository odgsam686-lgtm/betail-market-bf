import type { SellerPaymentStatus } from "@/lib/types";

type PaymentStatusBadgeProps = {
  status: SellerPaymentStatus;
};

const labelMap: Record<SellerPaymentStatus, string> = {
  received: "Recu",
  pending: "En attente",
  partial: "Paiement partiel",
  withdrawal_requested: "Retrait demande",
  refunded: "Rembourse"
};

const toneMap: Record<SellerPaymentStatus, string> = {
  received: "bg-[#EAF7EF] text-[#0B5D35]",
  pending: "bg-[#FFF4E5] text-[#9A6700]",
  partial: "bg-[#EAF4FF] text-[#175CD3]",
  withdrawal_requested: "bg-[#F4F0FF] text-[#6941C6]",
  refunded: "bg-[#FEECEE] text-[#B42318]"
};

export function PaymentStatusBadge({ status }: PaymentStatusBadgeProps) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${toneMap[status]}`}
    >
      {labelMap[status]}
    </span>
  );
}
