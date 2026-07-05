import type { AnimalInventoryStatus } from "@/components/vendor-animals/types";

type AnimalStatusBadgeProps = {
  status: AnimalInventoryStatus;
};

const statusLabelMap: Record<AnimalInventoryStatus, string> = {
  available: "Disponible",
  reserved: "Reserve",
  paused: "En pause",
  sold: "Vendu"
};

const statusToneMap: Record<AnimalInventoryStatus, string> = {
  available: "bg-[#EAF7EF] text-[#0B5D35]",
  reserved: "bg-[#FFF4E5] text-[#9A6700]",
  paused: "bg-[#EEF2FF] text-[#3538CD]",
  sold: "bg-[#F2F4F7] text-[#475467]"
};

export function AnimalStatusBadge({ status }: AnimalStatusBadgeProps) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusToneMap[status]}`}
    >
      {statusLabelMap[status]}
    </span>
  );
}
