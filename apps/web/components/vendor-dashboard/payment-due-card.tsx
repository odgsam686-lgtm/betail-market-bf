type PaymentDueCardProps = {
  animal: string;
  amount: string;
  dueDate: string;
  status: string;
};

export function PaymentDueCard({
  animal,
  amount,
  dueDate,
  status
}: PaymentDueCardProps) {
  return (
    <article className="rounded-[20px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-[#101820]">{animal}</h3>
          <p className="mt-1 text-sm text-[#667085]">Montant restant</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[#101820]">
            {amount}
          </p>
        </div>
        <span className="inline-flex rounded-full bg-[#FFF4E5] px-3 py-1 text-xs font-semibold text-[#9A6700]">
          {status}
        </span>
      </div>

      <div className="mt-5 rounded-[16px] bg-[#F7F9F8] px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#667085]">
          Echeance
        </p>
        <p className="mt-2 text-sm font-medium text-[#344054]">{dueDate}</p>
      </div>
    </article>
  );
}
