import { Suspense } from "react";
import Link from "next/link";
import { Clock, ShieldAlert } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth";
import { StatusBadge } from "@/components/StatusBadge";

async function PendingApprovalContent() {
  const user = await requireAuthenticatedUser();

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
      <div className="flex items-start gap-4">
        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-800">
          {user.approvalStatus === "pending" ? (
            <Clock className="h-6 w-6" aria-hidden="true" />
          ) : (
            <ShieldAlert className="h-6 w-6 text-red-700" aria-hidden="true" />
          )}
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900">
              Account Verification Required
            </h1>
            <StatusBadge status={user.approvalStatus} />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Hello <strong>{user.fullName}</strong> ({user.email}). Your requested role is{" "}
            <strong className="uppercase">{user.role}</strong>
            {user.hospitalName ? ` for ${user.hospitalName}` : ""}.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Hospital transfusion requests and blood bank inventory tools are restricted to
            administrator-approved accounts. An administrator must verify your credentials and
            approve access before you can open restricted portals.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Return to Overview
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Urgent &amp; Support Contacts
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PendingApprovalPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-slate-200" />}>
        <PendingApprovalContent />
      </Suspense>
    </div>
  );
}
