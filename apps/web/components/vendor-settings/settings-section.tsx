import type { ReactNode } from "react";

type SettingsSectionProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
};

export function SettingsSection({
  title,
  description,
  action,
  children
}: SettingsSectionProps) {
  return (
    <section className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)] sm:p-6">
      <div className="flex flex-col gap-3 border-b border-[#EAECF0] pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.03em] text-[#101820]">
            {title}
          </h2>
          {description ? (
            <p className="mt-1.5 text-sm text-[#667085]">{description}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>

      <div className="mt-4">{children}</div>
    </section>
  );
}
