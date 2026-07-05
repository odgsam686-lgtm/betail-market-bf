import Link from "next/link";

import { cancelBuyerReservation } from "@/app/commande/actions";
import { formatCurrency } from "@/lib/format";
import { getBuyerTypeLabel, getMilestoneStatusLabel } from "@/lib/orders/labels";
import { getDueDisplayLabel, getPaymentScheduleMeta } from "@/lib/orders/schedule";
import { getPendingMilestone } from "@/lib/orders/store";
import type { Order } from "@/lib/types";

import { BuyerOrderStatusBadge } from "./buyer-order-status-badge";

type BuyerOrderCardProps = {
  order: Order;
  compact?: boolean;
};

export function BuyerOrderCard({
  order,
  compact = false
}: BuyerOrderCardProps) {
  const nextMilestone = getPendingMilestone(order);
  const canConfirmDelivery =
    !nextMilestone && order.orderStatus === "fully_paid" && order.sellerReady;
  const waitingForSeller =
    !nextMilestone && order.orderStatus === "fully_paid" && !order.sellerReady;
  const isCancelled = order.orderStatus === "cancelled";
  const canCancel = !isCancelled && order.orderStatus !== "completed";
  const nextMilestoneMeta = nextMilestone
    ? getPaymentScheduleMeta({
        dueAt: nextMilestone.dueAt,
        fallbackLabel: nextMilestone.dueDate
      })
    : null;
  const urgencyCardClasses =
    nextMilestoneMeta?.urgency === "today"
      ? "border-[#F97066] bg-[#FFF5F4]"
      : nextMilestoneMeta?.urgency === "tomorrow"
        ? "border-[#FDB022] bg-[#FFF9F0]"
        : nextMilestoneMeta?.urgency === "overdue"
          ? "border-[#F04438] bg-[#FFF1F0]"
          : "border-[#EAECF0] bg-[#FCFDFC]";
  const urgencyLabelClass =
    nextMilestoneMeta?.urgency === "today" || nextMilestoneMeta?.urgency === "overdue"
      ? "bg-[#FEE4E2] text-[#B42318]"
      : nextMilestoneMeta?.urgency === "tomorrow"
        ? "bg-[#FFF4E5] text-[#B54708]"
        : "bg-[#ECFDF3] text-[#0B5D35]";
  const urgencyNotice =
    nextMilestoneMeta?.urgency === "today"
      ? "Notification aujourd'hui"
      : nextMilestoneMeta?.urgency === "tomorrow"
        ? "Notification demain"
        : nextMilestoneMeta?.urgency === "overdue"
          ? "Rappel urgent"
          : null;

  return (
    <article className="rounded-[20px] border border-[#E4E7EC] bg-white p-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)] sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <BuyerOrderStatusBadge kind="order" status={order.orderStatus} />
            <BuyerOrderStatusBadge kind="escrow" status={order.escrowStatus} />
          </div>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#667085]">
            Commande {order.id.slice(0, 8).toUpperCase()}
          </p>
          <h2 className="mt-2 text-xl font-semibold tracking-[-0.04em] text-[#101820]">
            {order.productTitle}
          </h2>
          {!compact ? (
            <p className="mt-1.5 text-sm leading-6 text-[#667085]">{order.productSummary}</p>
          ) : null}
        </div>

        <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3 text-sm text-[#344054]">
          <p className="font-semibold text-[#101820]">{formatCurrency(order.totalAmount)}</p>
          <p className="mt-1">Acompte : {formatCurrency(order.depositAmount)}</p>
        </div>
      </div>

      <div className={`mt-4 grid gap-3 ${compact ? "sm:grid-cols-2 xl:grid-cols-3" : "sm:grid-cols-2 xl:grid-cols-4"}`}>
        <div className="rounded-[16px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-3.5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
            Vendeur
          </p>
          <p className="mt-2 text-sm font-semibold text-[#101820]">{order.sellerName}</p>
          <p className="mt-1 text-sm text-[#667085]">{order.location}</p>
        </div>

        {!compact ? (
          <div className="rounded-[16px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-3.5">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
              Date souhaitee
            </p>
            <p className="mt-2 text-sm font-semibold text-[#101820]">
              {order.eventDate || "A confirmer"}
            </p>
            <p className="mt-1 text-sm text-[#667085]">
              Type : {getBuyerTypeLabel(order.buyerType)}
            </p>
          </div>
        ) : null}

        <div className="rounded-[16px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-3.5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
            Paiement
          </p>
          <p className="mt-2 text-sm font-semibold text-[#101820]">
            {order.paymentMode === "installment" ? "Paiement echelonne" : "Paiement complet"}
          </p>
          <p className="mt-1 text-sm text-[#667085]">
            {nextMilestone
              ? `${nextMilestone.label} - ${formatCurrency(nextMilestone.amount)}`
              : "Toutes les etapes sont reglees"}
          </p>
        </div>

        <div className={`rounded-[16px] border px-4 py-3.5 ${urgencyCardClasses}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
              Prochaine etape
            </p>
            {urgencyNotice ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${urgencyLabelClass}`}
              >
                <span className="inline-flex h-2 w-2 rounded-full bg-current opacity-90" />
                {urgencyNotice}
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-sm font-semibold text-[#101820]">
            {nextMilestone
              ? getMilestoneStatusLabel(nextMilestone.status)
              : isCancelled
                ? "Commande annulee"
              : canConfirmDelivery
                ? "Confirmer la remise"
                : waitingForSeller
                  ? "Attendre le vendeur"
                  : "Commande terminee"}
          </p>
          <p className="mt-1 text-sm text-[#667085]">
            {nextMilestone
              ? getDueDisplayLabel(nextMilestone.dueAt, nextMilestone.dueDate)
              : isCancelled
                ? "Annonce reliberee dans le catalogue"
                : canConfirmDelivery
                ? "Le vendeur a marque la commande prete."
                : waitingForSeller
                  ? "Preparation finale avant remise."
                  : "Aucune action urgente"}
          </p>
        </div>
      </div>

      {!compact && order.notes ? (
        <div className="mt-4 rounded-[16px] bg-[#F7F9F8] px-4 py-3 text-sm text-[#475467]">
          {order.notes}
        </div>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <Link
          className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
          href={`/dashboard/commandes/${order.id}`}
        >
          Voir
        </Link>
        <Link
          className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
          href={`/commande/nouvelle?product=${order.productSlug}`}
        >
          Reprendre
        </Link>
        {canCancel ? (
          <form action={cancelBuyerReservation}>
            <input name="orderId" type="hidden" value={order.id} />
            <input name="redirectTo" type="hidden" value="/dashboard/commandes" />
            <button
              className="inline-flex items-center justify-center rounded-full border border-[#F04438] px-5 py-3 text-sm font-semibold text-[#B42318] transition hover:bg-[#FFF5F4]"
              type="submit"
            >
              Annuler
            </button>
          </form>
        ) : null}
      </div>
    </article>
  );
}
