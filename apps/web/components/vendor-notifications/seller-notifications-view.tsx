"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { markAllNotificationsAsReadAction } from "@/app/notifications/actions";
import { NotificationCard } from "@/components/vendor-notifications/notification-card";
import { NotificationFilters } from "@/components/vendor-notifications/notification-filters";
import { NotificationStatsCard } from "@/components/vendor-notifications/notification-stats-card";
import { SellerPageHero } from "@/components/vendor-shared/seller-page-hero";
import type {
  SellerNotificationItem,
  SellerNotificationsData
} from "@/lib/types";

type NotificationFilterValue =
  | "all"
  | "unread"
  | "order"
  | "payment"
  | "delivery"
  | "system";

type SellerNotificationsViewProps = Omit<SellerNotificationsData, "unreadCount">;

function getFilteredNotifications(
  notifications: SellerNotificationItem[],
  filter: NotificationFilterValue
) {
  if (filter === "all") {
    return notifications;
  }

  if (filter === "unread") {
    return notifications.filter((item) => item.state === "unread");
  }

  if (filter === "order") {
    return notifications.filter(
      (item) => item.category === "order" || item.category === "animal"
    );
  }

  return notifications.filter((item) => item.category === filter);
}

export function SellerNotificationsView({
  todayCount,
  importantCount,
  items,
  preferences
}: SellerNotificationsViewProps) {
  const [activeFilter, setActiveFilter] = useState<NotificationFilterValue>("all");

  const filteredNotifications = useMemo(
    () => getFilteredNotifications(items, activeFilter),
    [activeFilter, items]
  );

  const currentUnreadCount = useMemo(
    () => items.filter((item) => item.state === "unread").length,
    [items]
  );

  const stats = [
    {
      label: "Non lues",
      value: String(currentUnreadCount),
      accentClass: "bg-[#0B5D35]"
    },
    {
      label: "Aujourd'hui",
      value: String(todayCount),
      accentClass: "bg-[#175CD3]"
    },
    {
      label: "Importantes",
      value: String(importantCount),
      accentClass: "bg-[#B42318]"
    }
  ] as const;

  return (
    <main className="mx-auto flex w-[min(1240px,calc(100%-32px))] flex-col gap-8 pb-14 pt-6 lg:gap-10">
      <SellerPageHero
        action={
          <form action={markAllNotificationsAsReadAction}>
            <input name="redirect_path" type="hidden" value="/vendeur/notifications" />
            <input
              name="notification_keys"
              type="hidden"
              value={items.map((item) => item.id).join(",")}
            />
            <button
              className="inline-flex w-full items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(11,93,53,0.18)] transition hover:bg-[#084A2B] sm:w-auto"
              type="submit"
            >
              Tout marquer comme lu
            </button>
          </form>
        }
        description="Suivez les alertes importantes de votre activite."
        title="Notifications"
      />

      <section className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <NotificationStatsCard
            accentClass={stat.accentClass}
            key={stat.label}
            label={stat.label}
            value={stat.value}
          />
        ))}
      </section>

      <NotificationFilters
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
      />

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.95fr)]">
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.04em] text-[#101820]">
              Liste des notifications
            </h2>
            <p className="mt-1.5 text-sm text-[#667085]">
              {filteredNotifications.length} alerte
              {filteredNotifications.length > 1 ? "s" : ""} visible
              {filteredNotifications.length > 1 ? "s" : ""} pour le suivi de votre activite.
            </p>
          </div>

          {filteredNotifications.length > 0 ? (
            <div className="grid gap-4">
              {filteredNotifications.map((item) => (
                <NotificationCard item={item} key={item.id} />
              ))}
            </div>
          ) : (
            <div className="rounded-[22px] border border-dashed border-[#D0D5DD] bg-white px-6 py-8 text-center shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
              <h3 className="text-lg font-semibold text-[#101820]">
                Aucune notification pour ce filtre
              </h3>
              <p className="mt-2 text-sm text-[#667085]">
                Changez le filtre pour revoir toutes les alertes importantes.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <section className="rounded-[22px] border border-[#E4E7EC] bg-white p-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
              Preferences
            </p>

            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between gap-4 rounded-[16px] bg-[#F7F9F8] px-4 py-3">
                <span className="text-sm font-medium text-[#344054]">Commandes recues</span>
                <span className="inline-flex rounded-full bg-[#EAF7EF] px-3 py-1 text-xs font-semibold text-[#0B5D35]">
                  {preferences.orderNotificationsEnabled ? "Activees" : "Desactivees"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-[16px] bg-[#F7F9F8] px-4 py-3">
                <span className="text-sm font-medium text-[#344054]">Paiements</span>
                <span className="inline-flex rounded-full bg-[#EAF7EF] px-3 py-1 text-xs font-semibold text-[#0B5D35]">
                  {preferences.paymentNotificationsEnabled ? "Activees" : "Desactivees"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-[16px] bg-[#F7F9F8] px-4 py-3">
                <span className="text-sm font-medium text-[#344054]">Livraisons</span>
                <span className="inline-flex rounded-full bg-[#EAF7EF] px-3 py-1 text-xs font-semibold text-[#0B5D35]">
                  {preferences.deliveryNotificationsEnabled ? "Activees" : "Desactivees"}
                </span>
              </div>
            </div>

            <Link
              className="mt-4 inline-flex w-full items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
              href="/vendeur/parametres"
            >
              Ouvrir Parametres
            </Link>
          </section>
        </div>
      </section>
    </main>
  );
}
