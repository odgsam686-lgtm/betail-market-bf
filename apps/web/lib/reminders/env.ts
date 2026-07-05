import "server-only";

export type ReminderDispatchChannel = "email" | "sms" | "whatsapp";

function readEnv(name: string) {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

export function getReminderRunnerSecret() {
  return readEnv("ZETA_REMINDER_RUNNER_SECRET");
}

export function getReminderWebhookUrl(channel: ReminderDispatchChannel) {
  switch (channel) {
    case "email":
      return readEnv("ZETA_REMINDER_EMAIL_WEBHOOK_URL");
    case "sms":
      return readEnv("ZETA_REMINDER_SMS_WEBHOOK_URL");
    case "whatsapp":
      return readEnv("ZETA_REMINDER_WHATSAPP_WEBHOOK_URL");
  }
}

export function getReminderWebhookToken() {
  return readEnv("ZETA_REMINDER_WEBHOOK_TOKEN");
}

export function getPublicAppUrl() {
  return readEnv("ZETA_PUBLIC_APP_URL");
}

export function hasReminderChannelConfig(channel: ReminderDispatchChannel) {
  return Boolean(getReminderWebhookUrl(channel));
}
