import { getEscrowLabel, getOrderStatusLabel } from "@/lib/orders/labels";
import type { EscrowStatus, OrderStatus } from "@/lib/types";

type BuyerOrderStatusBadgeProps = {
  kind: "order" | "escrow";
  status: OrderStatus | EscrowStatus;
};

function getTone(kind: "order" | "escrow", status: OrderStatus | EscrowStatus) {
  if (kind === "escrow") {
    switch (status) {
      case "awaiting_deposit":
        return "border-[#FEC84B] bg-[#FFF7E8] text-[#B54708]";
      case "funds_blocked":
        return "border-[#CFE3D5] bg-[#F4FBF6] text-[#0B5D35]";
      case "awaiting_release":
        return "border-[#D9D6FE] bg-[#F4F3FF] text-[#5925DC]";
      case "released":
        return "border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]";
      case "disputed":
      case "refunded":
        return "border-[#F7D7D9] bg-[#FFF5F4] text-[#B42318]";
      default:
        return "border-[#D0D5DD] bg-[#F8FAFC] text-[#344054]";
    }
  }

  switch (status) {
    case "reservation_pending":
      return "border-[#FEC84B] bg-[#FFF7E8] text-[#B54708]";
    case "deposit_paid":
    case "partially_paid":
      return "border-[#D9D6FE] bg-[#F4F3FF] text-[#5925DC]";
    case "fully_paid":
      return "border-[#B2DDFF] bg-[#EFF8FF] text-[#175CD3]";
    case "completed":
      return "border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]";
    case "cancelled":
      return "border-[#F7D7D9] bg-[#FFF5F4] text-[#B42318]";
    default:
      return "border-[#D0D5DD] bg-[#F8FAFC] text-[#344054]";
  }
}

export function BuyerOrderStatusBadge({
  kind,
  status
}: BuyerOrderStatusBadgeProps) {
  const label = kind === "order" ? getOrderStatusLabel(status) : getEscrowLabel(status);

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getTone(
        kind,
        status
      )}`}
    >
      {label}
    </span>
  );
}
