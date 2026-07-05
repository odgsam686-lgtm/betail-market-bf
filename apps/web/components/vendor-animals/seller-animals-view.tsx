"use client";

import { useEffect, useMemo, useState } from "react";

import { AddAnimalButton } from "@/components/vendor-animals/add-animal-button";
import { AnimalCard } from "@/components/vendor-animals/animal-card";
import { AnimalFilters } from "@/components/vendor-animals/animal-filters";
import { AnimalStatsCard } from "@/components/vendor-animals/animal-stats-card";
import { SellerFeedbackBanner } from "@/components/vendor-shared/seller-feedback-banner";
import { SellerPageHero } from "@/components/vendor-shared/seller-page-hero";
import type {
  AnimalInventoryCategory,
  AnimalInventoryItem,
  AnimalInventoryStatus
} from "@/components/vendor-animals/types";

type SellerAnimalsViewProps = {
  items: AnimalInventoryItem[];
  activeCount: number;
  reservedCount: number;
  soldCount: number;
  savedMode?: "created" | "updated";
  listingError?: string;
  listingStatus?: string;
};

type StatusFilter = "all" | AnimalInventoryStatus;
type CategoryFilter = "all" | AnimalInventoryCategory;

const SELLER_ANIMAL_FALLBACK_IMAGE = "/images/mock/zeta-livestock-hero.png";

function buildAnimalPhoto(seed: string, bgStart: string, bgEnd: string) {
  void seed;
  void bgStart;
  void bgEnd;

  return SELLER_ANIMAL_FALLBACK_IMAGE;
}

function getFallbackPhoto(category: AnimalInventoryCategory, name: string) {
  switch (category) {
    case "Ovins":
      return buildAnimalPhoto(name, "#C6B394", "#EFE4C9");
    case "Caprins":
      return buildAnimalPhoto(name, "#C9D6BE", "#EFE7C2");
    case "Volailles":
      return buildAnimalPhoto(name, "#E0B477", "#F5E4C8");
    case "Bovins":
    default:
      return buildAnimalPhoto(name, "#99BEA5", "#E7D79B");
  }
}

