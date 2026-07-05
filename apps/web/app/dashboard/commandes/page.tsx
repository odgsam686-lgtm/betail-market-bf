import Link from "next/link";

import { BuyerMetricCard } from "@/components/buyer-shared/buyer-metric-card";
import { BuyerOrderCard } from "@/components/buyer-shared/buyer-order-card";
import { PaymentScheduleCalendar } from "@/components/shared/payment-schedule-calendar";
import { SellerFeedbackBanner } from "@/components/vendor-shared/seller-feedback-banner";
import { BuyerPageHero } from "@/components/buyer-shared/buyer-page-hero";
import { formatCurrency } from "@/lib/format";
import { compareDueTimeline, getPaymentScheduleMeta } from "@/lib/orders/schedule";
import { getBuyerOrders, getPendingMilestone } from "@/lib/orders/store";
import type { PaymentScheduleEntry } from "@/lib/types";

function isCompletedOrder(orderStatus: string) {
  return orderStatus === "completed";
}

function isCancelledOrder(orderStatus: string) {
  return orderStatus === "cancelled";
}

type BuyerOrdersPageProps = {
  searchParams: Promise<{
    cancelled?: string;
    cancel_error?: string;
  }>;
};

function getCancelFeedback(input: { cancelled?: string; cancel_error?: string }) {
  if (input.cancelled === "1") {
    return {
      title: "Commande annulee",
      message: "La reservation a ete stoppee et l'annonce peut revenir automatiquement dans le catalogue.",
      tone: "success" as const
    };
  }

  if (input.cancel_error) {
    return {
      title: "Annulation impossible",
      message: "Nous n'avons pas pu annuler cette commande pour le moment.",
      tone: "error" as const
    };
  }

  return null;
}

