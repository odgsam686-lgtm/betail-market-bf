type PerformanceCardProps = {
  icon: string;
  label: string;
  value: string;
};

export function PerformanceCard({
  icon,
  label,
  value
}: PerformanceCardProps) {
  return (
    <article className="rounded-[20px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF8F2] text-lg text-[#0B5D35]">
        <span aria-hidden="true">{icon}</span>
      </div>
      <p className="text-sm font-medium text-[#667085]">{label}</p>
      <p className="mt-2 text-[1.75rem] font-semibold leading-none tracking-[-0.03em] text-[#101820]">
        {value}
      </p>
    </article>
  );
}
