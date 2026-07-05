type BuyerMetricCardProps = {
  label: string;
  value: string;
  helper?: string;
};

export function BuyerMetricCard({
  label,
  value,
  helper
}: BuyerMetricCardProps) {
  return (
    <article className="rounded-[18px] border border-[#E4E7EC] bg-white p-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <p className="text-sm font-medium text-[#667085]">{label}</p>
      <p className="mt-2.5 text-[1.85rem] font-semibold tracking-[-0.05em] text-[#101820]">
        {value}
      </p>
      {helper ? <p className="mt-1.5 text-sm text-[#667085]">{helper}</p> : null}
    </article>
  );
}
