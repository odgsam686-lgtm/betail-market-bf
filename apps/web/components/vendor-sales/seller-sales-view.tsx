"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { RecentSalesActivity } from "@/components/vendor-sales/recent-sales-activity";
import { SalesCardMobile } from "@/components/vendor-sales/sales-card-mobile";
import { SalesFilters } from "@/components/vendor-sales/sales-filters";
import { SalesStatsCard } from "@/components/vendor-sales/sales-stats-card";
import { SalesTable } from "@/components/vendor-sales/sales-table";
import { SellerPageHero } from "@/components/vendor-shared/seller-page-hero";
import type { SellerSaleItem, SellerSaleStatus } from "@/lib/types";

type PeriodFilter = "today" | "7days" | "30days" | "all";
type StatusFilter = "all" | SellerSaleStatus;

type SellerSalesViewProps = {
  inProgressCount: number;
  paidCount: number;
  totalCollected: string;
  sales: SellerSaleItem[];
  recentActivity: string[];
};

export function SellerSalesView({
  inProgressCount,
  paidCount,
  totalCollected,
  sales,
  recentActivity
}: SellerSalesViewProps) {
  const [searchValue, setSearchValue] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("all");

  const filteredSales = useMemo(() => {
    const normalizedSearch = searchValue.trim().toLowerCase();
    const now = new Date();

    return sales.filter((sale) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        sale.animal.toLowerCase().includes(normalizedSearch) ||
        sale.client.toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "all" || sale.status === statusFilter;

      const createdAt = new Date(sale.createdAt);
      const createdAtMs = createdAt.getTime();
      const isValidDate = !Number.isNaN(createdAtMs);

      const matchesPeriod =
        periodFilter === "all" ||
        !isValidDate ||
        (periodFilter === "today" &&
          createdAt.toDateString() === now.toDateString()) ||
        (periodFilter === "7days" &&
          now.getTime() - createdAtMs <= 7 * 24 * 60 * 60 * 1000) ||
        (periodFilter === "30days" &&
          now.getTime() - createdAtMs <= 30 * 24 * 60 * 60 * 1000);

      return matchesSearch && matchesStatus && matchesPeriod;
    });
  }, [periodFilter, sales, searchValue, statusFilter]);

  const stats = [
    { label: "Ventes en cours", value: String(inProgressCount), accentClass: "bg-[#F79009]" },
    { label: "Ventes payees", value: String(paidCount), accentClass: "bg-[#175CD3]" },
    { label: "Total encaisse", value: totalCollected, accentClass: "bg-[#0B5D35]" }
  ] as const;

  return (
    <main className="mx-auto flex w-[min(1240px,calc(100%-32px))] flex-col gap-10 pb-16 pt-6 lg:gap-12">
      <SellerPageHero
        action={
          <Link
            className="inline-flex w-full items-center justify-center rounded-full border border-[#D0D5DD] bg-white px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] sm:w-auto"
            href="/vendeur/ventes/export"
          >
            Exporter
          </Link>
        }
        description="Voyez vite qui a achete, combien et quoi relancer."
        title="Mes ventes"
      />

      <section className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <SalesStatsCard
            accentClass={stat.accentClass}
            key={stat.label}
            label={stat.label}
            value={stat.value}
          />
        ))}
      </section>

      <SalesFilters
        onPeriodFilterChange={setPeriodFilter}
        onSearchChange={setSearchValue}
        onStatusFilterChange={setStatusFilter}
        periodFilter={periodFilter}
        searchValue={searchValue}
        statusFilter={statusFilter}
      />

      <section className="space-y-5">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.04em] text-[#101820]">
            Liste des ventes
          </h2>
          <p className="mt-2 text-sm text-[#667085]">
            {filteredSales.length} vente{filteredSales.length > 1 ? "s" : ""} visible
            {filteredSales.length > 1 ? "s" : ""} pour suivi commercial.
          </p>
        </div>

        {filteredSales.length > 0 ? (
          <>
            <div className="grid gap-5 lg:hidden">
              {filteredSales.map((sale) => (
                <SalesCardMobile key={sale.id} sale={sale} />
              ))}
            </div>
            <SalesTable sales={filteredSales} />
          </>
        ) : (
          <div className="rounded-[24px] border border-dashed border-[#D0D5DD] bg-white px-6 py-12 text-center shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
            <h3 className="text-xl font-semibold text-[#101820]">
              Aucune vente ne correspond a vos filtres
            </h3>
            <p className="mt-3 text-sm text-[#667085]">
              Essayez un autre statut ou une recherche plus large.
            </p>
          </div>
        )}
      </section>

      <section className="rounded-[22px] border border-[#E4E7EC] bg-white px-5 py-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
        <p className="text-sm text-[#667085]">
          Paiements detailles dans{" "}
          <Link
            className="font-semibold text-[#0B5D35] underline-offset-2 hover:underline"
            href="/vendeur/paiements"
          >
            Paiements
          </Link>
          . Livraisons et execution dans{" "}
          <Link
            className="font-semibold text-[#0B5D35] underline-offset-2 hover:underline"
            href="/vendeur/commandes"
          >
            Commandes recues
          </Link>
          .
        </p>
      </section>

      <RecentSalesActivity activities={recentActivity} />
    </main>
  );
}
