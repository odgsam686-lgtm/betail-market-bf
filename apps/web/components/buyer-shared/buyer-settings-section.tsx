import type { ReactNode } from "react";

type BuyerSettingsSectionProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export function BuyerSettingsSection({
  title,
  description,
  children
}: BuyerSettingsSectionProps) {
  return (
    <section className="rounded-[24px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <div className="border-b border-[#EAECF0] pb-5">
        <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
          {title}
        </p>
        <p className="mt-2 text-sm leading-6 text-[#667085]">{description}</p>
      </div>

      <div className="mt-6">{children}</div>
    </section>
  );
}
