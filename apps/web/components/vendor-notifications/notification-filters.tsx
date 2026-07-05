"use client";

type NotificationFilterValue =
  | "all"
  | "unread"
  | "order"
  | "payment"
  | "delivery"
  | "system";

type NotificationFiltersProps = {
  activeFilter: NotificationFilterValue;
  onFilterChange: (value: NotificationFilterValue) => void;
};

const filterOptions: Array<{ value: NotificationFilterValue; label: string }> = [
  { value: "all", label: "Toutes" },
  { value: "unread", label: "Non lues" },
  { value: "order", label: "Commandes" },
  { value: "payment", label: "Paiements" },
  { value: "delivery", label: "Livraisons" },
  { value: "system", label: "Systeme" }
];

function FilterChip({
  isActive,
  label,
  onClick
}: {
  isActive: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
        isActive
          ? "bg-[#0B5D35] text-white shadow-[0_10px_24px_rgba(11,93,53,0.16)]"
          : "bg-white text-[#667085] hover:bg-[#F2F4F7] hover:text-[#101820]"
      }`}
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
  );
}

export function NotificationFilters({
  activeFilter,
  onFilterChange
}: NotificationFiltersProps) {
  return (
    <section className="rounded-[22px] border border-[#E4E7EC] bg-white p-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)] sm:p-5">
      <div className="flex flex-wrap gap-2">
        {filterOptions.map((option) => (
          <FilterChip
            isActive={activeFilter === option.value}
            key={option.value}
            label={option.label}
            onClick={() => onFilterChange(option.value)}
          />
        ))}
      </div>
    </section>
  );
}
