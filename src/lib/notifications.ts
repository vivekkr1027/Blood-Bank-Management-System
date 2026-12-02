import "server-only";
import { isEmailProviderConfigured, isSmsProviderConfigured } from "./env";
import { getDemoDb, persistDemoDb } from "./demo-store";
import type { AppNotification, NotificationChannel, UserRole } from "./types";

interface DispatchNotificationInput {
  recipientUserId?: string | null;
  recipientRole?: UserRole | null;
  preferredChannel?: NotificationChannel;
  category: AppNotification["category"];
  title: string;
  /**
   * SECURITY/PRIVACY RULE: Never include donor personal contact info, blood test
   * reactivity results, or patient clinical details in previewText.
   */
  safePreviewText: string;
}

export async function dispatchSafeNotification(
  input: DispatchNotificationInput
): Promise<AppNotification> {
  const channel: NotificationChannel = input.preferredChannel || "in_app";
  let deliveryStatus: AppNotification["deliveryStatus"] = "delivered_in_app";

  if (channel === "email") {
    deliveryStatus = isEmailProviderConfigured() ? "sent" : "simulated_demo_dispatch";
  } else if (channel === "sms") {
    deliveryStatus = isSmsProviderConfigured() ? "sent" : "simulated_demo_dispatch";
  }

  const record: AppNotification = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    recipientUserId: input.recipientUserId ?? null,
    recipientRole: input.recipientRole ?? null,
    channel,
    category: input.category,
    title: input.title,
    previewText: input.safePreviewText,
    deliveryStatus,
    isRead: false,
    createdAt: new Date().toISOString(),
  };

  const db = getDemoDb();
  db.notifications.unshift(record);
  if (db.notifications.length > 150) {
    db.notifications = db.notifications.slice(0, 150);
  }
  persistDemoDb(db);

  return record;
}
