import "server-only";

import { getReminderStage } from "@/lib/orders/schedule";
import {
  dispatchReminderToChannel,
  getPreferredReminderChannels,
  type ReminderOrderContext,
  type ReminderRecipient
} from "@/lib/reminders/outbound";
import { getSupabaseWriteClient } from "@/lib/supabase/server";
import type {
  DbAppUserRow,
  DbOrderMilestoneRow,
  DbOrderRow,
  DbPaymentReminderDispatchRow,
  DbProductRow,
  DbSellerNotificationPreferencesRow
} from "@/lib/supabase/types";

type ReminderAudience = "buyer" | "seller";

type ReminderCandidate = {
  order: DbOrderRow;
  milestone: DbOrderMilestoneRow;
  product: DbProductRow;
  buyer: DbAppUserRow;
  seller: DbAppUserRow;
  sellerPreferences: DbSellerNotificationPreferencesRow | null;
};

type DispatchStats = {
  scannedMilestones: number;
  eligibleMilestones: number;
  sent: number;
  skipped: number;
  failed: number;
  sentByChannel: Record<string, number>;
};

function buildDispatchKey(input: {
  orderId: string;
  milestoneId: string;
  recipientUserId: string;
  channel: string;
  stage: string;
}) {
  return [
    input.orderId,
    input.milestoneId,
    input.recipientUserId,
    input.channel,
    input.stage
  ].join(":");
}

function shouldNotifyAudience(candidate: ReminderCandidate, audience: ReminderAudience) {
  if (audience === "seller") {
    return candidate.sellerPreferences?.payment_notifications_enabled ?? true;
  }

  return true;
}

function buildRecipient(candidate: ReminderCandidate, audience: ReminderAudience): ReminderRecipient {
  if (audience === "seller") {
    return {
      userId: candidate.seller.id,
      role: "seller",
      name: candidate.seller.full_name,
      phone: candidate.seller.phone,
      email: candidate.seller.email
    };
  }

  return {
    userId: candidate.buyer.id,
    role: "buyer",
    name: candidate.buyer.full_name,
    phone: candidate.buyer.phone,
    email: candidate.buyer.email
  };
}

function buildOrderContext(
  candidate: ReminderCandidate,
  audience: ReminderAudience,
  origin?: string | null
) {
  const stage = getReminderStage(candidate.milestone.due_at);

  if (!stage) {
    return null;
  }

  return {
    orderId: candidate.order.id,
    milestoneId: candidate.milestone.id,
    stage,
    productTitle: candidate.product.title,
    milestoneLabel: candidate.milestone.label,
    amountFcfa: candidate.milestone.amount_fcfa,
    dueAt: candidate.milestone.due_at,
    sellerName: candidate.seller.full_name,
    buyerName: candidate.buyer.full_name,
    buyerPhone: candidate.buyer.phone,
    sellerPhone: candidate.seller.phone,
    actionPath:
      audience === "seller"
        ? "/vendeur/paiements"
        : `/dashboard/commandes/${candidate.order.id}`,
    origin
  } satisfies ReminderOrderContext;
}

