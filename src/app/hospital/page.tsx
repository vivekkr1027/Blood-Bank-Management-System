import { Suspense } from "react";
import { requirePortalUser } from "@/lib/auth";
import { getHospitalDashboardData, getSystemSettings } from "@/lib/data-service";
import { HospitalPortalClient } from "@/components/HospitalPortalClient";

async function HospitalPortalContent() {
  const user = await requirePortalUser(["hospital", "admin"]);
  const [data, settings] = await Promise.all([
    getHospitalDashboardData(user.hospitalId),
    getSystemSettings(),
  ]);

  return (
    <HospitalPortalClient
      user={user}
      hospital={data.hospital}
      authorizedUsers={data.authorizedUsers}
      requests={data.requests}
      messagesByRequest={data.messagesByRequest}
      settings={settings}
    />
  );
}

export default function HospitalPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10">
          <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      }
    >
      <HospitalPortalContent />
    </Suspense>
  );
}
