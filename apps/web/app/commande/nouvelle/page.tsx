import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { BuyerReservationForm } from "@/components/buyer-reservation-form";
import { FallbackImage } from "@/components/fallback-image";
import { RateLimitCooldownBanner } from "@/components/rate-limit-cooldown-banner";
import { getSessionContactLabel } from "@/lib/auth/shared";
import { getCurrentSession } from "@/lib/auth/session";
import { formatCurrency } from "@/lib/format";
import { getProductBySlug } from "@/lib/products/store";

type ReservationPageProps = {
  searchParams: Promise<{
    error?: string;
    product?: string;
    retry?: string;
  }>;
};

function parseRetrySeconds(retry?: string) {
  const parsed = Number.parseInt(retry ?? "", 10);
  return Number.isFinite(parsed) ? Math.max(parsed, 0) : 0;
}

export default async function NewReservationPage({
  searchParams
}: ReservationPageProps) {
  const params = await searchParams;
  const productSlug = params.product;
  const retrySeconds = parseRetrySeconds(params.retry);
  const session = await getCurrentSession();

  if (!productSlug) {
    notFound();
  }

  const product = await getProductBySlug(productSlug);

  if (!product) {
    notFound();
  }

  if (product.isReserved) {
    redirect(`/catalogue/${product.slug}?reserved=1`);
  }

  if (!product.isPublished) {
    redirect(`/catalogue/${product.slug}?paused=1`);
  }

  return (
    <main className="mx-auto flex w-[min(1180px,calc(100%-32px))] flex-col gap-6 pb-10 pt-6 lg:gap-7">
      <section className="rounded-[22px] border border-[#E4E7EC] bg-[#F7F9F8] px-5 py-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)] sm:px-6 sm:py-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#0B5D35]">
              Reservation
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#101820] sm:text-[2.35rem]">
              Finaliser votre reservation
            </h1>
            <p className="mt-1.5 text-sm text-[#667085] sm:text-base">
              Quelques informations utiles, puis vous passez au paiement.
            </p>
            {params.error === "rate" ? (
              <RateLimitCooldownBanner seconds={retrySeconds} />
            ) : null}
          </div>

          <Link
            className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] bg-white px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
            href={`/catalogue/${product.slug}`}
          >
            Retour au produit
          </Link>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <article className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)] sm:p-5">
          <div className="mb-4">
            <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
              Commande acheteur
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-[-0.04em] text-[#101820]">
              Vos informations
            </h2>
          </div>

          <BuyerReservationForm
            defaultContact={session ? getSessionContactLabel(session) : ""}
            defaultName={session?.fullName ?? ""}
            depositAmount={product.depositAmount}
            maxInstallments={product.maxInstallments}
            paymentEligible={product.paymentEligible}
            price={product.price}
            productSlug={product.slug}
          />
        </article>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <article className="overflow-hidden rounded-[22px] border border-[#E4E7EC] bg-white shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
            <div className="relative min-h-[220px] bg-[#E8F1EC]">
              <FallbackImage
                alt={product.title}
                imageClassName="h-full w-full object-cover"
                src={product.coverPhotoUrl ?? null}
              />
              <span className="absolute left-4 top-4 inline-flex rounded-full bg-white/92 px-3 py-1 text-xs font-semibold text-[#0B5D35] shadow-[0_8px_20px_rgba(16,24,32,0.08)]">
                {product.category}
              </span>
            </div>

            <div className="grid gap-3 p-5">
              <div>
                <h2 className="text-xl font-semibold tracking-[-0.04em] text-[#101820]">
                  {product.title}
                </h2>
                <p className="mt-1 text-sm text-[#667085]">{product.summary}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
                  <p className="text-sm text-[#667085]">Prix total</p>
                  <p className="mt-1 text-base font-semibold text-[#101820]">
                    {formatCurrency(product.price)}
                  </p>
                </div>
                <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
                  <p className="text-sm text-[#667085]">Acompte minimum</p>
                  <p className="mt-1 text-base font-semibold text-[#101820]">
                    {formatCurrency(product.depositAmount)}
                  </p>
                </div>
              </div>

              <dl className="grid gap-2.5 text-sm">
                <div className="flex items-center justify-between gap-4 rounded-[16px] bg-[#FCFDFC] px-4 py-3">
                  <dt className="text-[#667085]">Zone</dt>
                  <dd className="font-semibold text-[#101820]">{product.location}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-[16px] bg-[#FCFDFC] px-4 py-3">
                  <dt className="text-[#667085]">Vendeur</dt>
                  <dd className="text-right font-semibold text-[#101820]">
                    {product.sellerName}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-[16px] bg-[#FCFDFC] px-4 py-3">
                  <dt className="text-[#667085]">Paiement echelonne</dt>
                  <dd className="font-semibold text-[#101820]">
                    {product.paymentEligible
                      ? `Oui, jusqu'a ${product.maxInstallments} tranche${product.maxInstallments > 1 ? "s" : ""}`
                      : "Non"}
                  </dd>
                </div>
              </dl>
            </div>
          </article>
        </aside>
      </section>
    </main>
  );
}
