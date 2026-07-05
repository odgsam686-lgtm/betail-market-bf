import type { PaymentScheduleUrgency } from "@/lib/types";

export type PaymentReminderStage = "three_days" | "tomorrow" | "today";

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const URGENCY_PRIORITY: Record<PaymentScheduleUrgency, number> = {
  overdue: 0,
  today: 1,
  tomorrow: 2,
  soon: 3,
  later: 4,
  unknown: 5
};

function startOfDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

export function parseMilestoneDueAt(value?: string | null) {
  if (!value) {
    return null;
  }

  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return startOfDay(parsed);
}

export function getDaysUntilDue(value?: string | null) {
  const dueDate = parseMilestoneDueAt(value);

  if (!dueDate) {
    return null;
  }

  const today = startOfDay(new Date());
  return Math.round((dueDate.getTime() - today.getTime()) / DAY_IN_MS);
}

export function getReminderStage(value?: string | null): PaymentReminderStage | null {
  const daysUntilDue = getDaysUntilDue(value);

  switch (daysUntilDue) {
    case 3:
      return "three_days";
    case 1:
      return "tomorrow";
    case 0:
      return "today";
    default:
      return null;
  }
}

export function getReminderStageLabel(stage: PaymentReminderStage) {
  switch (stage) {
    case "three_days":
      return "Dans 3 jours";
    case "tomorrow":
      return "Demain";
    case "today":
      return "Aujourd'hui";
  }
}

export function getDueCountdownLabel(value?: string | null, fallback = "A planifier") {
  const daysUntilDue = getDaysUntilDue(value);

  if (daysUntilDue === null) {
    return fallback;
  }

  if (daysUntilDue < 0) {
    const lateDays = Math.abs(daysUntilDue);
    return lateDays === 1 ? "Retard 1 j" : `Retard ${lateDays} j`;
  }

  if (daysUntilDue === 0) {
    return "Aujourd'hui";
  }

  if (daysUntilDue === 1) {
    return "Demain";
  }

  return `J+${daysUntilDue}`;
}

export function getDueDisplayLabel(value?: string | null, fallback = "A planifier") {
  const countdownLabel = getDueCountdownLabel(value, fallback);
  const formattedDate = formatMilestoneDueDate(value, fallback);

  if (!value) {
    return fallback;
  }

  if (countdownLabel === formattedDate) {
    return formattedDate;
  }

  return `${countdownLabel} - ${formattedDate}`;
}

export function formatMilestoneDueDate(value?: string | null, fallback = "A planifier") {
  const dueDate = parseMilestoneDueAt(value);

  if (!dueDate) {
    return fallback;
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(dueDate);
}

export function getPaymentScheduleMeta(input: {
  dueAt?: string | null;
  fallbackLabel?: string | null;
}) {
  const daysUntilDue = getDaysUntilDue(input.dueAt);

  if (daysUntilDue === null) {
    return {
      urgency: "unknown" as PaymentScheduleUrgency,
      urgencyLabel: "A planifier",
      dueLabel: input.fallbackLabel?.trim() || "A planifier"
    };
  }

  if (daysUntilDue < 0) {
    return {
      urgency: "overdue" as PaymentScheduleUrgency,
      urgencyLabel: getDueCountdownLabel(input.dueAt, "En retard"),
      dueLabel: formatMilestoneDueDate(input.dueAt, input.fallbackLabel ?? "A planifier")
    };
  }

  if (daysUntilDue === 0) {
    return {
      urgency: "today" as PaymentScheduleUrgency,
      urgencyLabel: getDueCountdownLabel(input.dueAt, "Aujourd'hui"),
      dueLabel: formatMilestoneDueDate(input.dueAt, input.fallbackLabel ?? "A planifier")
    };
  }

  if (daysUntilDue === 1) {
    return {
      urgency: "tomorrow" as PaymentScheduleUrgency,
      urgencyLabel: getDueCountdownLabel(input.dueAt, "Demain"),
      dueLabel: formatMilestoneDueDate(input.dueAt, input.fallbackLabel ?? "A planifier")
    };
  }

  if (daysUntilDue <= 3) {
    return {
      urgency: "soon" as PaymentScheduleUrgency,
      urgencyLabel: getDueCountdownLabel(input.dueAt),
      dueLabel: formatMilestoneDueDate(input.dueAt, input.fallbackLabel ?? "A planifier")
    };
  }

  return {
    urgency: "later" as PaymentScheduleUrgency,
    urgencyLabel: getDueCountdownLabel(input.dueAt),
    dueLabel: formatMilestoneDueDate(input.dueAt, input.fallbackLabel ?? "A planifier")
  };
}

export function compareDueTimeline(
  left: { dueAt?: string | null; fallbackLabel?: string | null; title?: string | null },
  right: { dueAt?: string | null; fallbackLabel?: string | null; title?: string | null }
) {
  const leftMeta = getPaymentScheduleMeta({
    dueAt: left.dueAt,
    fallbackLabel: left.fallbackLabel
  });
  const rightMeta = getPaymentScheduleMeta({
    dueAt: right.dueAt,
    fallbackLabel: right.fallbackLabel
  });
  const urgencyDiff = URGENCY_PRIORITY[leftMeta.urgency] - URGENCY_PRIORITY[rightMeta.urgency];

  if (urgencyDiff !== 0) {
    return urgencyDiff;
  }

  if (!left.dueAt && !right.dueAt) {
    return (left.title ?? "").localeCompare(right.title ?? "");
  }

  if (!left.dueAt) {
    return 1;
  }

  if (!right.dueAt) {
    return -1;
  }

  const dueAtDiff = left.dueAt.localeCompare(right.dueAt);

  if (dueAtDiff !== 0) {
    return dueAtDiff;
  }

  return (left.title ?? "").localeCompare(right.title ?? "");
}