async function getReminderCandidates() {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return {
      supabase: null,
      candidates: [] as ReminderCandidate[],
      milestones: [] as DbOrderMilestoneRow[]
    };
  }

  const { data: milestoneRows, error: milestoneError } = await supabase
    .from("order_milestones")
    .select("*")
    .eq("status", "pending")
    .not("due_at", "is", null)
    .order("due_at", { ascending: true });

  if (milestoneError || !milestoneRows?.length) {
    return {
      supabase,
      candidates: [] as ReminderCandidate[],
      milestones: [] as DbOrderMilestoneRow[]
    };
  }

  const milestones = (milestoneRows as DbOrderMilestoneRow[]).filter((milestone) =>
    Boolean(getReminderStage(milestone.due_at))
  );

  if (!milestones.length) {
    return {
      supabase,
      candidates: [] as ReminderCandidate[],
      milestones
    };
  }

  const orderIds = [...new Set(milestones.map((milestone) => milestone.order_id))];
  const { data: orderRows } = await supabase
    .from("orders")
    .select("*")
    .in("id", orderIds);

  const orders = ((orderRows ?? []) as DbOrderRow[]).filter(
    (order) => order.order_status !== "cancelled" && order.order_status !== "completed"
  );

  if (!orders.length) {
    return {
      supabase,
      candidates: [] as ReminderCandidate[],
      milestones
    };
  }

  const productIds = [...new Set(orders.map((order) => order.product_id))];
  const userIds = [...new Set(orders.flatMap((order) => [order.buyer_id, order.seller_id]))];

  const [{ data: productRows }, { data: userRows }, { data: preferenceRows }] = await Promise.all([
    supabase.from("products").select("*").in("id", productIds),
    supabase.from("app_users").select("*").in("id", userIds),
    supabase
      .from("seller_notification_preferences")
      .select("*")
      .in(
        "seller_user_id",
        [...new Set(orders.map((order) => order.seller_id))]
      )
  ]);

  const ordersById = new Map(orders.map((order) => [order.id, order]));
  const productsById = new Map(
    ((productRows ?? []) as DbProductRow[]).map((product) => [product.id, product])
  );
  const usersById = new Map(
    ((userRows ?? []) as DbAppUserRow[]).map((user) => [user.id, user])
  );
  const preferencesBySellerId = new Map(
    ((preferenceRows ?? []) as DbSellerNotificationPreferencesRow[]).map((preference) => [
      preference.seller_user_id,
      preference
    ])
  );

  const candidates = milestones
    .map((milestone) => {
      const order = ordersById.get(milestone.order_id);

      if (!order) {
        return null;
      }

      const product = productsById.get(order.product_id);
      const buyer = usersById.get(order.buyer_id);
      const seller = usersById.get(order.seller_id);

      if (!product || !buyer || !seller) {
        return null;
      }

      return {
        order,
        milestone,
        product,
        buyer,
        seller,
        sellerPreferences: preferencesBySellerId.get(order.seller_id) ?? null
      } satisfies ReminderCandidate;
    })
    .filter(Boolean) as ReminderCandidate[];

  return { supabase, candidates, milestones };
}

export async function dispatchDuePaymentReminders(options?: { origin?: string | null }) {
  const { supabase, candidates, milestones } = await getReminderCandidates();
  const stats: DispatchStats = {
    scannedMilestones: milestones.length,
    eligibleMilestones: candidates.length,
    sent: 0,
    skipped: 0,
    failed: 0,
    sentByChannel: {}
  };

  if (!supabase) {
    return {
      ok: false as const,
      reason: "supabase_unavailable" as const,
      ...stats
    };
  }

  if (!candidates.length) {
    return {
      ok: true as const,
      ...stats
    };
  }

  const milestoneIds = [...new Set(candidates.map((candidate) => candidate.milestone.id))];
  const { data: dispatchRows } = await supabase
    .from("payment_reminder_dispatches")
    .select("*")
    .in("milestone_id", milestoneIds);

  const sentDispatchKeys = new Set(
    ((dispatchRows ?? []) as DbPaymentReminderDispatchRow[]).map((row) =>
      buildDispatchKey({
        orderId: row.order_id,
        milestoneId: row.milestone_id,
        recipientUserId: row.recipient_user_id,
        channel: row.channel,
        stage: row.stage
      })
    )
  );

  for (const candidate of candidates) {
    const stage = getReminderStage(candidate.milestone.due_at);

    if (!stage) {
      continue;
    }

    for (const audience of ["buyer", "seller"] as const) {
      if (!shouldNotifyAudience(candidate, audience)) {
        stats.skipped += 1;
        continue;
      }

      const recipient = buildRecipient(candidate, audience);
      const channels = getPreferredReminderChannels(recipient);
      const orderContext = buildOrderContext(candidate, audience, options?.origin);

      if (!channels.length || !orderContext) {
        stats.skipped += 1;
        continue;
      }

      for (const channel of channels) {
        const dispatchKey = buildDispatchKey({
          orderId: candidate.order.id,
          milestoneId: candidate.milestone.id,
          recipientUserId: recipient.userId,
          channel,
          stage
        });

        if (sentDispatchKeys.has(dispatchKey)) {
          stats.skipped += 1;
          continue;
        }

        const result = await dispatchReminderToChannel({
          channel,
          recipient,
          order: orderContext
        });

        if (!result.ok) {
          stats.failed += 1;
          continue;
        }

        const { error } = await supabase.from("payment_reminder_dispatches").insert({
          order_id: candidate.order.id,
          milestone_id: candidate.milestone.id,
          recipient_user_id: recipient.userId,
          recipient_role: recipient.role,
          channel,
          stage,
          provider: result.provider,
          sent_to: result.sentTo,
          payload: result.payload
        });

        if (error) {
          stats.failed += 1;
          continue;
        }

        sentDispatchKeys.add(dispatchKey);
        stats.sent += 1;
        stats.sentByChannel[channel] = (stats.sentByChannel[channel] ?? 0) + 1;
      }
    }
  }

  return {
    ok: true as const,
    ...stats
  };
}
