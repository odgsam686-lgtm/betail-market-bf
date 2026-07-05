type BuyerToggleRowProps = {
  label: string;
  value: boolean;
  helper?: string;
};

export function BuyerToggleRow({
  label,
  value,
  helper
}: BuyerToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[18px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
      <div>
        <p className="text-sm font-semibold text-[#101820]">{label}</p>
        {helper ? <p className="mt-1 text-sm text-[#667085]">{helper}</p> : null}
      </div>
      <span
        className={`inline-flex min-w-[90px] items-center justify-center rounded-full px-3 py-2 text-xs font-semibold ${
          value ? "bg-[#ECFDF3] text-[#067647]" : "bg-[#F2F4F7] text-[#667085]"
        }`}
      >
        {value ? "Active" : "Inactive"}
      </span>
    </div>
  );
}
