import { getDueDisplayLabel, getPaymentScheduleMeta } from "@/lib/orders/schedule";
import type { SellerInstallmentPayment } from "@/lib/types";

type InstallmentPaymentCardProps = {
  item: SellerInstallmentPayment;
};

export function InstallmentPaymentCard({ item }: InstallmentPaymentCardProps) {
  const dueMeta = getPaymentScheduleMeta({
    dueAt: item.nextDueAt,
    fallbackLabel: item.nextDueDate
  });
  const dueCardClasses =
    dueMeta.urgency === "today"
      ? "border border-[#F97066] bg-[#FFF5F4]"
      : dueMeta.urgency === "tomorrow"
        ? "border border-[#FDB022] bg-[#FFF9F0]"
        : dueMeta.urgency === "overdue"
          ? "border border-[#F04438] bg-[#FFF1F0]"
          : "bg-[#F7F9F8]";
  const reminderLabel =
    dueMeta.urgency === "today"
      ? "Notification aujourd'hui"
      : dueMeta.urgency === "tomorrow"
        ? "Notification demain"
        : dueMeta.urgency === "overdue"
          ? "Rappel urgent"
          : null;
  const reminderLabelClasses =
    dueMeta.urgency === "today" || dueMeta.urgency === "overdue"
      ? "bg-[#FEE4E2] text-[#B42318]"
      : "bg-[#FFF4E5] text-[#B54708]";

  return (
    <article className="rounded-[20px] border border-[#E4E7EC] bg-white p-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#667085]">
            {item.orderRef}
          </p>
          <h3 className="text-base font-semibold tracking-[-0.03em] text-[#101820]">{item.animal}</h3>
          <p className="mt-1 text-sm text-[#667085]">{item.client}</p>
        </div>
        <span className="inline-flex rounded-full bg-[#EAF4FF] px-3 py-1 text-xs font-semibold text-[#175CD3]">
          {item.progress}%
        </span>
      </div>

      <dl className="mt-4 grid gap-3 text-sm">
        <div className="rounded-[14px] bg-[#F7F9F8] px-4 py-3">
          <dt className="text-[#667085]">Montant total</dt>
          <dd className="mt-1 font-semibold text-[#101820]">{item.totalAmount}</dd>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[14px] bg-[#F7F9F8] px-4 py-3">
            <dt className="text-[#667085]">Deja paye</dt>
            <dd className="mt-1 font-semibold text-[#101820]">{item.paidAmount}</dd>
          </div>
          <div className="rounded-[14px] bg-[#F7F9F8] px-4 py-3">
            <dt className="text-[#667085]">Reste</dt>
            <dd className="mt-1 font-semibold text-[#101820]">{item.remainingAmount}</dd>
          </div>
        </div>
        <div className={`rounded-[14px] px-4 py-3 ${dueCardClasses}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-[#667085]">{item.nextMilestoneLabel}</dt>
            {reminderLabel ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${reminderLabelClasses}`}
              >
                <span className="inline-flex h-2 w-2 rounded-full bg-current opacity-90" />
                {reminderLabel}
              </span>
            ) : null}
          </div>
          <dd className="mt-1 font-semibold text-[#101820]">
            {getDueDisplayLabel(item.nextDueAt, item.nextDueDate)}
          </dd>
        </div>
      </dl>

      <div className="mt-4">
        <div className="h-2 overflow-hidden rounded-full bg-[#E4E7EC]">
          <div
            className="h-full rounded-full bg-[#0B5D35]"
            style={{ width: `${item.progress}%` }}
          />
        </div>
      </div>
    </article>
  );
}
