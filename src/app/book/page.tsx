import { Suspense } from "react";
import { getCurrentSessionUser } from "@/lib/auth";
import { getPublicCenters } from "@/lib/data-service";
import { isSupabaseConfigured } from "@/lib/env";
import { PublicBookingForm } from "@/components/PublicBookingForm";

async function BookingLoader({
  searchParams,
}: {
  searchParams: Promise<{ centerId?: string }>;
}) {
  const [centers, user, params] = await Promise.all([
    getPublicCenters(),
    getCurrentSessionUser(),
    searchParams,
  ]);

  return (
    <PublicBookingForm
      centers={centers}
      initialCenterId={params.centerId}
      user={user}
      isSupabaseMode={isSupabaseConfigured()}
    />
  );
}

export default function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ centerId?: string }>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-red-700">
          Appointment Scheduling
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
          Book a Blood Donation Appointment
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Reserve a slot at any fixed donor center or community mobile drive.
        </p>
      </div>

      <div className="mt-8">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-slate-200" />}>
          <BookingLoader searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
