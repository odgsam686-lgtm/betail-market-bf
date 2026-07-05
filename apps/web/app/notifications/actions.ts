"use server";

import { revalidatePath } from "next/cache";

import { sanitizeInternalPath } from "@/lib/auth/shared";
import {
  markNotificationAsReadForCurrentUser,
  markNotificationsAsReadForCurrentUser
} from "@/lib/notifications/store";

function getRedirectPath(formData: FormData) {
  return sanitizeInternalPath(
    String(formData.get("redirect_path") ?? "/dashboard/notifications"),
    "/dashboard/notifications"
  );
}

export async function markNotificationAsReadAction(formData: FormData) {
  const redirectPath = getRedirectPath(formData);
  const notificationKey = String(formData.get("notification_key") ?? "");

  await markNotificationAsReadForCurrentUser(notificationKey);
  revalidatePath(redirectPath);
}

export async function markAllNotificationsAsReadAction(formData: FormData) {
  const redirectPath = getRedirectPath(formData);
  const rawKeys = String(formData.get("notification_keys") ?? "");
  const notificationKeys = rawKeys
    .split(",")
    .map((key) => key.trim())
    .filter(Boolean);

  await markNotificationsAsReadForCurrentUser(notificationKeys);
  revalidatePath(redirectPath);
}
