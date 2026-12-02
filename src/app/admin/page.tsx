import { Suspense } from "react";
import { requirePortalUser } from "@/lib/auth";
import { getAdminDashboardData } from "@/lib/data-service";
import { AdminPortalClient } from "@/components/AdminPortalClient";

async function AdminPortalContent() {
  const user = await requirePortalUser(["admin"]);
  const data = await getAdminDashboardData();

  return (
    <AdminPortalClient
      currentUser={user}
      users={data.users}
      hospitals={data.hospitals}
      centers={data.centers}
      inventory={data.inventory}
      requests={data.requests}
      appointments={data.appointments}
      auditLogs={data.auditLogs}
      settings={data.settings}
      isSupabaseMode={data.isSupabaseMode}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10">
          <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      }
    >
      <AdminPortalContent />
    </Suspense>
  );
}
