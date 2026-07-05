"use client";

import { useMemo, useState } from "react";

import { requestSellerWithdrawalAction } from "@/app/vendeur/paiements/actions";
import { PaymentScheduleCalendar } from "@/components/shared/payment-schedule-calendar";
import { InstallmentPaymentCard } from "@/components/vendor-payments/installment-payment-card";
import { PaymentCardMobile } from "@/components/vendor-payments/payment-card-mobile";
import { PaymentFilters } from "@/components/vendor-payments/payment-filters";
import { PaymentStatsCard } from "@/components/vendor-payments/payment-stats-card";
import { PaymentsTable } from "@/components/vendor-payments/payments-table";
import { WithdrawalHistory } from "@/components/vendor-payments/withdrawal-history";
import { SellerFeedbackBanner } from "@/components/vendor-shared/seller-feedback-banner";
import { SellerPageHero } from "@/components/vendor-shared/seller-page-hero";
import { compareDueTimeline, getPaymentScheduleMeta } from "@/lib/orders/schedule";
import type {
  PaymentScheduleEntry,
  SellerInstallmentPayment,
  SellerPaymentItem,
  SellerPaymentStatus,
  SellerWithdrawalItem
} from "@/lib/types";

type PeriodFilter = "today" | "7days" | "30days" | "all";
type StatusFilter = "all" | SellerPaymentStatus;

type SellerPaymentsViewProps = {
  totalCollected: string;
  amountToReceive: string;
  withdrawalAvailable: string;
  withdrawalAvailableAmount: number;
  canRequestWithdrawal: boolean;
  pendingWithdrawalRequest: boolean;
  payoutMethodLabel: string | null;
  payments: SellerPaymentItem[];
  installments: SellerInstallmentPayment[];
  withdrawals: SellerWithdrawalItem[];
  feedback?: {
    tone: "success" | "error";
    title: string;
    message: string;
  } | null;
};

