type SecuritySettingsCardProps = {
  isPhoneVerified: boolean;
  onVerifyPhone: () => Promise<void>;
  onSignOutEverywhere: () => Promise<void>;
};

export function SecuritySettingsCard({
  isPhoneVerified,
  onVerifyPhone,
  onSignOutEverywhere
}: SecuritySettingsCardProps) {
  return (
    <div className="space-y-3">
      <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#101820]">Changer le mot de passe</p>
            <p className="mt-1 text-sm text-[#667085]">Disponible avec l'authentification definitive.</p>
          </div>
          <span className="inline-flex rounded-full bg-[#F2F4F7] px-3 py-1 text-xs font-semibold text-[#475467]">
            Bientot disponible
          </span>
        </div>
      </div>

      <form action={onVerifyPhone} className="rounded-[16px] bg-[#F7F9F8] px-4 py-3.5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#101820]">Verification du numero</p>
            <p className="mt-1 text-sm text-[#667085]">Confirmez le numero utilise pour vos paiements et commandes.</p>
          </div>
          {isPhoneVerified ? (
            <span className="inline-flex rounded-full bg-[#EAF7EF] px-3 py-1 text-xs font-semibold text-[#0B5D35]">
              Numero verifie
            </span>
          ) : (
            <button
              className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
              type="submit"
            >
              Verifier maintenant
            </button>
          )}
        </div>
      </form>

      <form action={onSignOutEverywhere} className="rounded-[16px] bg-[#F7F9F8] px-4 py-3.5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#101820]">
              Deconnexion de tous les appareils
            </p>
            <p className="mt-1 text-sm text-[#667085]">Ferme les autres sessions encore actives.</p>
          </div>
          <button
            className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-white"
            type="submit"
          >
            Deconnecter partout
          </button>
        </div>
      </form>
    </div>
  );
}
