type DangerZoneCardProps = {
  hasPendingDeletionRequest: boolean;
  onDeactivateProfile: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
};

export function DangerZoneCard({
  hasPendingDeletionRequest,
  onDeactivateProfile,
  onDeleteAccount
}: DangerZoneCardProps) {
  return (
    <div className="rounded-[22px] border border-[#F7D7D9] bg-[#FFF7F7] p-5 shadow-[0_18px_45px_rgba(16,24,32,0.03)]">
      <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#B42318]">
        Zone danger
      </p>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#912018]">
        Mettez votre profil en pause ou lancez une demande de suppression.
      </p>

      <div className="mt-4 flex flex-wrap gap-3">
        <form action={onDeactivateProfile}>
          <button
            className="inline-flex items-center justify-center rounded-full border border-[#F04438] px-5 py-3 text-sm font-semibold text-[#B42318] transition hover:bg-[#FFF0F0]"
            type="submit"
          >
            Desactiver le profil vendeur
          </button>
        </form>

        <form action={onDeleteAccount}>
          <button
            className="inline-flex items-center justify-center rounded-full bg-[#F04438] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#D92D20] disabled:cursor-not-allowed disabled:bg-[#F7B3AE]"
            disabled={hasPendingDeletionRequest}
            type="submit"
          >
            {hasPendingDeletionRequest ? "Suppression deja demandee" : "Supprimer le compte"}
          </button>
        </form>
      </div>
    </div>
  );
}
