import Link from "next/link";
import { notFound } from "next/navigation";

import {
  cancelBuyerReservation,
  confirmReservationDelivery,
  payRemainingMilestone
} from "@/app/commande/actions";
import { BuyerMetricCard } from "@/components/buyer-shared/buyer-metric-card";
import { BuyerOrderStatusBadge } from "@/components/buyer-shared/buyer-order-status-badge";
import { BuyerPageHero } from "@/components/buyer-shared/buyer-page-hero";
import { formatCurrency } from "@/lib/format";
import {
  getBuyerTypeLabel,
  getEscrowLabel,
  getMilestoneStatusLabel,
  getOrderStatusLabel
} from "@/lib/orders/labels";
import { getDueDisplayLabel } from "@/lib/orders/schedule";
import { getBuyerOrderById, getPendingMilestone } from "@/lib/orders/store";

type BuyerOrderDetailPageProps = {
  params: Promise<{
    orderId: string;
  }>;
  searchParams: Promise<{
    cancelled?: string;
    cancel_error?: string;
    delivery?: string;
    delivery_error?: string;
  }>;
};

function getDeliveryFeedback(input: {
  cancelled?: string;
  cancel_error?: string;
  delivery?: string;
  delivery_error?: string;
}) {
  if (input.cancelled === "1") {
    return {
      tone: "success" as const,
      title: "Commande annulee",
      message: "La reservation a ete stoppee et l'annonce peut maintenant revenir dans le catalogue."
    };
  }

  if (input.cancel_error === "locked") {
    return {
      tone: "error" as const,
      title: "Annulation impossible",
      message: "Cette commande est deja terminee ou deja annulee."
    };
  }

  if (input.cancel_error) {
    return {
      tone: "error" as const,
      title: "Annulation impossible",
      message: "Nous n'avons pas pu annuler la commande pour le moment."
    };
  }

  if (input.delivery === "confirmed") {
    return {
      tone: "success" as const,
      title: "Remise confirmee",
      message: "La commande est terminee et les fonds peuvent maintenant etre liberes au vendeur."
    };
  }

  if (input.delivery_error === "seller_not_ready") {
    return {
      tone: "error" as const,
      title: "Remise pas encore prete",
      message: "Le vendeur n'a pas encore marque cette commande prete pour remise."
    };
  }

  if (input.delivery_error === "not_fully_paid") {
    return {
      tone: "error" as const,
      title: "Paiement incomplet",
      message: "Reglez toutes les etapes avant de confirmer la remise."
    };
  }

  if (input.delivery_error) {
    return {
      tone: "error" as const,
      title: "Validation impossible",
      message: "Nous n'avons pas pu confirmer la remise pour le moment."
    };
  }

  return null;
}

