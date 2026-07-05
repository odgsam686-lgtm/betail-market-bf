type NotificationStatsCardProps = {
  label: string;
  value: string;
  accentClass: string;
};

export function NotificationStatsCard({
  label,
  value,
  accentClass
}: NotificationStatsCardProps) {
  return (
    <article className="rounded-[18px] border border-[#E4E7EC] bg-white p-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <div className={`mb-3 h-2.5 w-14 rounded-full ${accentClass}`} />
      <p className="text-[1.85rem] font-semibold leading-none tracking-[-0.04em] text-[#101820]">
        {value}
      </p>
      <p className="mt-1.5 text-sm font-medium text-[#667085]">{label}</p>
    </article>
  );
}
