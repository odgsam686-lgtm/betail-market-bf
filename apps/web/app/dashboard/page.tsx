import Link from "next/link";

import { FallbackImage } from "@/components/fallback-image";
import { BuyerMetricCard } from "@/components/buyer-shared/buyer-metric-card";
import { BuyerOrderCard } from "@/components/buyer-shared/buyer-order-card";
import { BuyerPageHero } from "@/components/buyer-shared/buyer-page-hero";
import { formatCurrency } from "@/lib/format";
import { getDueDisplayLabel } from "@/lib/orders/schedule";
import { getBuyerOrders, getPendingMilestone } from "@/lib/orders/store";
import { getSellerDashboardData } from "@/lib/sellers/store";

function isCompletedOrder(orderStatus: string) {
  return orderStatus === "completed";
}

function isCancelledOrder(orderStatus: string) {
  return orderStatus === "cancelled";
}

function getListingStateMeta(listing: {
  status: string;
  activeReservationCount: number;
}) {
  if (listing.activeReservationCount > 0) {
    return {
      label: "Reservee",
      helper: "Annonce retiree du catalogue jusqu'a la fin de la reservation.",
      className: "bg-[#FFF6ED] text-[#B54708]"
    };
  }

  if (listing.status === "en pause") {
    return {
      label: "En pause",
      helper: "Annonce masquee du catalogue jusqu'a sa reactivation.",
      className: "bg-[#F2F4F7] text-[#344054]"
    };
  }

  if (listing.status === "vendu") {
    return {
      label: "Vendu",
      helper: "Cette annonce est terminee et ne prend plus de reservation.",
      className: "bg-[#ECFDF3] text-[#027A48]"
    };
  }

  return {
    label: "Visible",
    helper: "Annonce actuellement visible pour les acheteurs.",
    className: "bg-[#F4FBF6] text-[#0B5D35]"
  };
}

function getSellerStatValue(
  stats: Array<{
    label: string;
    value: string;
    description: string;
  }>,
  label: string
) {
  return stats.find((stat) => stat.label === label)?.value ?? "0";
}

