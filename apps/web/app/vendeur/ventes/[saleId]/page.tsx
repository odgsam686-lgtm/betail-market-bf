import Link from "next/link";
import { notFound } from "next/navigation";

import { SaleStatusBadge } from "@/components/vendor-sales/sale-status-badge";
import { getSellerSaleById } from "@/lib/sellers/store";

type SellerSaleDetailPageProps = {
  params: Promise<{
    saleId: string;
  }>;
};

export default async function SellerSaleDetailPage({
  params
}: SellerSaleDetailPageProps) {
  const { saleId } = await params;
  const sale = await getSellerSaleById(saleId);

  if (!sale) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-[min(980px,calc(100%-32px))] flex-col gap-6 pb-14 pt-6 lg:gap-8">
      <section className="rounded-[24px] border border-[#E4E7EC] bg-[#F7F9F8] px-5 py-5 shadow-[0_20px_50px_rgba(16,24,32,0.04)] sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#0B5D35]">
              Detail vente
            </p>
            <h1 className="mt-2.5 text-[2rem] font-semibold tracking-[-0.05em] text-[#101820] sm:text-3xl">
              {sale.animal}
            </h1>
            <p className="mt-2 text-sm text-[#667085]">Client, montant et prochaine action.</p>
          </div>
          <SaleStatusBadge status={sale.status} />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.15fr_0.9fr]">
        <article className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
          <h2 className="text-lg font-semibold text-[#101820]">Vue commerciale</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
              <dt className="text-sm text-[#667085]">Client</dt>
              <dd className="mt-1 text-sm font-semibold text-[#101820]">{sale.client}</dd>
            </div>
            <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
              <dt className="text-sm text-[#667085]">Montant</dt>
              <dd className="mt-1 text-sm font-semibold text-[#101820]">{sale.amount}</dd>
            </div>
            <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
              <dt className="text-sm text-[#667085]">Paiement</dt>
              <dd className="mt-1 text-sm font-semibold text-[#101820]">{sale.paymentLabel}</dd>
            </div>
            <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
              <dt className="text-sm text-[#667085]">Livraison</dt>
              <dd className="mt-1 text-sm font-semibold text-[#101820]">{sale.deliveryLabel}</dd>
            </div>
          </dl>
        </article>

        <article className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
          <h2 className="text-lg font-semibold text-[#101820]">Actions</h2>
          <div className="mt-4 grid gap-3">
            <a
              className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
              href={`tel:${sale.clientPhone}`}
            >
              Contacter client
            </a>
            <Link
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
              href="/vendeur/paiements"
            >
              Paiements
            </Link>
            <Link
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
              href="/vendeur/commandes"
            >
              Commandes recues
            </Link>
          </div>
        </article>
      </section>
    </main>
  );
}
