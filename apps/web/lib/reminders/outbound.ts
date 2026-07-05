import "server-only";

import { formatCurrency } from "@/lib/format";
import {
  formatMilestoneDueDate,
  getReminderStageLabel,
  type PaymentReminderStage
} from "@/lib/orders/schedule";
import {
  getPublicAppUrl,
  getReminderWebhookToken,
  getReminderWebhookUrl,
  hasReminderChannelConfig,
  type ReminderDispatchChannel
} from "@/lib/reminders/env";

export type ReminderRecipientRole = "buyer" | "seller";

export type ReminderRecipient = {
  userId: string;
  role: ReminderRecipientRole;
  name: string;
  phone: string | null;
  email: string | null;
};

export type ReminderOrderContext = {
  orderId: string;
  milestoneId: string;
  stage: PaymentReminderStage;
  productTitle: string;
  milestoneLabel: string;
  amountFcfa: number;
  dueAt: string | null;
  sellerName: string;
  buyerName: string;
  buyerPhone: string | null;
  sellerPhone: string | null;
  actionPath: string;
  origin?: string | null;
};

export type ReminderDispatchPayload = {
  channel: ReminderDispatchChannel;
  recipient: ReminderRecipient;
  order: ReminderOrderContext;
  message: {
    subject: string;
    title: string;
    body: string;
    shortBody: string;
    actionLabel: string;
    actionUrl: string | null;
  };
};

export type ReminderDispatchResult =
  | {
      ok: true;
      channel: ReminderDispatchChannel;
      provider: string;
      sentTo: string;
      payload: ReminderDispatchPayload;
    }
  | {
      ok: false;
      channel: ReminderDispatchChannel;
      reason: "channel_not_configured" | "missing_contact" | "request_failed";
      sentTo: string | null;
      payload: ReminderDispatchPayload;
      provider?: string;
    };

function normalizePhone(phone?: string | null) {
  const raw = phone?.trim() ?? "";

  if (!raw || raw.startsWith("zeta-")) {
    return null;
  }

  const keepPlus = raw.startsWith("+");
  const digitsOnly = raw.replace(/[^\d]/g, "");

  if (digitsOnly.length === 8) {
    return `+226${digitsOnly}`;
  }

  if (!keepPlus && digitsOnly.length === 11 && digitsOnly.startsWith("226")) {
    return `+${digitsOnly}`;
  }

  if (keepPlus && digitsOnly.length >= 8) {
    return `+${digitsOnly}`;
  }

  if (digitsOnly.length >= 8) {
    return digitsOnly;
  }

  return null;
}

function normalizeEmail(email?: string | null) {
  const value = email?.trim().toLowerCase() ?? "";
  return value.includes("@") ? value : null;
}

function buildActionUrl(order: ReminderOrderContext) {
  const baseUrl = order.origin?.trim() || getPublicAppUrl();

  if (!baseUrl) {
    return null;
  }

  try {
    return new URL(order.actionPath, baseUrl).toString();
  } catch {
    return null;
  }
}

function buildReminderMessage(recipient: ReminderRecipient, order: ReminderOrderContext) {
  const stageLabel = getReminderStageLabel(order.stage);
  const dueLabel = formatMilestoneDueDate(order.dueAt, "A planifier");
  const amountLabel = formatCurrency(order.amountFcfa);
  const actionUrl = buildActionUrl(order);

  if (recipient.role === "seller") {
    return {
      subject: `Zeta - rappel paiement ${stageLabel.toLowerCase()}`,
      title: `Paiement attendu ${stageLabel.toLowerCase()}`,
      body:
        `Bonjour ${recipient.name}, ${order.buyerName} doit regler ${amountLabel} ` +
        `pour ${order.productTitle} (${order.milestoneLabel}) ${stageLabel.toLowerCase()}. ` +
        `Date prevue: ${dueLabel}.`,
      shortBody: `${order.buyerName} doit regler ${amountLabel} pour ${order.productTitle}.`,
      actionLabel: "Voir les paiements",
      actionUrl
    };
  }

  return {
    subject: `Zeta - rappel ${stageLabel.toLowerCase()} pour votre commande`,
    title: `Paiement a regler ${stageLabel.toLowerCase()}`,
    body:
      `Bonjour ${recipient.name}, votre ${order.milestoneLabel.toLowerCase()} de ${amountLabel} ` +
      `pour ${order.productTitle} est attendu ${stageLabel.toLowerCase()}. ` +
      `Date prevue: ${dueLabel}.`,
    shortBody: `${order.milestoneLabel} de ${amountLabel} a regler pour ${order.productTitle}.`,
    actionLabel: "Voir la commande",
    actionUrl
  };
}

export function getPreferredReminderChannels(recipient: ReminderRecipient) {
  const channels: ReminderDispatchChannel[] = [];
  const email = normalizeEmail(recipient.email);
  const phone = normalizePhone(recipient.phone);

  if (email && hasReminderChannelConfig("email")) {
    channels.push("email");
  }

  if (phone) {
    if (hasReminderChannelConfig("whatsapp")) {
      channels.push("whatsapp");
    } else if (hasReminderChannelConfig("sms")) {
      channels.push("sms");
    }
  }

  return channels;
}

export async function dispatchReminderToChannel(input: {
  channel: ReminderDispatchChannel;
  recipient: ReminderRecipient;
  order: ReminderOrderContext;
}): Promise<ReminderDispatchResult> {
  const message = buildReminderMessage(input.recipient, input.order);
  const payload: ReminderDispatchPayload = {
    channel: input.channel,
    recipient: input.recipient,
    order: input.order,
    message
  };
  const webhookUrl = getReminderWebhookUrl(input.channel);

  if (!webhookUrl) {
    return {
      ok: false,
      channel: input.channel,
      reason: "channel_not_configured",
      sentTo: null,
      payload
    };
  }

  const sentTo =
    input.channel === "email"
      ? normalizeEmail(input.recipient.email)
      : normalizePhone(input.recipient.phone);

  if (!sentTo) {
    return {
      ok: false,
      channel: input.channel,
      reason: "missing_contact",
      sentTo: null,
      payload
    };
  }

  const token = getReminderWebhookToken();
  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({
      ...payload,
      to: sentTo
    }),
    cache: "no-store"
  }).catch(() => null);

  if (!response?.ok) {
    return {
      ok: false,
      channel: input.channel,
      reason: "request_failed",
      sentTo,
      payload,
      provider: "webhook"
    };
  }

  return {
    ok: true,
    channel: input.channel,
    provider: "webhook",
    sentTo,
    payload
  };
}
