import Link from "next/link";

import { markAllNotificationsAsReadAction } from "@/app/notifications/actions";
import { BuyerMetricCard } from "@/components/buyer-shared/buyer-metric-card";
import { BuyerNotificationCard } from "@/components/buyer-shared/buyer-notification-card";
import { BuyerPageHero } from "@/components/buyer-shared/buyer-page-hero";
import { getBuyerNotificationsData } from "@/lib/notifications/store";

export default async function BuyerNotificationsPage() {
  const { items, unreadCount, importantCount, actionCount } =
    await getBuyerNotificationsData();

  const stats = [
    {
      label: "Non lues",
      value: String(unreadCount),
      helper: unreadCount > 0 ? "Alertes a consulter" : "Aucune alerte en attente"
    },
    {
      label: "Importantes",
      value: String(importantCount),
      helper: importantCount > 0 ? "Demandent votre attention" : "Aucune urgence"
    },
    {
      label: "A traiter",
      value: String(actionCount),
      helper: "Paiements, remises ou suivis a verifier"
    }
  ] as const;

  return (
    <main className="mx-auto flex w-[min(1240px,calc(100%-32px))] flex-col gap-10 pb-16 pt-6 lg:gap-12">
      <BuyerPageHero
        action={
          <div className="flex flex-wrap gap-3">
            <form action={markAllNotificationsAsReadAction}>
              <input name="redirect_path" type="hidden" value="/dashboard/notifications" />
              <input
                name="notification_keys"
                type="hidden"
                value={items.map((item) => item.id).join(",")}
              />
              <button
                className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
                type="submit"
              >
                Tout marquer comme lu
              </button>
            </form>

            <Link
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] bg-white px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
              href="/dashboard"
            >
              Retour au tableau de bord
            </Link>
          </div>
        }
        description="Toutes les alertes utiles de votre commande sont regroupees ici, sans bruit inutile."
        title="Notifications acheteur"
      />

      <section className="grid gap-5 md:grid-cols-3">
        {stats.map((stat) => (
          <BuyerMetricCard
            helper={stat.helper}
            key={stat.label}
            label={stat.label}
            value={stat.value}
          />
        ))}
      </section>

      <section className="grid gap-5">
        {items.map((item) => (
          <BuyerNotificationCard item={item} key={item.id} />
        ))}
      </section>
    </main>
  );
}
