import "server-only";

import { findAppUserByIdentity } from "@/lib/auth/account";
import { getCurrentSession } from "@/lib/auth/session";
import { formatCurrency } from "@/lib/format";
import { getReminderStage, getReminderStageLabel } from "@/lib/orders/schedule";
import { getBuyerOrders, getPendingMilestone } from "@/lib/orders/store";
import { getSupabaseWriteClient } from "@/lib/supabase/server";
import type { DbUserNotificationStateRow } from "@/lib/supabase/types";
import type { BuyerNotificationItem } from "@/lib/types";

async function getCurrentAppUser() {
  const session = await getCurrentSession();

  if (!session) {
    return null;
  }

  return findAppUserByIdentity({
    userId: session.id,
    email: session.email,
    phone: session.phone
  });
}

function buildBuyerNotifications(
  orders: Awaited<ReturnType<typeof getBuyerOrders>>,
  readStateMap: Map<string, boolean>
) {
  const items: BuyerNotificationItem[] = [];

  orders.forEach((order, index) => {
    const nextMilestone = getPendingMilestone(order);
    const reminderStage = getReminderStage(nextMilestone?.dueAt);

    if (nextMilestone) {
      items.push({
        id: reminderStage
          ? `payment-reminder-${reminderStage}-${order.id}`
          : `payment-${order.id}`,
        category: "payment",
        title: reminderStage
          ? `Rappel paiement - ${getReminderStageLabel(reminderStage)}`
          : "Paiement a finaliser",
        message: reminderStage
          ? `${nextMilestone.label} de ${formatCurrency(nextMilestone.amount)} a regler pour ${order.productTitle}.`
          : `${formatCurrency(nextMilestone.amount)} restent a regler pour ${order.productTitle}.`,
        timeLabel: reminderStage
          ? getReminderStageLabel(reminderStage)
          : index === 0
            ? "Aujourd'hui"
            : "Il y a 1 jour",
        state: "unread",
        isImportant: reminderStage ? reminderStage !== "three_days" : index === 0,
        actionLabel: "Voir la commande",
        actionHref: `/dashboard/commandes/${order.id}`
      });
    }

    if (order.orderStatus === "fully_paid") {
      items.push({
        id: `delivery-${order.id}`,
        category: "delivery",
        title: order.sellerReady ? "Commande prete pour remise" : "Paiement termine",
        message: order.sellerReady
          ? `${order.productTitle} est pret. Confirmez la remise une fois l'animal recu.`
          : `${order.productTitle} est paye. Le vendeur prepare maintenant la remise finale.`,
        timeLabel: "Aujourd'hui",
        state: "unread",
        isImportant: true,
        actionLabel: "Voir le detail",
        actionHref: `/dashboard/commandes/${order.id}`
      });
    }

    if (order.orderStatus === "cancelled") {
      items.push({
        id: `cancelled-${order.id}`,
        category: "system",
        title: "Commande annulee",
        message: `${order.productTitle} a ete annulee. L'annonce peut redevenir disponible dans le catalogue.`,
        timeLabel: "Aujourd'hui",
        state: "unread",
        isImportant: false,
        actionLabel: "Voir le detail",
        actionHref: `/dashboard/commandes/${order.id}`
      });
    }

    if (order.orderStatus === "completed") {
      items.push({
        id: `release-${order.id}`,
        category: "delivery",
        title: "Commande terminee",
        message: `${order.productTitle} a ete valide. Les fonds peuvent maintenant etre liberes au vendeur.`,
        timeLabel: "Aujourd'hui",
        state: "read",
        isImportant: false,
        actionLabel: "Voir le detail",
        actionHref: `/dashboard/commandes/${order.id}`
      });
    }

    if (order.orderStatus === "deposit_paid" || order.orderStatus === "partially_paid") {
      items.push({
        id: `order-${order.id}`,
        category: "order",
        title: "Reservation bien enregistree",
        message: `${order.productTitle} est reserve. Zeta suit maintenant votre commande jusqu'a la remise.`,
        timeLabel: "Hier",
        state: "read",
        isImportant: false,
        actionLabel: "Ouvrir la commande",
        actionHref: `/dashboard/commandes/${order.id}`
      });
    }
  });

  items.push({
    id: "system-space-ready",
    category: "system",
    title: "Espace acheteur actif",
    message: "Vos commandes, paiements et notifications sont regroupes au meme endroit.",
    timeLabel: "Cette semaine",
    state: "read",
    isImportant: false,
    actionLabel: "Voir le tableau de bord",
    actionHref: "/dashboard"
  });

  return items.map((item) => ({
    ...item,
    state: readStateMap.get(item.id) ? "read" : item.state
  }));
}

