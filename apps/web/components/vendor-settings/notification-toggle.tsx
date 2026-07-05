"use client";

type NotificationToggleProps = {
  name?: string;
  label: string;
  description?: string;
  enabled: boolean;
  onChange: (value: boolean) => void;
};

export function NotificationToggle({
  name,
  label,
  description,
  enabled,
  onChange
}: NotificationToggleProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[18px] bg-[#F7F9F8] px-4 py-4">
      {name ? <input checked={enabled} name={name} readOnly type="checkbox" hidden /> : null}
      <div>
        <p className="text-sm font-semibold text-[#101820]">{label}</p>
        {description ? (
          <p className="mt-1 text-sm text-[#667085]">{description}</p>
        ) : null}
      </div>

      <button
        aria-pressed={enabled}
        className={`relative inline-flex h-8 w-14 items-center rounded-full transition ${
          enabled ? "bg-[#0B5D35]" : "bg-[#D0D5DD]"
        }`}
        onClick={() => onChange(!enabled)}
        type="button"
      >
        <span
          className={`inline-block h-6 w-6 rounded-full bg-white shadow-[0_4px_12px_rgba(16,24,32,0.18)] transition ${
            enabled ? "translate-x-7" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}
