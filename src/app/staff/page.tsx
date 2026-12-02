import { Suspense } from "react";
import { requirePortalUser } from "@/lib/auth";
import { getStaffDashboardData, getSystemSettings } from "@/lib/data-service";
import { StaffPortalClient } from "@/components/StaffPortalClient";

async function StaffPortalContent() {
  const user = await requirePortalUser(["staff", "admin"]);
  const [data, settings] = await Promise.all([
    getStaffDashboardData(),
    getSystemSettings(),
  ]);

  return (
    <StaffPortalClient
      user={user}
      inventory={data.inventory}
      requests={data.requests}
      messagesByRequest={data.messagesByRequest}
      appointments={data.appointments}
      centers={data.centers}
      alerts={data.alerts}
      auditLogs={data.auditLogs}
      settings={settings}
    />
  );
}

export default function StaffPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10">
          <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      }
    >
      <StaffPortalContent />
    </Suspense>
  );
}
