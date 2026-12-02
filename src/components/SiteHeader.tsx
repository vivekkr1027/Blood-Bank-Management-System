import { getCurrentSessionUser } from "@/lib/auth";
import { getSystemSettings, getUserNotifications } from "@/lib/data-service";
import { SiteNavClient } from "./SiteNavClient";

export async function SiteHeader() {
  const [settings, user] = await Promise.all([
    getSystemSettings(),
    getCurrentSessionUser(),
  ]);

  const notifications = user ? await getUserNotifications(user) : [];

  return (
    <SiteNavClient
      organizationName={settings.organizationName}
      user={user}
      initialNotifications={notifications}
    />
  );
}
