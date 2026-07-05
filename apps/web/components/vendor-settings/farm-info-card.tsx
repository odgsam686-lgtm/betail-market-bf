"use client";

import { useMemo, useState } from "react";

import { saveSellerFarmInfoAction } from "@/app/vendeur/parametres/actions";

type FarmInfoCardProps = {
  defaultFarmName: string;
  defaultLocation: string;
  defaultDescription: string;
  defaultLivestockTypes: string[];
};

const livestockOptions = ["Bovins", "Ovins", "Caprins"] as const;

export function FarmInfoCard({
  defaultFarmName,
  defaultLocation,
  defaultDescription,
  defaultLivestockTypes
}: FarmInfoCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<string[]>(
    defaultLivestockTypes.length > 0 ? defaultLivestockTypes : ["Bovins", "Ovins", "Caprins"]
  );

  const summary = useMemo(
    () => (selectedTypes.length > 0 ? selectedTypes.join(", ") : "Types non renseignes"),
    [selectedTypes]
  );

  function toggleType(type: string) {
    setSelectedTypes((current) =>
      current.includes(type)
        ? current.filter((item) => item !== type)
        : [...current, type]
    );
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3.5">
          <p className="text-sm text-[#667085]">Nom de la ferme</p>
          <p className="mt-1 text-sm font-semibold text-[#101820]">{defaultFarmName}</p>
        </div>
        <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3.5">
          <p className="text-sm text-[#667085]">Localisation</p>
          <p className="mt-1 text-sm font-semibold text-[#101820]">{defaultLocation}</p>
        </div>
        <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3.5">
          <p className="text-sm text-[#667085]">Type d'elevage</p>
          <p className="mt-1 text-sm font-semibold text-[#101820]">{summary}</p>
        </div>
      </div>

      <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3.5">
        <p className="text-sm text-[#667085]">Description courte</p>
        <p className="mt-2 text-sm leading-6 text-[#344054]">{defaultDescription}</p>
      </div>

      <div className="flex justify-end">
        <button
          className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
          onClick={() => setIsEditing((current) => !current)}
          type="button"
        >
          {isEditing ? "Refermer" : "Modifier la ferme"}
        </button>
      </div>

      {isEditing ? (
        <form action={saveSellerFarmInfoAction} className="grid gap-4 rounded-[20px] border border-[#E4E7EC] bg-[#FCFDFC] p-4">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium text-[#344054]">
              <span>Nom de la ferme</span>
              <input
                className="rounded-[18px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
                defaultValue={defaultFarmName}
                name="farm_name"
                required
                type="text"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium text-[#344054]">
              <span>Localisation</span>
              <input
                className="rounded-[18px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
                defaultValue={defaultLocation}
                name="farm_location"
                required
                type="text"
              />
            </label>
          </div>

          <div>
            <p className="text-sm font-medium text-[#344054]">Type d'elevage</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {livestockOptions.map((option) => {
                const isActive = selectedTypes.includes(option);

                return (
                  <button
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                      isActive
                        ? "bg-[#0B5D35] text-white shadow-[0_10px_24px_rgba(11,93,53,0.16)]"
                        : "bg-[#F7F9F8] text-[#667085] hover:bg-[#EEF4F0] hover:text-[#101820]"
                    }`}
                    key={option}
                    onClick={() => toggleType(option)}
                    type="button"
                  >
                    {option}
                  </button>
                );
              })}
            </div>
            {selectedTypes.map((type) => (
              <input key={type} name="livestock_types" type="hidden" value={type} />
            ))}
          </div>

          <label className="grid gap-2 text-sm font-medium text-[#344054]">
            <span>Description courte</span>
            <textarea
              className="min-h-[132px] rounded-[18px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
              defaultValue={defaultDescription}
              name="farm_description"
              required
            />
          </label>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-white"
              onClick={() => setIsEditing(false)}
              type="button"
            >
              Annuler
            </button>
            <button
              className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
              type="submit"
            >
              Enregistrer
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
