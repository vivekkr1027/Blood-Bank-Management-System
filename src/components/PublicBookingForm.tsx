"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck, CheckCircle2, Info } from "lucide-react";
import { BLOOD_COMPONENTS, type BloodComponent, type DonationCenter, type UserProfile } from "@/lib/types";

const TIME_SLOTS = ["08:30", "09:30", "10:30", "11:30", "13:30", "14:30", "15:30", "16:30"];

export function PublicBookingForm({
  centers,
  initialCenterId,
  user,
  isSupabaseMode,
}: {
  centers: DonationCenter[];
  initialCenterId?: string;
  user: UserProfile | null;
  isSupabaseMode: boolean;
}) {
  const router = useRouter();
  const [minDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [centerId, setCenterId] = useState(
    initialCenterId && centers.some((c) => c.id === initialCenterId)
      ? initialCenterId
      : centers[0]?.id || ""
  );
  const [componentPreference, setComponentPreference] = useState<BloodComponent>("WB");
  const [scheduledDate, setScheduledDate] = useState(() =>
    new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
  );
  const [timeSlot, setTimeSlot] = useState("10:30");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const selectedCenter = centers.find((c) => c.id === centerId);

  async function signInDemoDonorFirst() {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "donor@demo.hemalink.org",
          demoQuickRole: true,
        }),
      });
      if (!res.ok) {
        setErrorMsg("Unable to activate demo donor session.");
        return;
      }
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!user) {
      setErrorMsg("Please sign in or register as a donor to confirm your appointment.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/donor/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          centerId,
          componentPreference,
          scheduledDate,
          timeSlot,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to book appointment.");
        return;
      }
      setSuccessMsg(
        `Appointment confirmed at ${selectedCenter?.name || "selected center"} for ${scheduledDate} at ${timeSlot}.`
      );
      router.refresh();
    } catch {
      setErrorMsg("Network error while booking appointment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-7">
        {!user && (
          <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-5">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
              <div className="flex-1">
                <h2 className="text-sm font-bold text-amber-950">Sign in required to confirm booking</h2>
                <p className="mt-1 text-xs leading-relaxed text-amber-900">
                  We protect donor contact records behind authenticated accounts. Sign in, register a
                  donor profile, or use the synthetic demo donor account below.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {!isSupabaseMode && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void signInDemoDonorFirst()}
                      className="min-h-[40px] rounded-lg bg-amber-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-950"
                    >
                      Continue as Demo Donor (Maya Lin)
                    </button>
                  )}
                  <Link
                    href="/login?next=/book"
                    className="inline-flex min-h-[40px] items-center rounded-lg border border-amber-400 bg-white px-3.5 py-1.5 text-xs font-bold text-amber-950"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex min-h-[40px] items-center rounded-lg border border-amber-400 bg-white px-3.5 py-1.5 text-xs font-bold text-amber-950"
                  >
                    Register Donor Account
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          aria-labelledby="booking-form-title"
        >
          <h2 id="booking-form-title" className="text-xl font-extrabold text-slate-900">
            Schedule Donation Visit
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Final donor eligibility is always confirmed on-site by qualified clinical staff.
          </p>

          <div className="mt-6">
            <div className="field-group">
              <label htmlFor="book-center" className="field-label">
                Donation Center or Mobile Drive <span aria-hidden="true">*</span>
              </label>
              <select
                id="book-center"
                name="centerId"
                required
                value={centerId}
                onChange={(e) => setCenterId(e.target.value)}
                className="field-control"
              >
                {centers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.city} ({c.centerType === "mobile_drive" ? "Drive" : "Fixed"})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="field-group">
                <label htmlFor="book-date" className="field-label">
                  Preferred Date <span aria-hidden="true">*</span>
                </label>
                <input
                  id="book-date"
                  name="scheduledDate"
                  type="date"
                  required
                  min={minDate}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="field-control"
                />
              </div>

              <div className="field-group">
                <label htmlFor="book-slot" className="field-label">
                  Time Slot <span aria-hidden="true">*</span>
                </label>
                <select
                  id="book-slot"
                  name="timeSlot"
                  required
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="field-control"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="book-component" className="field-label">
                Donation Type Preference
              </label>
              <select
                id="book-component"
                name="componentPreference"
                value={componentPreference}
                onChange={(e) => setComponentPreference(e.target.value as BloodComponent)}
                className="field-control"
              >
                {BLOOD_COMPONENTS.filter((c) => ["WB", "RBC", "PLT", "FFP"].includes(c.code)).map(
                  (c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="book-notes" className="field-label">
                Scheduling Notes (Optional)
              </label>
              <textarea
                id="book-notes"
                name="notes"
                rows={2}
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Accessibility needs or timing preference (avoid entering sensitive health details)."
                className="field-control"
              />
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800"
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2.5 rounded-lg border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
              <div>
                <p className="font-bold">{successMsg}</p>
                <Link href="/donor" className="mt-1 inline-block font-semibold underline">
                  Manage your appointment in the Donor Portal →
                </Link>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-red-700 px-5 py-3 text-sm font-bold text-white hover:bg-red-800 disabled:bg-red-400"
          >
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? "Scheduling…" : "Confirm Donation Appointment"}</span>
          </button>
        </form>
      </div>

      <aside className="lg:col-span-5 space-y-4">
        {selectedCenter && (
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Selected Site Details
            </p>
            <h3 className="mt-1 text-lg font-bold text-slate-900">{selectedCenter.name}</h3>
            <p className="mt-2 text-sm text-slate-600">
              {selectedCenter.address}, {selectedCenter.city}
            </p>
            <p className="mt-1 text-sm text-slate-600">{selectedCenter.operatingHours}</p>
            <p className="mt-1 text-sm text-slate-600">Phone: {selectedCenter.phone}</p>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-700">
          <h3 className="font-bold text-slate-900">Before You Arrive</h3>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-600">
            <li>Bring valid government or institutional photo ID.</li>
            <li>Eat a full meal and drink plenty of fluids beforehand.</li>
            <li>Optional general eligibility self-check is available in the Donor Portal.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
