import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarCheck,
  Clock,
  HeartHandshake,
  MapPin,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  getPublicCenters,
  getPublicInventoryLevels,
  getSystemSettings,
} from "@/lib/data-service";
import { StatusBadge } from "@/components/StatusBadge";

async function LiveSupplyOverview() {
  await connection();
  const [levels, settings] = await Promise.all([
    getPublicInventoryLevels(),
    getSystemSettings(),
  ]);

  return (
    <section
      aria-labelledby="supply-heading"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">
            Regional Network Summary
          </p>
          <h2 id="supply-heading" className="mt-1 text-2xl font-extrabold text-slate-900">
            Aggregate Cleared Blood Supply
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Public aggregate unit counts of cleared, non-expired inventory across our regional
            network. Personal donor details and storage unit locations are never publicly exposed.
          </p>
        </div>
        <Link
          href="/book"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <span>Schedule a donation</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {levels.map((item) => (
          <div
            key={item.bloodGroup}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xl font-extrabold text-slate-900">
                {item.bloodGroup}
              </span>
              <Activity className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </div>
            <div className="mt-3">
              <p className="font-mono text-2xl font-bold text-slate-900">
                {item.availableUnits}
              </p>
              <p className="text-xs text-slate-500">cleared units</p>
            </div>
            <div className="mt-3">
              <StatusBadge status={item.status} />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-red-200 bg-red-50/70 p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-red-700" aria-hidden="true" />
            <div>
              <h3 className="text-base font-bold text-red-950">
                Urgent Hospital Blood Request Guidance
              </h3>
              <p className="mt-1 max-w-3xl text-sm text-red-900">
                For emergency or Massive Transfusion Protocol needs, call our 24/7 clinical
                dispatch desk at{" "}
                <strong className="font-mono">{settings.urgentHotline}</strong> immediately after
                submitting an online request. Availability is never guaranteed until qualified blood
                bank staff verify compatibility and confirm unit allocation.
              </p>
            </div>
          </div>
          <Link
            href="/contact"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>Urgent Protocol</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

async function FeaturedCentersSection() {
  await connection();
  const centers = await getPublicCenters();

  return (
    <section
      aria-labelledby="centers-preview-heading"
      className="border-t border-slate-200 bg-white py-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
              Collection Network
            </p>
            <h2 id="centers-preview-heading" className="mt-1 text-2xl font-extrabold text-slate-900">
              Donation Centers &amp; Upcoming Drives
            </h2>
          </div>
          <Link
            href="/centers"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-red-700 hover:underline"
          >
            <span>Search all {centers.length} active locations</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {centers.slice(0, 3).map((center) => (
            <article
              key={center.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-white px-2.5 py-1 text-xs font-bold text-slate-700 border border-slate-200">
                    {center.centerType === "mobile_drive" ? "Mobile Drive" : "Fixed Center"}
                  </span>
                  <span className="text-xs font-medium text-slate-600">{center.region}</span>
                </div>
                <h3 className="mt-3 text-lg font-bold text-slate-900">{center.name}</h3>
                <p className="mt-1.5 flex items-start gap-1.5 text-sm text-slate-600">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                  <span>
                    {center.address}, {center.city}
                  </span>
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                  <Clock className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                  <span>{center.operatingHours}</span>
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-3">
                <span className="text-xs font-semibold text-slate-600">
                  Capacity: {center.dailyCapacity}/day
                </span>
                <Link
                  href={`/book?centerId=${center.id}`}
                  className="inline-flex min-h-[40px] items-center rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Book slot
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const steps = [
    {
      num: "01",
      title: "Check Guidance & Book",
      desc: "Review general eligibility criteria, choose a nearby fixed center or mobile drive, and reserve a time slot.",
      Icon: CalendarCheck,
    },
    {
      num: "02",
      title: "On-Site Clinical Screening",
      desc: "Qualified medical staff verify identity, check vitals and hemoglobin, and make the final eligibility determination.",
      Icon: ShieldCheck,
    },
    {
      num: "03",
      title: "Safe Collection & Rest",
      desc: "A single sterile collection typically takes 8–10 minutes, followed by hydration and brief post-donation observation.",
      Icon: HeartHandshake,
    },
    {
      num: "04",
      title: "Lab Testing & Hospital Dispatch",
      desc: "Every unit stays quarantined until infectious-disease screening clears, then is crossmatch-allocated to hospitals.",
      Icon: Building2,
    },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-20">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-800">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Traceable Donation, Hospital Fulfillment &amp; Cold-Chain Oversight</span>
            </span>
            <h1
              className="mt-4 font-extrabold tracking-tight text-slate-900"
              style={{ fontSize: "clamp(2rem, 1.4rem + 2.2vw, 3.25rem)", lineHeight: 1.12 }}
            >
              Safe blood supply, coordinated from donor chair to hospital bedside.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              HemaLink connects volunteer blood donors, verified hospital transfusion services, and
              blood bank laboratory teams on one role-secured platform.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/book"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-red-700 px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-red-800"
              >
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                <span>Book a Donation</span>
              </Link>
              <Link
                href="/centers"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>Find Centers &amp; Drives</span>
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-100"
              >
                <Building2 className="h-4 w-4" aria-hidden="true" />
                <span>Hospital &amp; Staff Sign In</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">Role-Based Network Portals</h2>
              <p className="mt-1 text-sm text-slate-600">
                Dedicated workflows with server-enforced access control and approval verification.
              </p>
              <ul className="mt-5 space-y-3">
                <li className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <p className="text-sm font-bold text-slate-900">Donors</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Manage appointments, reminders, privacy consents, and general eligibility checks.
                  </p>
                </li>
                <li className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <p className="text-sm font-bold text-slate-900">Verified Hospitals &amp; Clinics</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Submit component requests, track staff confirmation, and coordinate delivery.
                  </p>
                </li>
                <li className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <p className="text-sm font-bold text-slate-900">Blood Bank Staff &amp; Admins</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Quarantine intake, screening clearance, expiry alerts, verified allocation, and
                    audit logs.
                  </p>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Aggregate Public Inventory */}
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-12">
            <div className="h-44 animate-pulse rounded-xl bg-slate-200" />
          </div>
        }
      >
        <LiveSupplyOverview />
      </Suspense>

      {/* How Donation Works */}
      <section
        aria-labelledby="how-it-works-heading"
        className="border-t border-slate-200 bg-slate-50 py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-red-700">
              End-to-End Safety
            </p>
            <h2 id="how-it-works-heading" className="mt-1 text-2xl font-extrabold text-slate-900">
              How Donation &amp; Clinical Verification Work
            </h2>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ num, title, desc, Icon }) => (
              <div
                key={num}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-red-700">STEP {num}</span>
                  <Icon className="h-5 w-5 text-slate-700" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Centers */}
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-12">
            <div className="h-52 animate-pulse rounded-xl bg-slate-200" />
          </div>
        }
      >
        <FeaturedCentersSection />
      </Suspense>
    </div>
  );
}
