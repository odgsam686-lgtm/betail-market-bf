import Link from "next/link";
import { notFound } from "next/navigation";

import { PaymentStatusBadge } from "@/components/vendor-payments/payment-status-badge";
import { getSellerPaymentById } from "@/lib/sellers/store";

type SellerPaymentDetailPageProps = {
  params: Promise<{
    paymentId: string;
  }>;
};

export default async function SellerPaymentDetailPage({
  params
}: SellerPaymentDetailPageProps) {
  const { paymentId } = await params;
  const payment = await getSellerPaymentById(paymentId);

  if (!payment) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-[min(980px,calc(100%-32px))] flex-col gap-6 pb-14 pt-6 lg:gap-8">
      <section className="rounded-[24px] border border-[#E4E7EC] bg-[#F7F9F8] px-5 py-5 shadow-[0_20px_50px_rgba(16,24,32,0.04)] sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#0B5D35]">
              Detail paiement
            </p>
            <h1 className="mt-2.5 text-[2rem] font-semibold tracking-[-0.05em] text-[#101820] sm:text-3xl">
              {payment.transactionRef}
            </h1>
            <p className="mt-2 text-sm text-[#667085]">Montant, statut et recu a transmettre.</p>
          </div>
          <PaymentStatusBadge status={payment.status} />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.15fr_0.9fr]">
        <article className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
          <h2 className="text-lg font-semibold text-[#101820]">Transaction</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
              <dt className="text-sm text-[#667085]">Animal</dt>
              <dd className="mt-1 text-sm font-semibold text-[#101820]">{payment.animal}</dd>
            </div>
            <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
              <dt className="text-sm text-[#667085]">Client</dt>
              <dd className="mt-1 text-sm font-semibold text-[#101820]">{payment.client}</dd>
            </div>
            <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
              <dt className="text-sm text-[#667085]">Montant</dt>
              <dd className="mt-1 text-sm font-semibold text-[#101820]">{payment.amount}</dd>
            </div>
            <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
              <dt className="text-sm text-[#667085]">Methode</dt>
              <dd className="mt-1 text-sm font-semibold text-[#101820]">{payment.method}</dd>
            </div>
            <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3 sm:col-span-2">
              <dt className="text-sm text-[#667085]">Date</dt>
              <dd className="mt-1 text-sm font-semibold text-[#101820]">{payment.dateLabel}</dd>
            </div>
          </dl>
        </article>

        <article className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
          <h2 className="text-lg font-semibold text-[#101820]">Actions</h2>
          <div className="mt-4 grid gap-3">
            <a
              className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
              download
              href={`/vendeur/paiements/${payment.id}/recu`}
            >
              Recu
            </a>
            <Link
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
              href="/vendeur/ventes"
            >
              Mes ventes
            </Link>
          </div>
        </article>
      </section>
    </main>
  );
}
