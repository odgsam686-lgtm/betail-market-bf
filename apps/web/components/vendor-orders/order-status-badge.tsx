import type { SellerOrderStatus } from "@/lib/types";

type OrderStatusBadgeProps = {
  status: SellerOrderStatus;
};

const labelMap: Record<SellerOrderStatus, string> = {
  new: "Nouvelle",
  confirmed: "Confirmee",
  to_prepare: "A preparer",
  delivery_scheduled: "Livraison prevue",
  delivered: "Livree",
  cancelled: "Annulee"
};

const toneMap: Record<SellerOrderStatus, string> = {
  new: "bg-[#EAF4FF] text-[#175CD3]",
  confirmed: "bg-[#EAF7EF] text-[#0B5D35]",
  to_prepare: "bg-[#FFF4E5] text-[#9A6700]",
  delivery_scheduled: "bg-[#F4F0FF] text-[#6941C6]",
  delivered: "bg-[#DFF3E7] text-[#05603A]",
  cancelled: "bg-[#FEECEE] text-[#B42318]"
};

export function OrderStatusBadge({ status }: OrderStatusBadgeProps) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${toneMap[status]}`}
    >
      {labelMap[status]}
    </span>
  );
}