export function SellerPaymentsView({
  totalCollected,
  amountToReceive,
  withdrawalAvailable,
  withdrawalAvailableAmount,
  canRequestWithdrawal,
  pendingWithdrawalRequest,
  payoutMethodLabel,
  payments,
  installments,
  withdrawals,
  feedback
}: SellerPaymentsViewProps) {
  const [searchValue, setSearchValue] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("all");

  const filteredPayments = useMemo(() => {
    const normalizedSearch = searchValue.trim().toLowerCase();
    const now = new Date();

    return payments.filter((payment) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        payment.transactionRef.toLowerCase().includes(normalizedSearch) ||
        payment.animal.toLowerCase().includes(normalizedSearch) ||
        payment.client.toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "all" || payment.status === statusFilter;

      const createdAt = new Date(payment.createdAt);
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
  }, [payments, periodFilter, searchValue, statusFilter]);

  const sortedInstallments = useMemo(() => {
    return [...installments].sort((left, right) =>
      compareDueTimeline(
        {
          dueAt: left.nextDueAt,
          fallbackLabel: left.nextDueDate,
          title: left.animal
        },
        {
          dueAt: right.nextDueAt,
          fallbackLabel: right.nextDueDate,
          title: right.animal
        }
      )
    );
  }, [installments]);

  const paymentCalendar = useMemo(() => {
    return sortedInstallments
      .map((item) => {
        const scheduleMeta = getPaymentScheduleMeta({
          dueAt: item.nextDueAt,
          fallbackLabel: item.nextDueDate
        });

        return {
          id: `seller-payment-calendar-${item.id}`,
          title: item.animal,
          subtitle: item.client,
          amount: item.nextMilestoneAmount,
          milestoneLabel: item.nextMilestoneLabel,
          dueLabel: scheduleMeta.dueLabel,
          urgencyLabel: scheduleMeta.urgencyLabel,
          urgency: scheduleMeta.urgency,
          dueAt: item.nextDueAt,
          href: "/vendeur/paiements"
        } satisfies PaymentScheduleEntry;
      })
      .sort((left, right) =>
        compareDueTimeline(
          { dueAt: left.dueAt, fallbackLabel: left.dueLabel, title: left.title },
          { dueAt: right.dueAt, fallbackLabel: right.dueLabel, title: right.title }
        )
      )
      .slice(0, 6);
  }, [sortedInstallments]);

  const stats = [
    { label: "Total encaisse", value: totalCollected, accentClass: "bg-[#0B5D35]" },
    { label: "A recevoir", value: amountToReceive, accentClass: "bg-[#F79009]" },
    { label: "Retrait disponible", value: withdrawalAvailable, accentClass: "bg-[#6941C6]" }
  ] as const;

  const withdrawalButtonLabel = pendingWithdrawalRequest
    ? "Retrait en attente"
    : "Demander un retrait";

  return (
    <main className="mx-auto flex w-[min(1240px,calc(100%-32px))] flex-col gap-8 pb-14 pt-6 lg:gap-10">
      <SellerPageHero
        action={
          <form action={requestSellerWithdrawalAction} className="w-full sm:w-auto">
            <input
              name="withdrawal_amount_fcfa"
              type="hidden"
              value={String(withdrawalAvailableAmount)}
            />
            <button
              className="inline-flex w-full items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(11,93,53,0.18)] transition hover:bg-[#084A2B] disabled:cursor-not-allowed disabled:bg-[#D0D5DD] disabled:text-[#475467] disabled:shadow-none sm:w-auto"
              disabled={!canRequestWithdrawal || pendingWithdrawalRequest}
              type="submit"
            >
              {withdrawalButtonLabel}
            </button>
          </form>
        }
        description="Voyez vite ce que vous avez recu, ce qui reste et vos retraits."
        title="Paiements"
      >
        {feedback ? (
          <SellerFeedbackBanner
            message={feedback.message}
            title={feedback.title}
            tone={feedback.tone}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-3 rounded-[18px] border border-[#E4E7EC] bg-white px-4 py-3 text-sm text-[#667085] shadow-[0_12px_30px_rgba(16,24,32,0.04)]">
            <span className="font-semibold text-[#0B5D35]">Retrait principal</span>
            <span className="min-w-0 flex-1">
              {payoutMethodLabel ??
                "Ajoutez un moyen de retrait dans Parametres pour recevoir vos fonds."}
            </span>
            <span className="inline-flex rounded-full bg-[#F7F9F8] px-3 py-1 text-xs font-semibold text-[#475467]">
              {pendingWithdrawalRequest ? "Demande en attente" : "Pret"}
            </span>
          </div>
        )}
      </SellerPageHero>

      <section className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <PaymentStatsCard
            accentClass={stat.accentClass}
            key={stat.label}
            label={stat.label}
            value={stat.value}
          />
        ))}
      </section>

      <PaymentFilters
        onPeriodFilterChange={setPeriodFilter}
        onSearchChange={setSearchValue}
        onStatusFilterChange={setStatusFilter}
        periodFilter={periodFilter}
        searchValue={searchValue}
        statusFilter={statusFilter}
      />

      <PaymentScheduleCalendar
        emptyMessage="Les prochaines echeances clients apparaitront ici des qu'un paiement fractionne reste ouvert."
        items={paymentCalendar}
        title="Calendrier des echeances"
      />

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-[-0.04em] text-[#101820]">
            Liste des paiements
          </h2>
          <p className="mt-1.5 text-sm text-[#667085]">
            {filteredPayments.length} transaction{filteredPayments.length > 1 ? "s" : ""} visible
            {filteredPayments.length > 1 ? "s" : ""} pour le suivi des encaissements.
          </p>
        </div>

        {filteredPayments.length > 0 ? (
          <>
            <div className="grid gap-5 lg:hidden">
              {filteredPayments.map((payment) => (
                <PaymentCardMobile key={payment.id} payment={payment} />
              ))}
            </div>
            <PaymentsTable payments={filteredPayments} />
          </>
        ) : (
          <div className="rounded-[22px] border border-dashed border-[#D0D5DD] bg-white px-6 py-8 text-center shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
            <h3 className="text-lg font-semibold text-[#101820]">
              Aucun paiement ne correspond a vos filtres
            </h3>
            <p className="mt-2 text-sm text-[#667085]">
              Essayez une autre recherche ou une autre periode.
            </p>
          </div>
        )}
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <div className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-[-0.04em] text-[#101820]">
            Paiements par tranche
          </h2>
        </div>
          {sortedInstallments.length > 0 ? (
            <div className="grid gap-4 2xl:grid-cols-2">
              {sortedInstallments.map((item) => (
                <InstallmentPaymentCard item={item} key={item.id} />
              ))}
            </div>
          ) : (
            <div className="rounded-[18px] border border-dashed border-[#D0D5DD] bg-white px-4 py-6 text-sm text-[#667085] shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
              Aucun paiement par tranche en attente pour l'instant.
            </div>
          )}
        </div>

        <div className="space-y-4">
          <WithdrawalHistory items={withdrawals} />

          <section className="rounded-[18px] border border-[#E4E7EC] bg-white px-4 py-3.5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
            <p className="text-sm text-[#667085]">
              Les fonds deviennent retirables apres validation de la livraison par le client.
            </p>
          </section>
        </div>
      </section>
    </main>
  );
}