export function SellerAnimalsView({
  items,
  activeCount,
  reservedCount,
  soldCount,
  savedMode,
  listingError,
  listingStatus
}: SellerAnimalsViewProps) {
  const [searchValue, setSearchValue] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [showToast, setShowToast] = useState(Boolean(savedMode));

  const filteredAnimals = useMemo(() => {
    const normalizedSearch = searchValue.trim().toLowerCase();

    return items.filter((animal) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        animal.name.toLowerCase().includes(normalizedSearch) ||
        animal.location.toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "all" || animal.status === statusFilter;

      const matchesCategory =
        categoryFilter === "all" || animal.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [categoryFilter, items, searchValue, statusFilter]);

  const stats = [
    { label: "Animaux actifs", value: String(activeCount), accentClass: "bg-[#0B5D35]" },
    { label: "Reserves", value: String(reservedCount), accentClass: "bg-[#F79009]" },
    { label: "Vendus", value: String(soldCount), accentClass: "bg-[#98A2B3]" }
  ] as const;

  const hydratedAnimals = filteredAnimals.map((animal) => ({
    ...animal,
    photoUrl: animal.photoUrl ?? getFallbackPhoto(animal.category, animal.name)
  }));

  const saveMessage =
    savedMode === "created"
      ? "Votre nouvel animal a bien ete publie. Il apparait maintenant dans votre catalogue vendeur."
      : savedMode === "updated"
        ? "Les informations de l'animal ont ete mises a jour avec succes."
        : null;
  const availabilityFeedback = useMemo(() => {
    if (listingStatus === "paused") {
      return {
        title: "Annonce mise en pause",
        message:
          "L'annonce a ete retiree du catalogue public. Vous pourrez la remettre en vente plus tard.",
        tone: "success" as const
      };
    }

    if (listingStatus === "published") {
      return {
        title: "Annonce remise en vente",
        message: "L'animal est de nouveau visible dans le catalogue public.",
        tone: "success" as const
      };
    }

    if (listingError === "locked") {
      return {
        title: "Action bloquee",
        message:
          "Une reservation est deja en cours sur cet animal. Attendez la fin ou l'annulation de la commande.",
        tone: "error" as const
      };
    }

    if (listingError === "sold_locked") {
      return {
        title: "Animal deja vendu",
        message: "Cette annonce est deja soldee. Elle ne peut plus etre remise en circulation.",
        tone: "error" as const
      };
    }

    if (listingError) {
      return {
        title: "Mise a jour impossible",
        message:
          "Le changement de disponibilite n'a pas abouti. On peut retenter juste apres.",
        tone: "error" as const
      };
    }

    return null;
  }, [listingError, listingStatus]);

  useEffect(() => {
    if (!savedMode && !availabilityFeedback) {
      setShowToast(false);
      return;
    }

    setShowToast(true);
    const timeout = window.setTimeout(() => {
      setShowToast(false);
    }, 4200);

    return () => window.clearTimeout(timeout);
  }, [availabilityFeedback, savedMode]);

  return (
    <main className="mx-auto flex w-[min(1240px,calc(100%-32px))] flex-col gap-10 pb-16 pt-6 lg:gap-12">
      {(saveMessage || availabilityFeedback) && showToast ? (
        <div className="pointer-events-none fixed right-4 top-4 z-[140] w-[min(380px,calc(100%-32px))]">
          <div className="pointer-events-auto rounded-[22px] border border-[#CFE3D5] bg-white px-5 py-4 shadow-[0_24px_60px_rgba(16,24,32,0.14)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p
                  className={`text-sm font-semibold ${
                    availabilityFeedback?.tone === "error" ? "text-[#B42318]" : "text-[#0B5D35]"
                  }`}
                >
                  {availabilityFeedback?.title ?? "Publication reussie"}
                </p>
                <p className="mt-1 text-sm leading-6 text-[#667085]">
                  {availabilityFeedback?.message ?? saveMessage}
                </p>
              </div>
              <button
                aria-label="Fermer la notification"
                className="rounded-full px-2 py-1 text-sm font-semibold text-[#667085] transition hover:bg-[#F2F4F7] hover:text-[#101820]"
                onClick={() => setShowToast(false)}
                type="button"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <SellerPageHero
        action={<AddAnimalButton fullWidth />}
        description="Gerez vos animaux publies sur Zeta Betail."
        title="Mes animaux"
      >
        {availabilityFeedback ? (
          <SellerFeedbackBanner
            message={availabilityFeedback.message}
            title={availabilityFeedback.title}
            tone={availabilityFeedback.tone}
          />
        ) : saveMessage ? (
          <SellerFeedbackBanner
            message={saveMessage}
            title="Publication reussie"
            tone="success"
          />
        ) : null}
      </SellerPageHero>

      <section className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <AnimalStatsCard
            accentClass={stat.accentClass}
            key={stat.label}
            label={stat.label}
            value={stat.value}
          />
        ))}
      </section>

      <AnimalFilters
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        onSearchChange={setSearchValue}
        onStatusFilterChange={setStatusFilter}
        searchValue={searchValue}
        statusFilter={statusFilter}
      />

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.04em] text-[#101820]">
              Liste des animaux
            </h2>
            <p className="mt-2 text-sm text-[#667085]">
              {filteredAnimals.length} animal{filteredAnimals.length > 1 ? "aux" : ""} visible
              {filteredAnimals.length > 1 ? "s" : ""} dans votre elevage.
            </p>
          </div>
        </div>

        {hydratedAnimals.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {hydratedAnimals.map((animal) => (
              <AnimalCard animal={animal} key={animal.id} />
            ))}
          </div>
        ) : (
          <div className="rounded-[24px] border border-dashed border-[#D0D5DD] bg-white px-6 py-12 text-center shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
            <h3 className="text-xl font-semibold text-[#101820]">
              Aucun animal ne correspond a vos filtres
            </h3>
            <p className="mt-3 text-sm text-[#667085]">
              Changez les filtres ou publiez un nouvel animal pour enrichir votre catalogue.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
