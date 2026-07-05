"use client";

import type { SellerSaleStatus } from "@/lib/types";

type StatusFilter = "all" | SellerSaleStatus;
type PeriodFilter = "today" | "7days" | "30days" | "all";

type SalesFiltersProps = {
  searchValue: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
  periodFilter: PeriodFilter;
  onPeriodFilterChange: (value: PeriodFilter) => void;
};

const statusOptions: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "Toutes" },
  { value: "in_progress", label: "En cours" },
  { value: "paid", label: "Payee" },
  { value: "delivery_scheduled", label: "Livraison prevue" },
  { value: "delivered", label: "Livree" },
  { value: "cancelled", label: "Annulee" }
];

const periodOptions: Array<{ value: PeriodFilter; label: string }> = [
  { value: "today", label: "Aujourd'hui" },
  { value: "7days", label: "7 jours" },
  { value: "30days", label: "30 jours" },
  { value: "all", label: "Tout" }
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

export function SalesFilters({
  searchValue,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  periodFilter,
  onPeriodFilterChange
}: SalesFiltersProps) {
  return (
    <section className="rounded-[24px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)] sm:p-6">
      <div className="grid gap-5">
        <div>
          <label className="mb-2 block text-sm font-semibold text-[#344054]" htmlFor="sale-search">
            Rechercher
          </label>
          <input
            className="w-full rounded-[18px] border border-[#D0D5DD] bg-[#F9FAFB] px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:bg-white focus:ring-4 focus:ring-[#0B5D35]/10"
            id="sale-search"
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Rechercher une vente..."
            type="search"
            value={searchValue}
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="mb-3 text-sm font-semibold text-[#344054]">Statut</p>
            <div className="flex flex-wrap gap-3">
              {statusOptions.map((option) => (
                <FilterChip
                  isActive={statusFilter === option.value}
                  key={option.value}
                  label={option.label}
                  onClick={() => onStatusFilterChange(option.value)}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="mb-3 text-sm font-semibold text-[#344054]">Periode</p>
            <div className="flex flex-wrap gap-3">
              {periodOptions.map((option) => (
                <FilterChip
                  isActive={periodFilter === option.value}
                  key={option.value}
                  label={option.label}
                  onClick={() => onPeriodFilterChange(option.value)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
