type KPIStatCardProps = {
  icon: string;
  label: string;
  value: string;
  iconTone?: string;
};

export function KPIStatCard({
  icon,
  label,
  value,
  iconTone = "bg-[#E9F5EE] text-[#0B5D35]"
}: KPIStatCardProps) {
  return (
    <article className="rounded-[20px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <div
        className={`mb-5 flex h-12 w-12 items-center justify-center rounded-full text-xl ${iconTone}`}
      >
        <span aria-hidden="true">{icon}</span>
      </div>
      <div className="space-y-2">
        <p className="text-[2rem] font-semibold leading-none tracking-[-0.04em] text-[#101820]">
          {value}
        </p>
        <p className="text-sm font-medium text-[#667085]">{label}</p>
      </div>
    </article>
  );
}
