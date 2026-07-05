import Link from "next/link";
import { notFound } from "next/navigation";

import {
  cancelSellerOrderAction,
  markSellerOrderReadyAction
} from "@/app/vendeur/commandes/actions";
import { OrderStatusBadge } from "@/components/vendor-orders/order-status-badge";
import { SellerFeedbackBanner } from "@/components/vendor-shared/seller-feedback-banner";
import { getSellerOrderById } from "@/lib/sellers/store";

type SellerOrderDetailPageProps = {
  params: Promise<{
    orderId: string;
  }>;
  searchParams: Promise<{
    updated?: string;
    error?: string;
  }>;
};

function getOrderDetailFeedback(input: { updated?: string; error?: string }) {
  if (input.updated === "cancelled") {
    return {
      tone: "success" as const,
      title: "Commande annulee",
      message: "La reservation est stoppee. Si l'annonce est toujours publiee, elle peut revenir dans le catalogue."
    };
  }

  if (input.updated === "ready") {
    return {
      tone: "success" as const,
      title: "Commande prete",
      message: "Le client peut maintenant confirmer la remise finale."
    };
  }

  if (input.error === "not_fully_paid") {
    return {
      tone: "error" as const,
      title: "Paiement incomplet",
      message: "Cette commande doit etre entierement payee avant la remise."
    };
  }

  if (input.error?.startsWith("cancel-")) {
    return {
      tone: "error" as const,
      title: "Annulation impossible",
      message: "Nous n'avons pas pu annuler cette commande pour le moment."
    };
  }

  if (input.error) {
    return {
      tone: "error" as const,
      title: "Mise a jour impossible",
      message: "Nous n'avons pas pu avancer cette commande pour le moment."
    };
  }

  return null;
}

export default async function SellerOrderDetailPage({
  params,
  searchParams
}: SellerOrderDetailPageProps) {
  const [{ orderId }, query] = await Promise.all([params, searchParams]);
  const order = await getSellerOrderById(orderId);

  if (!order) {
    notFound();
  }

  const feedback = getOrderDetailFeedback(query);

  return (
    <main className="mx-auto flex w-[min(980px,calc(100%-32px))] flex-col gap-6 pb-14 pt-6 lg:gap-8">
      <section className="rounded-[24px] border border-[#E4E7EC] bg-[#F7F9F8] px-5 py-5 shadow-[0_20px_50px_rgba(16,24,32,0.04)] sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#0B5D35]">
              Detail commande recue
            </p>
            <h1 className="mt-2.5 text-[2rem] font-semibold tracking-[-0.05em] text-[#101820] sm:text-3xl">
              {order.orderRef}
            </h1>
            <p className="mt-2 text-sm text-[#667085]">Preparation, livraison et action a faire.</p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        {feedback ? (
          <div className="mt-5">
            <SellerFeedbackBanner
              message={feedback.message}
              title={feedback.title}
              tone={feedback.tone}
            />
          </div>
        ) : null}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.15fr_0.9fr]">
        <article className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
          <h2 className="text-lg font-semibold text-[#101820]">Execution</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
              <dt className="text-sm text-[#667085]">Animal</dt>
              <dd className="mt-1 text-sm font-semibold text-[#101820]">{order.animal}</dd>
            </div>
            <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
              <dt className="text-sm text-[#667085]">Client</dt>
              <dd className="mt-1 text-sm font-semibold text-[#101820]">{order.client}</dd>
            </div>
            <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
              <dt className="text-sm text-[#667085]">Paiement</dt>
              <dd className="mt-1 text-sm font-semibold text-[#101820]">{order.paymentLabel}</dd>
            </div>
            <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
              <dt className="text-sm text-[#667085]">Livraison</dt>
              <dd className="mt-1 text-sm font-semibold text-[#101820]">{order.deliveryLabel}</dd>
            </div>
          </dl>
        </article>

        <article className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
          <h2 className="text-lg font-semibold text-[#101820]">Actions</h2>
          <div className="mt-4 grid gap-3">
            <a
              className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
              href={`tel:${order.clientPhone}`}
            >
              Contacter client
            </a>
            {order.canMarkReady ? (
              <form action={markSellerOrderReadyAction}>
                <input name="orderId" type="hidden" value={order.id} />
                <input name="redirectTo" type="hidden" value={`/vendeur/commandes/${order.id}`} />
                <button
                  className="inline-flex w-full items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
                  type="submit"
                >
                  Marquer pret pour remise
                </button>
              </form>
            ) : order.status === "delivery_scheduled" ? (
              <div className="rounded-[18px] border border-[#E4E7EC] bg-[#F7F9F8] px-4 py-3 text-sm text-[#475467]">
                Le client doit maintenant recuperer l'animal puis confirmer la remise.
              </div>
            ) : null}
            {order.canCancel ? (
              <form action={cancelSellerOrderAction}>
                <input name="orderId" type="hidden" value={order.id} />
                <input name="redirectTo" type="hidden" value={`/vendeur/commandes/${order.id}`} />
                <button
                  className="inline-flex w-full items-center justify-center rounded-full border border-[#F04438] px-4 py-3 text-sm font-semibold text-[#B42318] transition hover:bg-[#FFF5F4]"
                  type="submit"
                >
                  Annuler la commande
                </button>
              </form>
            ) : null}
            <Link
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
              href="/vendeur/paiements"
            >
              Paiements
            </Link>
          </div>
        </article>
      </section>
    </main>
  );
}