export default async function BuyerOrderDetailPage({
  params,
  searchParams
}: BuyerOrderDetailPageProps) {
  const [{ orderId }, query] = await Promise.all([params, searchParams]);
  const order = await getBuyerOrderById(orderId);

  if (!order) {
    notFound();
  }

  const nextMilestone = getPendingMilestone(order);
  const paidMilestonesCount = order.milestones.filter(
    (milestone) => milestone.status === "paid"
  ).length;
  const progressPercent =
    order.milestones.length > 0
      ? Math.round((paidMilestonesCount / order.milestones.length) * 100)
      : 0;
  const canConfirmDelivery =
    !nextMilestone && order.orderStatus === "fully_paid" && order.sellerReady;
  const waitingForSeller =
    !nextMilestone && order.orderStatus === "fully_paid" && !order.sellerReady;
  const isCancelled = order.orderStatus === "cancelled";
  const canCancel = !isCancelled && order.orderStatus !== "completed";
  const feedback = getDeliveryFeedback(query);

  const stats = [
    {
      label: "Statut commande",
      value: getOrderStatusLabel(order.orderStatus),
      helper: "Etat actuel"
    },
    {
      label: "Fonds",
      value: getEscrowLabel(order.escrowStatus),
      helper: "Sequestre"
    },
    {
      label: "Progression",
      value: `${progressPercent}%`,
      helper: `${paidMilestonesCount}/${order.milestones.length} etape(s) reglee(s)`
    },
    {
      label: "Montant total",
      value: formatCurrency(order.totalAmount),
      helper: `Acompte : ${formatCurrency(order.depositAmount)}`
    }
  ] as const;

  return (
    <main className="mx-auto flex w-[min(1240px,calc(100%-32px))] flex-col gap-6 pb-10 pt-6 lg:gap-7">
      <BuyerPageHero
        action={
          <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
            <Link
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] bg-white px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
              href="/dashboard/commandes"
            >
              Retour a mes commandes
            </Link>
            <Link
              className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(11,93,53,0.18)] transition hover:-translate-y-0.5 hover:bg-[#084A2B]"
              href="/catalogue"
            >
              Revoir le catalogue
            </Link>
          </div>
        }
        description={order.productSummary}
        title={order.productTitle}
      >
        <div className="flex flex-wrap items-center gap-2">
          <BuyerOrderStatusBadge kind="order" status={order.orderStatus} />
          <BuyerOrderStatusBadge kind="escrow" status={order.escrowStatus} />
        </div>

        {feedback ? (
          <div
            className={`mt-4 rounded-[18px] border px-4 py-3 text-sm ${
              feedback.tone === "success"
                ? "border-[#CFE3D5] bg-[#F4FBF6] text-[#0B5D35]"
                : "border-[#F7D7D9] bg-[#FFF5F4] text-[#B42318]"
            }`}
          >
            <p className="font-semibold">{feedback.title}</p>
            <p className="mt-1">{feedback.message}</p>
          </div>
        ) : null}
      </BuyerPageHero>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <BuyerMetricCard
            helper={stat.helper}
            key={stat.label}
            label={stat.label}
            value={stat.value}
          />
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <article className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-[16px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-3.5">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                Vendeur
              </p>
              <p className="mt-2 text-sm font-semibold text-[#101820]">{order.sellerName}</p>
              <p className="mt-1 text-sm text-[#667085]">{order.location}</p>
            </div>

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

            <div className="rounded-[16px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-3.5">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                Paiement
              </p>
              <p className="mt-2 text-sm font-semibold text-[#101820]">
                {order.paymentMode === "installment" ? "Paiement echelonne" : "Paiement complet"}
              </p>
              <p className="mt-1 text-sm text-[#667085]">
                {order.paymentMode === "installment"
                  ? `Acompte : ${formatCurrency(order.depositAmount)} - ${Math.max(
                      order.milestones.length - 1,
                      0
                    )} tranche${order.milestones.length - 1 > 1 ? "s" : ""}`
                  : `Acompte : ${formatCurrency(order.depositAmount)}`}
              </p>
            </div>

            <div className="rounded-[16px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-3.5">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                Contact
              </p>
              <p className="mt-2 text-sm font-semibold text-[#101820]">{order.buyerName}</p>
              <p className="mt-1 text-sm text-[#667085]">{order.buyerPhone}</p>
            </div>
          </div>

          <div className="mt-4 rounded-[16px] bg-[#F7F9F8] px-4 py-3.5 text-sm leading-6 text-[#475467]">
            {order.notes || "Aucune note speciale enregistree pour cette commande."}
          </div>
        </article>

        <aside className="grid gap-4">
          <section className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
            <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
              Prochaine action
            </p>
            <h2 className="mt-2.5 text-xl font-semibold tracking-[-0.04em] text-[#101820]">
              {nextMilestone
                ? `${nextMilestone.label} - ${formatCurrency(nextMilestone.amount)}`
                : "Commande completement reglee"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#667085]">
              {nextMilestone
                ? "Reglez cette etape pour faire avancer la commande."
                : isCancelled
                  ? "La commande est arretee. L'animal peut de nouveau etre propose a d'autres acheteurs."
                : canConfirmDelivery
                  ? "Le vendeur a prepare la remise. Confirmez apres reception pour liberer les fonds."
                  : waitingForSeller
                    ? "Toutes les etapes sont reglees. Le vendeur prepare maintenant la remise finale."
                    : "Toutes les etapes sont reglees."}
            </p>

            {nextMilestone ? (
              <div className="mt-5 flex flex-col gap-3">
                <form action={payRemainingMilestone} className="flex flex-col gap-3">
                  <input name="orderId" type="hidden" value={order.id} />
                  <button
                    className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
                    type="submit"
                  >
                    Payer la prochaine echeance
                  </button>
                </form>
                {canCancel ? (
                  <form action={cancelBuyerReservation} className="flex flex-col gap-3">
                    <input name="orderId" type="hidden" value={order.id} />
                    <input
                      name="redirectTo"
                      type="hidden"
                      value={`/dashboard/commandes/${order.id}`}
                    />
                    <button
                      className="inline-flex items-center justify-center rounded-full border border-[#F04438] px-5 py-3 text-sm font-semibold text-[#B42318] transition hover:bg-[#FFF5F4]"
                      type="submit"
                    >
                      Annuler la commande
                    </button>
                  </form>
                ) : null}
              </div>
            ) : canConfirmDelivery ? (
              <div className="mt-5 flex flex-col gap-3">
                <form action={confirmReservationDelivery} className="flex flex-col gap-3">
                  <input name="orderId" type="hidden" value={order.id} />
                  <button
                    className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
                    type="submit"
                  >
                    Confirmer la remise
                  </button>
                </form>
                {canCancel ? (
                  <form action={cancelBuyerReservation} className="flex flex-col gap-3">
                    <input name="orderId" type="hidden" value={order.id} />
                    <input
                      name="redirectTo"
                      type="hidden"
                      value={`/dashboard/commandes/${order.id}`}
                    />
                    <button
                      className="inline-flex items-center justify-center rounded-full border border-[#F04438] px-5 py-3 text-sm font-semibold text-[#B42318] transition hover:bg-[#FFF5F4]"
                      type="submit"
                    >
                      Annuler la commande
                    </button>
                  </form>
                ) : null}
              </div>
            ) : waitingForSeller ? (
              <div className="mt-5 flex flex-col gap-3">
                <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3 text-sm text-[#475467]">
                  Paiement termine. Vous pourrez confirmer la remise des que le vendeur aura marque la commande prete.
                </div>
                {canCancel ? (
                  <form action={cancelBuyerReservation} className="flex flex-col gap-3">
                    <input name="orderId" type="hidden" value={order.id} />
                    <input
                      name="redirectTo"
                      type="hidden"
                      value={`/dashboard/commandes/${order.id}`}
                    />
                    <button
                      className="inline-flex items-center justify-center rounded-full border border-[#F04438] px-5 py-3 text-sm font-semibold text-[#B42318] transition hover:bg-[#FFF5F4]"
                      type="submit"
                    >
                      Annuler la commande
                    </button>
                  </form>
                ) : null}
              </div>
            ) : isCancelled ? (
              <div className="mt-5 rounded-[16px] bg-[#FFF5F4] px-4 py-3 text-sm text-[#B42318]">
                Commande annulee. Aucun paiement supplementaire n'est attendu.
              </div>
            ) : null}
          </section>
        </aside>
      </section>

      <section className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
        <div className="border-b border-[#EAECF0] pb-4">
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
            Echeancier
          </p>
          <p className="mt-1.5 text-sm leading-6 text-[#667085]">Ce qui est paye et ce qui reste.</p>
        </div>

        <div className="mt-4 grid gap-3">
          {order.milestones.map((milestone, index) => (
            <article
              className="rounded-[18px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-4"
              key={`${milestone.label}-${index}`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                    Etape {index + 1}
                  </p>
                  <h3 className="mt-1.5 text-base font-semibold text-[#101820]">
                    {milestone.label}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#667085]">
                    {getDueDisplayLabel(milestone.dueAt, milestone.dueDate)}
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-lg font-semibold text-[#101820]">
                    {formatCurrency(milestone.amount)}
                  </p>
                  <p className="mt-1 text-sm text-[#667085]">
                    {getMilestoneStatusLabel(milestone.status)}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
