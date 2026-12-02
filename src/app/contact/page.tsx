import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { AlertTriangle, Building2, Mail, PhoneCall, ShieldCheck } from "lucide-react";
import { getSystemSettings } from "@/lib/data-service";

async function ContactContent() {
  await connection();
  const settings = await getSystemSettings();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-red-700">
          Emergency &amp; Support Contacts
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
          Urgent Request Guidance &amp; Contact Desk
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Immediate escalation pathways for hospitals experiencing urgent transfusion needs, plus
          donor scheduling support.
        </p>
      </div>

      {/* Urgent Protocol */}
      <section
        aria-labelledby="urgent-protocol-heading"
        className="mt-8 rounded-2xl border-2 border-red-300 bg-red-50 p-6 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-7 w-7 shrink-0 text-red-700" aria-hidden="true" />
          <div>
            <h2 id="urgent-protocol-heading" className="text-xl font-extrabold text-red-950">
              What to Do for Urgent Hospital Blood Requests
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-red-900">
              Online portals never guarantee immediate stock availability. Blood availability is
              only confirmed once qualified blood bank staff review the request, verify serological
              compatibility, and allocate cleared units.
            </p>
          </div>
        </div>

        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          <li className="rounded-xl border border-red-200 bg-white p-4">
            <span className="font-mono text-xs font-bold text-red-700">1. SUBMIT ONLINE</span>
            <p className="mt-1 text-sm font-bold text-slate-900">Log Urgent / MTP Request</p>
            <p className="mt-1 text-xs text-slate-600">
              Approved hospital staff submit component, blood group, quantity, delivery dock, and
              required-by time in the Hospital Portal.
            </p>
          </li>
          <li className="rounded-xl border border-red-200 bg-white p-4">
            <span className="font-mono text-xs font-bold text-red-700">2. CALL DISPATCH</span>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {settings.urgentHotline}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Speak directly with the 24/7 on-call Blood Bank Medical Laboratory Scientist and quote
              your Request Code.
            </p>
          </li>
          <li className="rounded-xl border border-red-200 bg-white p-4">
            <span className="font-mono text-xs font-bold text-red-700">3. COURIER &amp; VERIFY</span>
            <p className="mt-1 text-sm font-bold text-slate-900">
              Await Staff Confirmation
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Dispatch couriers only after staff mark the request Confirmed or Dispatched in the
              portal or by phone.
            </p>
          </li>
        </ol>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/hospital"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            <Building2 className="h-4 w-4" aria-hidden="true" />
            <span>Open Hospital Portal</span>
          </Link>
        </div>
      </section>

      {/* General Contacts */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">Donor &amp; General Inquiries</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center gap-3">
              <PhoneCall className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <div>
                <dt className="font-semibold text-slate-700">Donor Scheduling Desk</dt>
                <dd className="text-slate-600">{settings.supportPhone}</dd>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <div>
                <dt className="font-semibold text-slate-700">Support Email</dt>
                <dd className="text-slate-600">{settings.supportEmail}</dd>
              </div>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">Regional Configuration</h2>
          <div className="mt-3 flex items-start gap-2.5 text-sm text-slate-600">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
            <div>
              <p className="font-semibold text-slate-900">{settings.regulatoryLabel}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Country: {settings.countryCode} · Currency: {settings.currencyCode} · Date format:{" "}
                {settings.dateFormat} · Timezone: {settings.timezone}
              </p>
              <p className="mt-2 text-xs text-slate-500">{settings.regulatoryDisclaimer}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12">
          <div className="h-72 animate-pulse rounded-xl bg-slate-200" />
        </div>
      }
    >
      <ContactContent />
    </Suspense>
  );
}
