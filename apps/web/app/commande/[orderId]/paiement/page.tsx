import Link from "next/link";
import { notFound } from "next/navigation";

import { payReservationDeposit } from "@/app/commande/actions";
import { formatCurrency } from "@/lib/format";
import { getDueDisplayLabel } from "@/lib/orders/schedule";
import { getBuyerOrderById, getPendingMilestone } from "@/lib/orders/store";

type PaymentStepPageProps = {
  params: Promise<{
    orderId: string;
  }>;
};

export default async function PaymentStepPage({ params }: PaymentStepPageProps) {
  const { orderId } = await params;
  const order = await getBuyerOrderById(orderId);

  if (!order) {
    notFound();
  }

  const payableMilestone = getPendingMilestone(order);

  return (
    <main className="mx-auto flex w-[min(1120px,calc(100%-32px))] flex-col gap-6 pb-10 pt-6 lg:gap-7">
      <section className="rounded-[22px] border border-[#E4E7EC] bg-[#F7F9F8] px-5 py-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)] sm:px-6 sm:py-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#0B5D35]">
              Paiement de reservation
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#101820] sm:text-[2.35rem]">
              Regler cette etape
            </h1>
            <p className="mt-1.5 text-sm text-[#667085] sm:text-base">
              Confirmez le paiement pour faire passer la commande dans votre suivi.
            </p>
          </div>

          <Link
            className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] bg-white px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
            href={`/dashboard/commandes/${order.id}`}
          >
            Voir la commande
          </Link>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <article className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)] sm:p-6">
          <span className="inline-flex rounded-full bg-[#F4EDE7] px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
            Commande {order.id}
          </span>

          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.05em] text-[#101820]">
            {order.productTitle}
          </h2>
          <p className="mt-2 text-sm text-[#667085]">
            Total : {formatCurrency(order.totalAmount)} - Mode :{" "}
            {order.paymentMode === "installment" ? "Paiement echelonne" : "Paiement complet"}
          </p>
          {order.paymentMode === "installment" ? (
            <p className="mt-1 text-sm text-[#667085]">
              Echeancier choisi : {Math.max(order.milestones.length - 1, 0)} tranche
              {order.milestones.length - 1 > 1 ? "s" : ""} apres acompte.
            </p>
          ) : null}

          <div className="mt-5 grid gap-3">
            {order.milestones.map((milestone, index) => (
              <article
                className="rounded-[18px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-4"
                key={`${milestone.label}-${index}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] bg-[linear-gradient(135deg,#0B5D35,#C68642)] text-sm font-semibold text-white">
                      {index + 1}
                    </span>

                    <div>
                      <p className="text-base font-semibold text-[#101820]">{milestone.label}</p>
                      <p className="mt-1 text-sm text-[#667085]">
                        {getDueDisplayLabel(milestone.dueAt, milestone.dueDate)} - {milestone.status}
                      </p>
                    </div>
                  </div>

                  <p className="text-lg font-semibold text-[#101820] sm:text-right">
                    {formatCurrency(milestone.amount)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </article>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <article className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
            <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
              Etape payable
            </p>
            <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.05em] text-[#101820]">
              {payableMilestone
                ? formatCurrency(payableMilestone.amount)
                : "Deja reglee"}
            </h2>
            <p className="mt-2 text-sm font-medium text-[#101820]">
              {payableMilestone ? payableMilestone.label : "Toutes les etapes sont reglees"}
            </p>
            <p className="mt-2 text-sm leading-6 text-[#667085]">
              {payableMilestone
                ? "Une fois payee, la commande devient visible dans votre suivi acheteur."
                : "Votre commande est deja a jour."}
            </p>

            {payableMilestone ? (
              <form action={payReservationDeposit} className="mt-5 grid gap-3">
                <input name="orderId" type="hidden" value={order.id} />
                <button
                  className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(11,93,53,0.18)] transition hover:bg-[#084A2B]"
                  type="submit"
                >
                  Payer cette etape maintenant
                </button>
              </form>
            ) : (
              <Link
                className="mt-5 inline-flex items-center justify-center rounded-full border border-[#D0D5DD] bg-white px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
                href={`/dashboard/commandes/${order.id}`}
              >
                Retour au suivi
              </Link>
            )}
          </article>
        </aside>
      </section>
    </main>
  );
}
