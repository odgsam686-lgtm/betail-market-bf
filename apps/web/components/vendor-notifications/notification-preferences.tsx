import type { SellerNotificationPreferencesData } from "@/lib/types";

type NotificationPreferencesProps = {
  preferences: SellerNotificationPreferencesData;
};

function PreferenceRow({
  label,
  enabled
}: {
  label: string;
  enabled: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[18px] bg-[#F7F9F8] px-4 py-3">
      <span className="text-sm font-medium text-[#344054]">{label}</span>
      <span
        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
          enabled
            ? "bg-[#EAF7EF] text-[#0B5D35]"
            : "bg-[#F2F4F7] text-[#667085]"
        }`}
      >
        {enabled ? "Activees" : "Desactivees"}
      </span>
    </div>
  );
}

export function NotificationPreferences({
  preferences
}: NotificationPreferencesProps) {
  return (
    <section className="rounded-[24px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
        Preferences de notifications
      </p>
      <div className="mt-5 space-y-3">
        <PreferenceRow
          enabled={preferences.orderNotificationsEnabled}
          label="Notifications commandes"
        />
        <PreferenceRow
          enabled={preferences.paymentNotificationsEnabled}
          label="Notifications paiements"
        />
        <PreferenceRow
          enabled={preferences.deliveryNotificationsEnabled}
          label="Notifications livraisons"
        />
      </div>

      <button
        className="mt-5 inline-flex w-full items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
        type="button"
      >
        Modifier les preferences
      </button>
    </section>
  );
}
