"use client";

import { useEffect, useState, type ChangeEvent } from "react";

import { saveSellerProfileAction } from "@/app/vendeur/parametres/actions";
import { SellerAvatar } from "@/components/seller-avatar";

type ProfileSettingsCardProps = {
  sellerName: string;
  avatarUrl: string | null;
  phone: string;
  city: string;
  verificationLabel: string;
};

export function ProfileSettingsCard({
  sellerName,
  avatarUrl,
  phone,
  city,
  verificationLabel
}: ProfileSettingsCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(avatarUrl);

  useEffect(() => {
    setAvatarPreviewUrl(avatarUrl);
  }, [avatarUrl]);

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

  function handleCloseEditor() {
    setAvatarPreviewUrl(avatarUrl);
    setIsEditing(false);
  }

  function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const nextFile = event.target.files?.[0];

    if (!nextFile) {
      setAvatarPreviewUrl(avatarUrl);
      return;
    }

    setAvatarPreviewUrl((current) => {
      if (current?.startsWith("blob:")) {
        URL.revokeObjectURL(current);
      }

      return URL.createObjectURL(nextFile);
    });
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center">
        <SellerAvatar name={sellerName} size="lg" src={avatarPreviewUrl} />

        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                Profil vendeur
              </p>
              <h3 className="mt-1.5 text-xl font-semibold tracking-[-0.04em] text-[#101820]">
                {sellerName}
              </h3>
            </div>

            <div className="flex flex-wrap gap-3">
              <span className="inline-flex rounded-full bg-[#EAF7EF] px-3 py-1 text-xs font-semibold text-[#0B5D35]">
                {verificationLabel}
              </span>
              <span className="inline-flex rounded-full bg-[#F2F4F7] px-3 py-1 text-xs font-semibold text-[#475467]">
                {city}
              </span>
            </div>

            <dl className="grid gap-3 text-sm text-[#667085] sm:grid-cols-2">
              <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
                <dt>Telephone</dt>
                <dd className="mt-1 font-semibold text-[#101820]">{phone}</dd>
              </div>
              <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
                <dt>Ville</dt>
                <dd className="mt-1 font-semibold text-[#101820]">{city}</dd>
              </div>
            </dl>
          </div>

          <button
            className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
            onClick={() => setIsEditing((current) => !current)}
            type="button"
          >
            {isEditing ? "Refermer" : "Modifier le profil"}
          </button>
        </div>
      </div>

      {isEditing ? (
        <form
          action={saveSellerProfileAction}
          className="grid gap-4 rounded-[20px] border border-[#E4E7EC] bg-[#FCFDFC] p-4"
          encType="multipart/form-data"
        >
          <div className="grid gap-3 rounded-[18px] bg-white px-4 py-4 md:grid-cols-[auto_minmax(0,1fr)] md:items-center">
            <SellerAvatar name={sellerName} size="lg" src={avatarPreviewUrl} />

            <label className="grid gap-2 text-sm font-medium text-[#344054]">
              <span>Photo de profil</span>
              <input
                accept="image/*"
                className="rounded-[16px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#344054] outline-none transition file:mr-3 file:rounded-full file:border-0 file:bg-[#0B5D35] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
                name="avatar_file"
                onChange={handleAvatarChange}
                type="file"
              />
              <span className="text-xs font-normal text-[#667085]">
                Ajoutez une photo claire du vendeur pour le profil et la navigation.
              </span>
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="grid gap-2 text-sm font-medium text-[#344054]">
              <span>Nom vendeur</span>
              <input
                className="rounded-[18px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
                defaultValue={sellerName}
                name="seller_name"
                required
                type="text"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium text-[#344054]">
              <span>Telephone</span>
              <input
                className="rounded-[18px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
                defaultValue={phone}
                name="phone"
                required
                type="tel"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium text-[#344054]">
              <span>Ville</span>
              <input
                className="rounded-[18px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
                defaultValue={city}
                name="city"
                required
                type="text"
              />
            </label>
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-white"
              onClick={handleCloseEditor}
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
