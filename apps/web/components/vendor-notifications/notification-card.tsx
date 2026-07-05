import Link from "next/link";

import { markNotificationAsReadAction } from "@/app/notifications/actions";
import { NotificationBadge } from "@/components/vendor-notifications/notification-badge";
import type { SellerNotificationItem } from "@/lib/types";

type NotificationCardProps = {
  item: SellerNotificationItem;
};

const iconMap: Record<SellerNotificationItem["category"], string> = {
  order: "\uD83D\uDCE6",
  payment: "\uD83D\uDCB0",
  delivery: "\uD83D\uDE9A",
  animal: "\uD83D\uDC02",
  system: "\u2699"
};

export function NotificationCard({ item }: NotificationCardProps) {
  const borderClass = item.isImportant
    ? "border-l-[#B42318]"
    : item.state === "unread"
      ? "border-l-[#0B5D35]"
      : "border-l-[#D0D5DD]";

  const cardToneClass =
    item.state === "read" && !item.isImportant ? "bg-[#FCFDFC]" : "bg-white";

  return (
    <article
      className={`rounded-[20px] border border-[#E4E7EC] border-l-4 ${borderClass} ${cardToneClass} p-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)] transition hover:-translate-y-0.5 hover:shadow-[0_22px_50px_rgba(16,24,32,0.06)]`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[18px] bg-[#F4F7F5] text-lg">
            {iconMap[item.category]}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <NotificationBadge value={item.category} variant="category" />
              {item.isImportant ? (
                <NotificationBadge value="important" variant="attention" />
              ) : (
                <NotificationBadge value={item.state} variant="state" />
              )}
            </div>

            <h3 className="mt-2.5 text-base font-semibold text-[#101820]">
              {item.title}
            </h3>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#667085]">
              {item.message}
            </p>
            <p className="mt-2 text-xs font-medium uppercase tracking-[0.08em] text-[#98A2B3]">
              {item.timeLabel}
            </p>
          </div>
        </div>

        <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:justify-end">
          {item.state === "unread" ? (
            <form action={markNotificationAsReadAction}>
              <input name="redirect_path" type="hidden" value="/vendeur/notifications" />
              <input name="notification_key" type="hidden" value={item.id} />
              <button
                className="inline-flex w-full items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-2.5 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] sm:w-auto"
                type="submit"
              >
                Marquer comme lu
              </button>
            </form>
          ) : null}

          {item.actionLabel && item.actionHref ? (
            <Link
              className="inline-flex w-full items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-2.5 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] sm:w-auto"
              href={item.actionHref}
            >
              {item.actionLabel}
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}
