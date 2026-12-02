import Link from "next/link";
import { CheckCircle2, HelpCircle, Info, ShieldAlert } from "lucide-react";
import { BLOOD_COMPONENTS } from "@/lib/types";

const FAQS = [
  {
    q: "Does completing an online eligibility check guarantee I can donate?",
    a: "No. Online information and self-check forms provide general guidance only. Qualified clinical staff perform vitals, hemoglobin checks, and confidential health screening on-site before making the final eligibility decision.",
  },
  {
    q: "How often can I donate different blood components?",
    a: "Standard whole blood intervals are typically 56 days between donations, while platelet apheresis and plasma intervals differ. Staff at your center confirm your exact next eligible date based on regional clinical protocols.",
  },
  {
    q: "How should I prepare for my appointment?",
    a: "Bring photo identification, eat a balanced meal within 2–3 hours prior, hydrate well with water, and avoid strenuous lifting for the remainder of the day.",
  },
  {
    q: "How is my personal and health information protected?",
    a: "Donor personal details and screening outcomes are never shown publicly. Only authorized blood bank personnel view operational screening statuses, and public summaries show aggregate unit counts only.",
  },
];

export default function EligibilityPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-red-700">
          Donor Education &amp; Guidance
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
          Donation Eligibility &amp; Component Guide
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Understanding general donor requirements, blood components, and what to expect during
          your visit.
        </p>
      </div>

      <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
          <p>
            <strong>Clinical Decision Notice:</strong> Information on this page is for general
            educational guidance only. Qualified clinical staff always conduct on-site health
            screening and make final donor eligibility decisions.
          </p>
        </div>
      </div>

      {/* General Criteria */}
      <section aria-labelledby="criteria-heading" className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 id="criteria-heading" className="text-lg font-bold text-slate-900">
            Common Baseline Requirements
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-700">
            {[
              "Generally in good health and feeling well on donation day",
              "Meet minimum regional age requirement (typically 17+, or 16 with guardian consent where permitted)",
              "Meet minimum weight threshold (typically at least 50 kg / 110 lbs)",
              "At least 56 days since your previous whole blood donation",
              "Acceptable pulse, blood pressure, temperature, and hemoglobin verified on-site",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">Common Temporary Deferrals</h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-700">
            {[
              "Recent fever, respiratory infection, or active antibiotic course",
              "Recent tattoo, piercing, or dental/surgical procedure (waiting period varies by protocol)",
              "Travel to regions with specific vector-borne risk windows",
              "Low hemoglobin reading on the day of visit",
              "Certain medications — bring a medication list to discuss privately with staff",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Components */}
      <section aria-labelledby="components-heading" className="mt-12">
        <h2 id="components-heading" className="text-xl font-extrabold text-slate-900">
          Blood Components &amp; Shelf Life
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BLOOD_COMPONENTS.map((comp) => (
            <div key={comp.code} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-red-700">{comp.code}</span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                  ~{comp.shelfLifeDays} day shelf life
                </span>
              </div>
              <h3 className="mt-2 text-base font-bold text-slate-900">{comp.label}</h3>
            </div>
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section aria-labelledby="faq-heading" className="mt-12">
        <h2 id="faq-heading" className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
          <HelpCircle className="h-5 w-5 text-red-700" aria-hidden="true" />
          <span>Frequently Asked Questions</span>
        </h2>
        <div className="mt-4 space-y-3">
          {FAQS.map((faq) => (
            <details
              key={faq.q}
              className="group rounded-xl border border-slate-200 bg-white p-5 open:border-slate-300"
            >
              <summary className="cursor-pointer list-none font-bold text-slate-900 flex items-center justify-between gap-4">
                <span>{faq.q}</span>
                <span className="text-xs font-semibold text-slate-500 group-open:hidden">Show</span>
                <span className="hidden text-xs font-semibold text-red-700 group-open:inline">
                  Hide
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="mt-10 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex-1 min-w-[220px]">
          <h2 className="text-base font-bold text-slate-900">Ready to schedule a visit?</h2>
          <p className="mt-1 text-sm text-slate-600">
            Book an appointment at a fixed center or complete the optional self-check inside your
            Donor Portal.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/book"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            Book Appointment
          </Link>
          <Link
            href="/donor"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Donor Self-Check Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
