"use client";

import type {
  AnimalInventoryCategory,
  AnimalInventoryStatus
} from "@/components/vendor-animals/types";

type StatusFilter = "all" | AnimalInventoryStatus;
type CategoryFilter = "all" | AnimalInventoryCategory;

type AnimalFiltersProps = {
  searchValue: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
  categoryFilter: CategoryFilter;
  onCategoryFilterChange: (value: CategoryFilter) => void;
};

const statusOptions: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "Tous" },
  { value: "available", label: "Disponible" },
  { value: "reserved", label: "Reserve" },
  { value: "paused", label: "En pause" },
  { value: "sold", label: "Vendu" }
];

const categoryOptions: Array<{ value: CategoryFilter; label: string }> = [
  { value: "all", label: "Tous" },
  { value: "Bovins", label: "Bovins" },
  { value: "Ovins", label: "Ovins" },
  { value: "Caprins", label: "Caprins" },
  { value: "Volailles", label: "Volailles" }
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

export function AnimalFilters({
  searchValue,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  categoryFilter,
  onCategoryFilterChange
}: AnimalFiltersProps) {
  return (
    <section className="rounded-[24px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)] sm:p-5">
      <div className="grid gap-4">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_1fr_1fr] lg:items-start">
          <input
            className="w-full rounded-[18px] border border-[#D0D5DD] bg-[#F9FAFB] px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:bg-white focus:ring-4 focus:ring-[#0B5D35]/10"
            id="animal-search"
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Rechercher un animal..."
            type="search"
            value={searchValue}
          />

          <div>
            <p className="mb-2 text-sm font-semibold text-[#344054]">Statut</p>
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
            <p className="mb-2 text-sm font-semibold text-[#344054]">Categorie</p>
            <div className="flex flex-wrap gap-3">
              {categoryOptions.map((option) => (
                <FilterChip
                  isActive={categoryFilter === option.value}
                  key={option.value}
                  label={option.label}
                  onClick={() => onCategoryFilterChange(option.value)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
