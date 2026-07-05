import type { SellerSaleStatus } from "@/lib/types";

type SaleStatusBadgeProps = {
  status: SellerSaleStatus;
};

const labelMap: Record<SellerSaleStatus, string> = {
  in_progress: "En cours",
  paid: "Payee",
  delivery_scheduled: "Livraison prevue",
  delivered: "Livree",
  cancelled: "Annulee"
};

const toneMap: Record<SellerSaleStatus, string> = {
  in_progress: "bg-[#FFF4E5] text-[#9A6700]",
  paid: "bg-[#EAF4FF] text-[#175CD3]",
  delivery_scheduled: "bg-[#F4F0FF] text-[#6941C6]",
  delivered: "bg-[#EAF7EF] text-[#0B5D35]",
  cancelled: "bg-[#FEECEE] text-[#B42318]"
};

export function SaleStatusBadge({ status }: SaleStatusBadgeProps) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${toneMap[status]}`}
    >
      {labelMap[status]}
    </span>
  );
}
