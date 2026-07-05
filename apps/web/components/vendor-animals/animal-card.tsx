import Link from "next/link";

import { FallbackImage } from "@/components/fallback-image";
import { AvailabilityToggleButton } from "@/components/vendor-animals/availability-toggle-button";
import { AnimalStatusBadge } from "@/components/vendor-animals/animal-status-badge";
import type { AnimalInventoryItem } from "@/components/vendor-animals/types";

type AnimalCardProps = {
  animal: AnimalInventoryItem;
};

export function AnimalCard({ animal }: AnimalCardProps) {
  const isSold = animal.status === "sold";
  const reservationLabel =
    animal.activeReservationCount > 1
      ? `${animal.activeReservationCount} reservations en cours`
      : animal.activeReservationCount === 1
        ? "1 reservation en cours"
        : null;
  const statusHint =
    animal.status === "reserved"
      ? "Cette annonce est deja prise et retiree du catalogue public."
      : animal.status === "paused"
        ? "Cette annonce est en pause et ne peut plus etre reservee tant qu'elle n'est pas remise en vente."
        : animal.criticalFieldsLocked
          ? "Les infos de vente restent bloquees pendant la reservation."
          : null;

  return (
    <article className="overflow-hidden rounded-[24px] border border-[#E4E7EC] bg-white shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <div className="relative h-48 overflow-hidden bg-[#E8F1EC]">
        <FallbackImage
          alt={animal.name}
          imageClassName="h-full w-full object-cover"
          src={animal.photoUrl ?? null}
        />
        <div className="absolute left-4 top-4 inline-flex rounded-full bg-white/92 px-3 py-1 text-xs font-semibold text-[#0B5D35] shadow-[0_8px_20px_rgba(16,24,32,0.08)]">
          {animal.category}
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold tracking-[-0.03em] text-[#101820]">
              {animal.name}
            </h3>
            <p className="mt-1 text-sm text-[#667085]">{animal.location}</p>
            <p className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#0B5D35]">
              {animal.price}
            </p>
            {reservationLabel ? (
              <p className="mt-2 text-sm font-medium text-[#9A6700]">{reservationLabel}</p>
            ) : null}
          </div>
          <AnimalStatusBadge status={animal.status} />
        </div>

        {isSold ? (
          <div className="inline-flex items-center rounded-full bg-[#F2F4F7] px-4 py-2 text-sm font-semibold text-[#475467]">
            {"\u2713"} Vendu
          </div>
        ) : statusHint ? (
          <div className="rounded-[18px] bg-[#F8FAF9] px-4 py-3 text-sm text-[#475467]">
            {statusHint}
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            className="inline-flex w-full items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
            href={`/vendeur/animaux/${animal.id}`}
          >
            Voir
          </Link>
          <Link
            className="inline-flex w-full items-center justify-center rounded-full bg-[#0B5D35] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
            href={`/vendeur/annonces/${animal.id}/modifier`}
          >
            Modifier
          </Link>
        </div>

        {!isSold ? (
          <AvailabilityToggleButton
            activeReservationCount={animal.activeReservationCount}
            canToggleAvailability={animal.canToggleAvailability}
            listingId={animal.id}
            returnTo="/vendeur/animaux"
            status={animal.status}
          />
        ) : null}
      </div>
    </article>
  );
}
