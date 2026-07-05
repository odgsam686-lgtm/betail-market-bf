import Link from "next/link";

import type { PaymentScheduleEntry } from "@/lib/types";

type PaymentScheduleCalendarProps = {
  title: string;
  emptyMessage: string;
  items: PaymentScheduleEntry[];
};

function getUrgencyClasses(urgency: PaymentScheduleEntry["urgency"]) {
  switch (urgency) {
    case "overdue":
      return "bg-[#FFF5F4] text-[#B42318]";
    case "today":
      return "bg-[#FEE4E2] text-[#B42318]";
    case "tomorrow":
      return "bg-[#FFF4E5] text-[#B54708]";
    case "soon":
      return "bg-[#F4F3FF] text-[#5925DC]";
    case "later":
      return "bg-[#EFF8FF] text-[#175CD3]";
    case "unknown":
    default:
      return "bg-[#F2F4F7] text-[#344054]";
  }
}

function getUrgencyCardClasses(urgency: PaymentScheduleEntry["urgency"]) {
  switch (urgency) {
    case "overdue":
      return "border-[#F04438] bg-[linear-gradient(180deg,#FFF5F4_0%,#FFFFFF_30%)] shadow-[0_18px_45px_rgba(240,68,56,0.10)]";
    case "today":
      return "border-[#F97066] bg-[linear-gradient(180deg,#FFF1F0_0%,#FFFFFF_30%)] shadow-[0_18px_45px_rgba(249,112,102,0.10)]";
    case "tomorrow":
      return "border-[#FDB022] bg-[linear-gradient(180deg,#FFF8EB_0%,#FFFFFF_30%)] shadow-[0_18px_45px_rgba(253,176,34,0.10)]";
    case "soon":
      return "border-[#D9D6FE] bg-[linear-gradient(180deg,#F8F7FF_0%,#FFFFFF_30%)]";
    default:
      return "border-[#E4E7EC] bg-white";
  }
}

function getUrgencyNotice(urgency: PaymentScheduleEntry["urgency"]) {
  switch (urgency) {
    case "overdue":
      return {
        label: "Rappel urgent",
        className: "bg-[#FFF5F4] text-[#B42318]"
      };
    case "today":
      return {
        label: "Notification aujourd'hui",
        className: "bg-[#FEE4E2] text-[#B42318]"
      };
    case "tomorrow":
      return {
        label: "Notification demain",
        className: "bg-[#FFF4E5] text-[#B54708]"
      };
    default:
      return null;
  }
}

export function PaymentScheduleCalendar({
  title,
  emptyMessage,
  items
}: PaymentScheduleCalendarProps) {
  return (
    <section className="grid gap-4">
      <div>
        <h2 className="text-xl font-semibold tracking-[-0.04em] text-[#101820]">
          {title}
        </h2>
      </div>

      {items.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const urgencyNotice = getUrgencyNotice(item.urgency);

            return (
              <Link
                className={`rounded-[20px] border p-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)] transition hover:-translate-y-0.5 hover:border-[#CFE3D5] ${getUrgencyCardClasses(item.urgency)}`}
                href={item.href}
                key={item.id}
              >
                {urgencyNotice ? (
                  <div
                    className={`mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold ${urgencyNotice.className}`}
                  >
                    <span className="inline-flex h-2 w-2 rounded-full bg-current opacity-90" />
                    {urgencyNotice.label}
                  </div>
                ) : null}

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#101820]">{item.title}</p>
                    <p className="mt-1 text-sm text-[#667085]">{item.subtitle}</p>
                  </div>
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getUrgencyClasses(item.urgency)}`}
                  >
                    {item.urgencyLabel}
                  </span>
                </div>

                <div className="mt-4 grid gap-2 rounded-[16px] bg-[#F7F9F8] px-4 py-3 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[#667085]">{item.milestoneLabel}</span>
                    <strong className="text-[#101820]">{item.amount}</strong>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[#667085]">Date</span>
                    <span className="font-medium text-[#101820]">{item.dueLabel}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[18px] border border-dashed border-[#D0D5DD] bg-white px-4 py-6 text-sm text-[#667085] shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
          {emptyMessage}
        </div>
      )}
    </section>
  );
}
