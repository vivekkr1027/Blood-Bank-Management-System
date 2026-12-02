import Link from "next/link";
import { connection } from "next/server";
import { PhoneCall, ShieldCheck } from "lucide-react";
import { getSystemSettings } from "@/lib/data-service";

export async function SiteFooter() {
  await connection();
  const settings = await getSystemSettings();

  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-700 font-bold text-white">
                HL
              </span>
              <span className="text-lg font-bold text-white">{settings.organizationName}</span>
            </div>
            <p className="mt-3 max-w-prose text-sm text-slate-300">
              Coordinating voluntary blood donation, hospital transfusion supply requests, and
              clinical-grade cold-chain inventory traceability.
            </p>
            <div className="mt-4 rounded-lg border border-slate-700 bg-slate-800/70 p-3 text-xs text-slate-300">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-teal-400" aria-hidden="true" />
                <span>{settings.regulatoryLabel}</span>
              </div>
              <p className="mt-1 leading-relaxed text-slate-300">
                {settings.regulatoryDisclaimer}
              </p>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Public &amp; Portals
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/eligibility" className="hover:text-white underline-offset-4 hover:underline">
                  Eligibility &amp; FAQ
                </Link>
              </li>
              <li>
                <Link href="/centers" className="hover:text-white underline-offset-4 hover:underline">
                  Centers &amp; Drives
                </Link>
              </li>
              <li>
                <Link href="/book" className="hover:text-white underline-offset-4 hover:underline">
                  Book Appointment
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white underline-offset-4 hover:underline">
                  Portal Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              24/7 Clinical Dispatch
            </h2>
            <div className="mt-3 space-y-2 text-sm text-slate-300">
              <p className="flex items-center gap-2 font-semibold text-white">
                <PhoneCall className="h-4 w-4 text-red-400" aria-hidden="true" />
                <span>{settings.urgentHotline}</span>
              </p>
              <p>General Desk: {settings.supportPhone}</p>
              <p>Email: {settings.supportEmail}</p>
              <p className="text-xs text-slate-400">
                Region: {settings.countryCode} · Date: {settings.dateFormat} · TZ: {settings.timezone}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} {settings.organizationName}. Synthetic demonstration environment.</p>
          <p>Do not enter real patient or donor protected health information in demo mode.</p>
        </div>
      </div>
    </footer>
  );
}