export default async function UnifiedDashboardPage() {
  const [buyerOrders, sellerDashboard] = await Promise.all([
    getBuyerOrders(),
    getSellerDashboardData()
  ]);

  const activeBuyerOrders = buyerOrders.filter(
    (order) =>
      !isCompletedOrder(order.orderStatus) && !isCancelledOrder(order.orderStatus)
  );
  const nextOrderWithMilestone =
    buyerOrders.find((order) => getPendingMilestone(order)) ?? null;
  const nextMilestone = nextOrderWithMilestone
    ? getPendingMilestone(nextOrderWithMilestone)
    : null;
  const sellerListings = sellerDashboard.listings.slice(0, 3);
  const visibleBuyerOrders = buyerOrders.filter(
    (order) => !isCancelledOrder(order.orderStatus)
  );
  const buyerOrdersPreview =
    (visibleBuyerOrders.length > 0 ? visibleBuyerOrders : buyerOrders).slice(0, 2);

  const summaryStats = [
    {
      label: "Animaux en vente",
      value: getSellerStatValue(sellerDashboard.stats, "Annonces actives"),
      helper:
        sellerListings.length > 0
          ? "Vos annonces visibles maintenant"
          : "Aucun animal publie"
    },
    {
      label: "Reservations recues",
      value: getSellerStatValue(sellerDashboard.stats, "Reservations"),
      helper: "Clients a suivre"
    },
    {
      label: "Mes achats en cours",
      value: String(activeBuyerOrders.length),
      helper:
        activeBuyerOrders.length > 0
          ? "Reservations en attente"
          : "Aucun achat en cours"
    },
    {
      label: "Paiements a suivre",
      value: nextMilestone ? formatCurrency(nextMilestone.amount) : "Aucun",
      helper: nextMilestone
        ? `${nextMilestone.label} - ${getDueDisplayLabel(nextMilestone.dueAt, nextMilestone.dueDate)}`
        : "Rien d'urgent"
    }
  ] as const;

  return (
    <main className="mx-auto flex w-[min(1240px,calc(100%-32px))] flex-col gap-10 pb-16 pt-6 lg:gap-12">
      <BuyerPageHero
        action={
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(11,93,53,0.18)] transition hover:-translate-y-0.5 hover:bg-[#084A2B]"
              href="/vendeur/annonces/nouvelle?openGallery=1"
            >
              Publier un animal
            </Link>
            <Link
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] bg-white px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
              href="/catalogue"
            >
              Acheter un animal
            </Link>
          </div>
        }
        description="L'essentiel de vos ventes et de vos achats au meme endroit."
        title="Mon tableau de bord"
      />

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {summaryStats.map((stat) => (
          <BuyerMetricCard
            helper={stat.helper}
            key={stat.label}
            label={stat.label}
            value={stat.value}
          />
        ))}
      </section>

      <section className="grid gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
              Activite vendeur
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#101820]">
              Mes animaux en vente
            </h2>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-2.5 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
              href="/vendeur/animaux"
            >
              Gerer mes animaux
            </Link>
            <Link
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-2.5 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
              href="/vendeur/ventes"
            >
              Voir mes ventes
            </Link>
          </div>
        </div>

        {sellerListings.length > 0 ? (
          <div className="grid gap-5 lg:grid-cols-3">
            {sellerListings.map((listing) => {
              const stateMeta = getListingStateMeta(listing);

              return (
                <article
                  className="rounded-[24px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]"
                  key={listing.id}
                >
                  <FallbackImage
                    alt={listing.title}
                    imageClassName="h-48 w-full rounded-[20px] object-cover"
                    src={listing.coverPhotoUrl}
                  />

                  <div className="mt-5 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-semibold tracking-[-0.03em] text-[#101820]">
                        {listing.title}
                      </h3>
                      <p className="mt-2 text-sm text-[#667085]">{listing.location}</p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] ${stateMeta.className}`}
                    >
                      {stateMeta.label}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {listing.activeReservationCount > 0 ? (
                      <span className="rounded-full bg-[#F2F4F7] px-3 py-1 text-xs font-semibold text-[#344054]">
                        {listing.activeReservationCount} reservation
                        {listing.activeReservationCount > 1 ? "s" : ""}
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-3 text-sm text-[#667085]">{stateMeta.helper}</p>

                  <div className="mt-5 grid gap-3 rounded-[20px] bg-[#F8FAF9] p-4 text-sm text-[#475467]">
                    <div className="flex items-center justify-between gap-4">
                      <span>Prix vendeur</span>
                      <strong className="text-[#101820]">
                        {formatCurrency(listing.price)}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span>Reservations actives</span>
                      <strong className="text-[#101820]">
                        {listing.activeReservationCount}
                      </strong>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
                      href={`/vendeur/animaux/${listing.id}`}
                    >
                      Voir
                    </Link>
                    <Link
                      className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-2.5 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
                      href={`/vendeur/annonces/${listing.id}/modifier`}
                    >
                      Modifier
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <section className="rounded-[24px] border border-dashed border-[#D0D5DD] bg-white px-6 py-10 text-center shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
            <h3 className="text-2xl font-semibold tracking-[-0.04em] text-[#101820]">
              Vous n&apos;avez pas encore publie d&apos;animal.
            </h3>
            <div className="mt-6 flex justify-center">
              <Link
                className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(11,93,53,0.18)] transition hover:-translate-y-0.5 hover:bg-[#084A2B]"
                href="/vendeur/annonces/nouvelle?openGallery=1"
              >
                Publier mon premier animal
              </Link>
            </div>
          </section>
        )}
      </section>

      <section className="grid gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
              Achats
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#101820]">
              Mes achats
            </h2>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-2.5 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
              href="/dashboard/commandes"
            >
              Voir tout
            </Link>
            <Link
              className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
              href="/catalogue"
            >
              Acheter un animal
            </Link>
          </div>
        </div>

        {buyerOrders.length > 0 ? (
          <>
            <div className="grid gap-4">
              {buyerOrdersPreview.map((order) => (
                <BuyerOrderCard compact key={order.id} order={order} />
              ))}
            </div>

            <div className="flex justify-start">
              <Link
                className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-2.5 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
                href="/dashboard/commandes"
              >
                Voir toutes mes commandes
              </Link>
            </div>
          </>
        ) : (
          <section className="rounded-[24px] border border-dashed border-[#D0D5DD] bg-white px-6 py-10 text-center shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
            <h3 className="text-2xl font-semibold tracking-[-0.04em] text-[#101820]">
              Aucun achat pour l&apos;instant.
            </h3>
            <div className="mt-6 flex justify-center">
              <Link
                className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(11,93,53,0.18)] transition hover:-translate-y-0.5 hover:bg-[#084A2B]"
                href="/catalogue"
              >
                Explorer le catalogue
              </Link>
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