export default async function BuyerOrdersPage({
  searchParams
}: BuyerOrdersPageProps) {
  const params = await searchParams;
  const buyerOrders = await getBuyerOrders();
  const feedback = getCancelFeedback(params);
  const sortedBuyerOrders = [...buyerOrders].sort((left, right) => {
    const leftPending = getPendingMilestone(left);
    const rightPending = getPendingMilestone(right);

    if (leftPending && rightPending) {
      const dueDiff = compareDueTimeline(
        {
          dueAt: leftPending.dueAt,
          fallbackLabel: leftPending.dueDate,
          title: left.productTitle
        },
        {
          dueAt: rightPending.dueAt,
          fallbackLabel: rightPending.dueDate,
          title: right.productTitle
        }
      );

      if (dueDiff !== 0) {
        return dueDiff;
      }
    }

    if (leftPending) {
      return -1;
    }

    if (rightPending) {
      return 1;
    }

    const leftStatusRank = isCancelledOrder(left.orderStatus)
      ? 3
      : isCompletedOrder(left.orderStatus)
        ? 2
        : 1;
    const rightStatusRank = isCancelledOrder(right.orderStatus)
      ? 3
      : isCompletedOrder(right.orderStatus)
        ? 2
        : 1;

    if (leftStatusRank !== rightStatusRank) {
      return leftStatusRank - rightStatusRank;
    }

    return right.createdAt.localeCompare(left.createdAt);
  });
  const activeOrders = buyerOrders.filter(
    (order) => !isCompletedOrder(order.orderStatus) && !isCancelledOrder(order.orderStatus)
  );
  const openMilestones = buyerOrders.reduce((count, order) => {
    return count + order.milestones.filter((milestone) => milestone.status === "pending").length;
  }, 0);
  const totalCommitment = buyerOrders.reduce((sum, order) => sum + order.totalAmount, 0);
  const nextMilestoneOrder = sortedBuyerOrders.find((order) => getPendingMilestone(order)) ?? null;
  const nextMilestone = nextMilestoneOrder ? getPendingMilestone(nextMilestoneOrder) : null;
  const paymentCalendar: PaymentScheduleEntry[] = sortedBuyerOrders
    .flatMap((order) =>
      order.milestones
        .filter((milestone) => milestone.status === "pending")
        .map((milestone, index) => {
          const scheduleMeta = getPaymentScheduleMeta({
            dueAt: milestone.dueAt,
            fallbackLabel: milestone.dueDate
          });

          return {
            id: `buyer-schedule-${order.id}-${index}`,
            title: order.productTitle,
            subtitle: order.sellerName,
            amount: formatCurrency(milestone.amount),
            milestoneLabel: milestone.label,
            dueLabel: scheduleMeta.dueLabel,
            urgencyLabel: scheduleMeta.urgencyLabel,
            urgency: scheduleMeta.urgency,
            dueAt: milestone.dueAt ?? null,
            href: `/dashboard/commandes/${order.id}`
          } satisfies PaymentScheduleEntry;
        })
    )
    .sort((left, right) =>
      compareDueTimeline(
        { dueAt: left.dueAt, fallbackLabel: left.dueLabel, title: left.title },
        { dueAt: right.dueAt, fallbackLabel: right.dueLabel, title: right.title }
      )
    )
    .slice(0, 6);

  const stats = [
    {
      label: "Commandes actives",
      value: String(activeOrders.length),
      helper: activeOrders.length > 0 ? "Reservations toujours en cours" : "Aucune commande active"
    },
    {
      label: "Paiements a suivre",
      value: String(openMilestones),
      helper:
        nextMilestone ? `${nextMilestone.label} - ${formatCurrency(nextMilestone.amount)}` : "Aucun paiement en attente"
    },
    {
      label: "Montant engage",
      value: buyerOrders.length > 0 ? formatCurrency(totalCommitment) : "0 FCFA",
      helper:
        buyerOrders.length > 0 ? `${buyerOrders.length} commande(s) enregistree(s)` : "Historique encore vide"
    }
  ] as const;

  return (
    <main className="mx-auto flex w-[min(1240px,calc(100%-32px))] flex-col gap-8 pb-14 pt-6 lg:gap-10">
      <BuyerPageHero
        action={
          <Link
            className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(11,93,53,0.18)] transition hover:-translate-y-0.5 hover:bg-[#084A2B]"
            href="/catalogue"
          >
            Reserver un autre animal
          </Link>
        }
        description="Retrouvez vite vos commandes, paiements a venir et historique."
        title="Mes achats"
      >
        {feedback ? (
          <SellerFeedbackBanner
            message={feedback.message}
            title={feedback.title}
            tone={feedback.tone}
          />
        ) : null}
      </BuyerPageHero>

      <section className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <BuyerMetricCard
            helper={stat.helper}
            key={stat.label}
            label={stat.label}
            value={stat.value}
          />
        ))}
      </section>

      <PaymentScheduleCalendar
        emptyMessage="Les prochaines echeances apparaitront ici des qu'une commande prevoit un paiement a date."
        items={paymentCalendar}
        title="Calendrier des echeances"
      />

      {buyerOrders.length > 0 ? (
        <section className="grid gap-4">
          <div className="grid gap-4">
            {sortedBuyerOrders.map((order) => (
              <BuyerOrderCard compact key={order.id} order={order} />
            ))}
          </div>
        </section>
      ) : (
        <section className="rounded-[22px] border border-dashed border-[#D0D5DD] bg-white px-6 py-8 text-center shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
            Historique vide
          </p>
          <h2 className="mt-3 text-xl font-semibold tracking-[-0.04em] text-[#101820]">
            Aucun achat pour l'instant.
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#667085]">
            Reservez dans le catalogue et vos commandes apparaitront ici automatiquement.
          </p>
          <div className="mt-5 flex justify-center">
            <Link
              className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(11,93,53,0.18)] transition hover:-translate-y-0.5 hover:bg-[#084A2B]"
              href="/catalogue"
            >
              Explorer le catalogue
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
