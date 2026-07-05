import Link from "next/link";
import { notFound } from "next/navigation";

import { FallbackImage } from "@/components/fallback-image";
import { AvailabilityToggleButton } from "@/components/vendor-animals/availability-toggle-button";
import { AnimalStatusBadge } from "@/components/vendor-animals/animal-status-badge";
import { SellerFeedbackBanner } from "@/components/vendor-shared/seller-feedback-banner";
import { getSellerInventoryItemById } from "@/lib/sellers/store";

type SellerAnimalDetailPageProps = {
  params: Promise<{
    animalId: string;
  }>;
  searchParams: Promise<{
    listingStatus?: string;
    listingError?: string;
  }>;
};

function getFeedback(query: { listingStatus?: string; listingError?: string }) {
  if (query.listingStatus === "paused") {
    return {
      title: "Annonce mise en pause",
      message:
        "L'annonce a ete retiree du catalogue public. Vous pourrez la remettre en vente quand vous voulez.",
      tone: "success" as const
    };
  }

  if (query.listingStatus === "published") {
    return {
      title: "Annonce remise en vente",
      message: "L'animal est de nouveau visible dans le catalogue public.",
      tone: "success" as const
    };
  }

  if (query.listingError === "locked") {
    return {
      title: "Action bloquee",
      message:
        "Une reservation est deja en cours sur cet animal. Attendez la fin de la commande avant de le retirer ou le remettre en vente.",
      tone: "error" as const
    };
  }

  if (query.listingError === "sold_locked") {
    return {
      title: "Animal deja vendu",
      message: "Cette annonce est deja soldee. Elle ne peut plus etre remise en circulation.",
      tone: "error" as const
    };
  }

  if (query.listingError) {
    return {
      title: "Mise a jour impossible",
      message: "Le changement de disponibilite n'a pas abouti. On peut retenter juste apres.",
      tone: "error" as const
    };
  }

  return null;
}

export default async function SellerAnimalDetailPage({
  params,
  searchParams
}: SellerAnimalDetailPageProps) {
  const { animalId } = await params;
  const query = await searchParams;
  const animal = await getSellerInventoryItemById(animalId);
  const feedback = getFeedback(query);
  const reservationLabel =
    animal?.activeReservationCount && animal.activeReservationCount > 1
      ? `${animal.activeReservationCount} reservations en cours`
      : animal?.activeReservationCount === 1
        ? "1 reservation en cours"
        : null;

  if (!animal) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-[min(980px,calc(100%-32px))] flex-col gap-6 pb-14 pt-6 lg:gap-8">
      {feedback ? (
        <SellerFeedbackBanner
          message={feedback.message}
          title={feedback.title}
          tone={feedback.tone}
        />
      ) : null}

      <section className="overflow-hidden rounded-[24px] border border-[#E4E7EC] bg-white shadow-[0_20px_50px_rgba(16,24,32,0.04)]">
        <div className="grid gap-0 lg:grid-cols-[1.2fr_0.95fr]">
          <div className="relative min-h-[240px] bg-[#E8F1EC] sm:min-h-[280px]">
            <FallbackImage
              alt={animal.name}
              imageClassName="h-full w-full object-cover"
              src={animal.photoUrl ?? null}
            />
            <div className="absolute left-5 top-5 inline-flex rounded-full bg-white/92 px-3 py-1 text-xs font-semibold text-[#0B5D35] shadow-[0_8px_20px_rgba(16,24,32,0.08)]">
              {animal.category}
            </div>
          </div>

          <div className="flex flex-col gap-5 bg-[#F7F9F8] p-5 sm:p-6">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#0B5D35]">
                Detail animal
              </p>
              <h1 className="mt-2.5 text-[2rem] font-semibold tracking-[-0.05em] text-[#101820] sm:text-3xl">
                {animal.name}
              </h1>
              <p className="mt-2 text-lg font-semibold text-[#0B5D35]">{animal.price}</p>
            </div>

            <div className="flex flex-wrap gap-3">
              <AnimalStatusBadge status={animal.status} />
              <span className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#475467]">
                {animal.location}
              </span>
              {reservationLabel ? (
                <span className="inline-flex rounded-full bg-[#FFF4E5] px-3 py-1 text-xs font-semibold text-[#9A6700]">
                  {reservationLabel}
                </span>
              ) : null}
            </div>

            {animal.criticalFieldsLocked ? (
              <div className="rounded-[18px] border border-[#F7D7D9] bg-[#FFF7F7] px-4 py-3 text-sm text-[#912018]">
                Les informations de vente restent verrouillees pendant la reservation active.
              </div>
            ) : animal.status === "paused" ? (
              <div className="rounded-[18px] bg-white px-4 py-3 text-sm text-[#475467]">
                Cette annonce est actuellement en pause et n'apparait plus dans le catalogue.
              </div>
            ) : null}

            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-[16px] bg-white px-4 py-3">
                <dt className="text-[#667085]">Poids</dt>
                <dd className="mt-1 font-semibold text-[#101820]">{animal.weight}</dd>
              </div>
              <div className="rounded-[16px] bg-white px-4 py-3">
                <dt className="text-[#667085]">Age</dt>
                <dd className="mt-1 font-semibold text-[#101820]">{animal.age}</dd>
              </div>
            </dl>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
                href={`/catalogue/${animal.slug}`}
              >
                Voir l'annonce
              </Link>
              <Link
                className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
                href={`/vendeur/annonces/${animal.id}/modifier`}
              >
                Modifier
              </Link>
            </div>

            <AvailabilityToggleButton
              activeReservationCount={animal.activeReservationCount}
              canToggleAvailability={animal.canToggleAvailability}
              listingId={animal.id}
              returnTo={`/vendeur/animaux/${animal.id}`}
              status={animal.status}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
