import { Suspense } from "react";
import { connection } from "next/server";
import { getPublicCenters, getSystemSettings } from "@/lib/data-service";
import { CentersExplorer } from "@/components/CentersExplorer";

async function CentersListLoader() {
  await connection();
  const [centers, settings] = await Promise.all([
    getPublicCenters(),
    getSystemSettings(),
  ]);
  return <CentersExplorer centers={centers} dateFormat={settings.dateFormat} />;
}

export default function CentersPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-red-700">
          Locations &amp; Drives
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
          Search Donation Centers &amp; Mobile Drives
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Find an active fixed collection center or scheduled community mobile blood drive near you.
        </p>
      </div>

      <div className="mt-8">
        <Suspense
          fallback={<div className="h-80 animate-pulse rounded-xl bg-slate-200" />}
        >
          <CentersListLoader />
        </Suspense>
      </div>
    </div>
  );
}