export async function getNotificationReadStateMap(
  userId: string,
  notificationKeys: string[]
) {
  const supabase = getSupabaseWriteClient();

  if (!supabase || notificationKeys.length === 0) {
    return new Map<string, boolean>();
  }

  const { data, error } = await supabase
    .from("user_notification_states")
    .select("*")
    .eq("user_id", userId)
    .in("notification_key", notificationKeys);

  if (error) {
    return new Map<string, boolean>();
  }

  return new Map(
    ((data ?? []) as DbUserNotificationStateRow[]).map((row) => [
      row.notification_key,
      row.is_read
    ])
  );
}

export async function getCurrentNotificationReadStateMap(notificationKeys: string[]) {
  const currentUser = await getCurrentAppUser();

  if (!currentUser) {
    return new Map<string, boolean>();
  }

  return getNotificationReadStateMap(currentUser.id, notificationKeys);
}

export async function getBuyerNotificationsData() {
  const orders = await getBuyerOrders();
  const notificationKeys = [
    ...orders.flatMap((order) => {
      const nextMilestone = getPendingMilestone(order);
      const reminderStage = getReminderStage(nextMilestone?.dueAt);
      const keys = nextMilestone
        ? [
            reminderStage
              ? `payment-reminder-${reminderStage}-${order.id}`
              : `payment-${order.id}`
          ]
        : [];

      if (order.orderStatus === "fully_paid") {
        keys.push(`delivery-${order.id}`);
      }

      if (order.orderStatus === "cancelled") {
        keys.push(`cancelled-${order.id}`);
      }

      if (order.orderStatus === "completed") {
        keys.push(`release-${order.id}`);
      }

      if (order.orderStatus === "deposit_paid" || order.orderStatus === "partially_paid") {
        keys.push(`order-${order.id}`);
      }

      return keys;
    }),
    "system-space-ready"
  ];
  const readStateMap = await getCurrentNotificationReadStateMap(notificationKeys);
  const items = buildBuyerNotifications(orders, readStateMap);

  return {
    items,
    unreadCount: items.filter((item) => item.state === "unread").length,
    importantCount: items.filter((item) => item.isImportant).length,
    actionCount: items.filter(
      (item) => item.state === "unread" || item.isImportant
    ).length
  };
}

export async function markNotificationAsReadForCurrentUser(notificationKey: string) {
  const supabase = getSupabaseWriteClient();
  const currentUser = await getCurrentAppUser();

  if (!supabase || !currentUser || !notificationKey.trim()) {
    return { ok: false as const };
  }

  const { error } = await supabase
    .from("user_notification_states")
    .upsert(
      {
        user_id: currentUser.id,
        notification_key: notificationKey.trim(),
        is_read: true
      },
      {
        onConflict: "user_id,notification_key"
      }
    );

  return { ok: !error };
}

export async function markNotificationsAsReadForCurrentUser(notificationKeys: string[]) {
  const supabase = getSupabaseWriteClient();
  const currentUser = await getCurrentAppUser();
  const uniqueKeys = [...new Set(notificationKeys.map((key) => key.trim()).filter(Boolean))];

  if (!supabase || !currentUser || uniqueKeys.length === 0) {
    return { ok: false as const };
  }

  const payload = uniqueKeys.map((notificationKey) => ({
    user_id: currentUser.id,
    notification_key: notificationKey,
    is_read: true
  }));

  const { error } = await supabase.from("user_notification_states").upsert(payload, {
    onConflict: "user_id,notification_key"
  });

  return { ok: !error };
}
