import { Suspense } from "react";
import { requirePortalUser } from "@/lib/auth";
import {
  getDonorDashboardData,
  getSystemSettings,
  getUserNotifications,
} from "@/lib/data-service";
import { DonorPortalClient } from "@/components/DonorPortalClient";

async function DonorPortalContent() {
  const user = await requirePortalUser(["donor", "staff", "admin"]);
  const [dashboard, settings, notifications] = await Promise.all([
    getDonorDashboardData(user.id),
    getSystemSettings(),
    getUserNotifications(user),
  ]);

  return (
    <DonorPortalClient
      user={user}
      appointments={dashboard.appointments}
      history={dashboard.history}
      eligibilityChecks={dashboard.eligibilityChecks}
      centers={dashboard.centers}
      notifications={notifications}
      dateFormat={settings.dateFormat}
    />
  );
}

export default function DonorPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10">
          <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      }
    >
      <DonorPortalContent />
    </Suspense>
  );
}
