"use client";

import { useMemo, useState } from "react";

import { OrderCardMobile } from "@/components/vendor-orders/order-card-mobile";
import { OrderFilters } from "@/components/vendor-orders/order-filters";
import { OrderStatsCard } from "@/components/vendor-orders/order-stats-card";
import { OrdersTable } from "@/components/vendor-orders/orders-table";
import { TodayPriorities } from "@/components/vendor-orders/today-priorities";
import { SellerFeedbackBanner } from "@/components/vendor-shared/seller-feedback-banner";
import { SellerPageHero } from "@/components/vendor-shared/seller-page-hero";
import type { SellerOrderItem, SellerOrderStatus } from "@/lib/types";

type StatusFilter = "all" | SellerOrderStatus;

type SellerOrdersViewProps = {
  newCount: number;
  toPrepareCount: number;
  scheduledDeliveryCount: number;
  completedCount: number;
  orders: SellerOrderItem[];
  priorities: string[];
  feedback?: {
    tone: "success" | "error";
    title: string;
    message: string;
  } | null;
};

export function SellerOrdersView({
  newCount,
  toPrepareCount,
  scheduledDeliveryCount,
  completedCount,
  orders,
  priorities,
  feedback
}: SellerOrdersViewProps) {
  const [searchValue, setSearchValue] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const filteredOrders = useMemo(() => {
    const normalizedSearch = searchValue.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        order.orderRef.toLowerCase().includes(normalizedSearch) ||
        order.animal.toLowerCase().includes(normalizedSearch) ||
        order.client.toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, searchValue, statusFilter]);

  const stats = [
    { label: "Nouvelles commandes", value: String(newCount), accentClass: "bg-[#175CD3]" },
    { label: "A preparer", value: String(toPrepareCount), accentClass: "bg-[#F79009]" },
    { label: "Livraisons prevues", value: String(scheduledDeliveryCount), accentClass: "bg-[#6941C6]" },
    { label: "Commandes terminees", value: String(completedCount), accentClass: "bg-[#0B5D35]" }
  ] as const;

  return (
    <main className="mx-auto flex w-[min(1240px,calc(100%-32px))] flex-col gap-10 pb-16 pt-6 lg:gap-12">
      <SellerPageHero
        description="Suivez vite les commandes recues a preparer et a livrer."
        title="Commandes recues"
      >
        {feedback ? (
          <SellerFeedbackBanner
            message={feedback.message}
            title={feedback.title}
            tone={feedback.tone}
          />
        ) : null}
      </SellerPageHero>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <OrderStatsCard
            accentClass={stat.accentClass}
            key={stat.label}
            label={stat.label}
            value={stat.value}
          />
        ))}
      </section>

      <OrderFilters
        onSearchChange={setSearchValue}
        onStatusFilterChange={setStatusFilter}
        searchValue={searchValue}
        statusFilter={statusFilter}
      />

      <section className="space-y-5">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
          <section className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
            <p className="text-sm text-[#667085]">
              Une commande est terminee seulement apres livraison validee.
            </p>
          </section>

          <TodayPriorities priorities={priorities} />
        </div>

        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.04em] text-[#101820]">
              Liste des commandes recues
            </h2>
            <p className="mt-2 text-sm text-[#667085]">
              {filteredOrders.length} commande{filteredOrders.length > 1 ? "s" : ""} visible
              {filteredOrders.length > 1 ? "s" : ""} pour le suivi operationnel.
            </p>
          </div>

          {filteredOrders.length > 0 ? (
            <>
              <div className="grid gap-5 lg:hidden">
                {filteredOrders.map((order) => (
                  <OrderCardMobile key={order.id} order={order} />
                ))}
              </div>
              <OrdersTable orders={filteredOrders} />
            </>
          ) : (
            <div className="rounded-[24px] border border-dashed border-[#D0D5DD] bg-white px-6 py-12 text-center shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
              <h3 className="text-xl font-semibold text-[#101820]">
                Aucune commande ne correspond a vos filtres
              </h3>
              <p className="mt-3 text-sm text-[#667085]">
                Essayez une autre recherche ou un autre statut.
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
