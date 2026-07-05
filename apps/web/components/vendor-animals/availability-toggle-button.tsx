"use client";

import { useFormStatus } from "react-dom";

import { toggleSellerListingAvailabilityAction } from "@/app/vendeur/animaux/actions";
import type { AnimalInventoryStatus } from "@/components/vendor-animals/types";

type AvailabilityToggleButtonProps = {
  activeReservationCount: number;
  canToggleAvailability: boolean;
  listingId: string;
  returnTo: string;
  status: AnimalInventoryStatus;
};

function SubmitButton({
  canToggleAvailability,
  label
}: {
  canToggleAvailability: boolean;
  label: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      className={`inline-flex w-full items-center justify-center rounded-full px-4 py-3 text-sm font-semibold transition ${
        canToggleAvailability
          ? "border border-[#D0D5DD] bg-white text-[#101820] hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
          : "cursor-not-allowed border border-[#E4E7EC] bg-[#F2F4F7] text-[#98A2B3]"
      }`}
      disabled={pending || !canToggleAvailability}
      type="submit"
    >
      {pending ? "Mise a jour..." : label}
    </button>
  );
}

export function AvailabilityToggleButton({
  activeReservationCount,
  canToggleAvailability,
  listingId,
  returnTo,
  status
}: AvailabilityToggleButtonProps) {
  if (status === "sold") {
    return null;
  }

  const label =
    status === "paused"
      ? "Remettre en vente"
      : canToggleAvailability
        ? "Mettre en pause"
        : activeReservationCount > 1
          ? `${activeReservationCount} reservations en cours`
          : "Reservation en cours";
  const nextStatus = status === "paused" ? "published" : "paused";

  return (
    <form action={toggleSellerListingAvailabilityAction}>
      <input name="listingId" type="hidden" value={listingId} />
      <input name="nextStatus" type="hidden" value={nextStatus} />
      <input name="returnTo" type="hidden" value={returnTo} />
      <SubmitButton canToggleAvailability={canToggleAvailability} label={label} />
    </form>
  );
}
