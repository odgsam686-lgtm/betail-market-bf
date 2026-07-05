import Link from "next/link";

import { markNotificationAsReadAction } from "@/app/notifications/actions";
import type { BuyerNotificationItem } from "@/lib/types";

import { BuyerNotificationBadge } from "./buyer-notification-badge";

type BuyerNotificationCardProps = {
  item: BuyerNotificationItem;
};

export function BuyerNotificationCard({
  item
}: BuyerNotificationCardProps) {
  return (
    <article
      className={`rounded-[24px] border bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)] ${
        item.isImportant
          ? "border-l-[6px] border-l-[#F04438]"
          : item.state === "unread"
            ? "border-l-[6px] border-l-[#0B5D35]"
            : "border-[#E4E7EC]"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <BuyerNotificationBadge category={item.category} />
            {item.isImportant ? (
              <BuyerNotificationBadge category={item.category} important />
            ) : null}
            <span className="text-xs font-medium text-[#667085]">{item.timeLabel}</span>
          </div>

          <h2 className="mt-4 text-xl font-semibold tracking-[-0.03em] text-[#101820]">
            {item.title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#667085]">{item.message}</p>
        </div>

        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
            item.state === "unread"
              ? "bg-[#F4FBF6] text-[#0B5D35]"
              : "bg-[#F2F4F7] text-[#667085]"
          }`}
        >
          {item.state === "unread" ? "Non lue" : "Lue"}
        </span>
      </div>

      {item.actionLabel && item.actionHref ? (
        <div className="mt-5 flex flex-wrap gap-2">
          {item.state === "unread" ? (
            <form action={markNotificationAsReadAction}>
              <input name="redirect_path" type="hidden" value="/dashboard/notifications" />
              <input name="notification_key" type="hidden" value={item.id} />
              <button
                className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-2 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
                type="submit"
              >
                Marquer comme lu
              </button>
            </form>
          ) : null}

          <Link
            className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-2 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
            href={item.actionHref}
          >
            {item.actionLabel}
          </Link>
        </div>
      ) : null}
    </article>
  );
}
