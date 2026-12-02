"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BellRing,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  HeartPulse,
  Lock,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { ConfirmDialog } from "./ConfirmDialog";
import { StatusBadge } from "./StatusBadge";
import { formatConfiguredDate } from "@/lib/format";
import {
  BLOOD_COMPONENTS,
  type AppNotification,
  type AppointmentRecord,
  type BloodComponent,
  type DateFormatOption,
  type DonationCenter,
  type DonationHistoryItem,
  type EligibilityCheckRecord,
  type NotificationChannel,
  type UserProfile,
} from "@/lib/types";

const SLOTS = ["08:30", "09:30", "10:30", "11:30", "13:30", "14:30", "15:30", "16:30"];

export function DonorPortalClient({
  user,
  appointments,
  history,
  eligibilityChecks,
  centers,
  notifications,
  dateFormat,
}: {
  user: UserProfile;
  appointments: AppointmentRecord[];
  history: DonationHistoryItem[];
  eligibilityChecks: EligibilityCheckRecord[];
  centers: DonationCenter[];
  notifications: AppNotification[];
  dateFormat: DateFormatOption;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "appointments" | "eligibility" | "history" | "profile"
  >("appointments");

  // Booking form state
  const [minDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [centerId, setCenterId] = useState(user.preferredCenterId || centers[0]?.id || "");
  const [scheduledDate, setScheduledDate] = useState(() =>
    new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
  );
  const [timeSlot, setTimeSlot] = useState("10:30");
  const [componentPreference, setComponentPreference] = useState<BloodComponent>("WB");

  // Reschedule modal/inline state
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(scheduledDate);
  const [rescheduleSlot, setRescheduleSlot] = useState("11:30");

  // Cancel dialog
  const [cancelTarget, setCancelTarget] = useState<AppointmentRecord | null>(null);

  // Profile & consent preferences
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [preferredChannel, setPreferredChannel] = useState<NotificationChannel>(
    user.preferredChannel
  );
  const [preferredCenterId, setPreferredCenterId] = useState(user.preferredCenterId || "");
  const [consentCommunications, setConsentCommunications] = useState(user.consentCommunications);
  const [consentResearchAnonymized, setConsentResearchAnonymized] = useState(
    user.consentResearchAnonymized
  );
  const [consentEmergencyRecall, setConsentEmergencyRecall] = useState(
    user.consentEmergencyRecall
  );

  // Eligibility self-check
  const [ageConfirmed, setAgeConfirmed] = useState(true);
  const [weightConfirmed, setWeightConfirmed] = useState(true);
  const [feelingWell, setFeelingWell] = useState(true);
  const [recentDonationWithin56Days, setRecentDonationWithin56Days] = useState(false);
  const [recentTattooOrTravelFlag, setRecentTattooOrTravelFlag] = useState(false);

  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function bookAppointment(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/donor/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ centerId, componentPreference, scheduledDate, timeSlot }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Unable to book appointment." });
        return;
      }
      setBanner({ type: "ok", text: "Appointment booked and confirmation notice recorded." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function submitReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!rescheduleId) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/donor/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentId: rescheduleId,
          action: "reschedule",
          scheduledDate: rescheduleDate,
          timeSlot: rescheduleSlot,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Unable to reschedule." });
        return;
      }
      setRescheduleId(null);
      setBanner({ type: "ok", text: "Appointment rescheduled and updated notification sent." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function sendReminder(appointmentId: string) {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/donor/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointmentId, action: "send_reminder" }),
      });
      if (res.ok) {
        setBanner({
          type: "ok",
          text: `Reminder dispatched via ${user.preferredChannel.toUpperCase()} (safe preview without sensitive health data).`,
        });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/donor/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointmentId: cancelTarget.id, action: "cancel" }),
      });
      if (res.ok) {
        setCancelTarget(null);
        setBanner({ type: "ok", text: "Appointment cancelled." });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/donor/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          preferredChannel,
          preferredCenterId: preferredCenterId || null,
          consentCommunications,
          consentResearchAnonymized,
          consentEmergencyRecall,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Unable to save preferences." });
        return;
      }
      setBanner({ type: "ok", text: "Profile, contact preferences, and privacy consents saved." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function submitEligibility(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/donor/eligibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ageConfirmed,
          weightConfirmed,
          feelingWell,
          recentDonationWithin56Days,
          recentTattooOrTravelFlag,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Unable to record self-check." });
        return;
      }
      setBanner({ type: "ok", text: data.disclaimer });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">Donor Portal</p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
            Welcome, {user.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Blood group on record:{" "}
            <strong className="font-mono text-slate-900">{user.bloodGroup || "Pending lab typing"}</strong>{" "}
            · Preferred alerts: <strong className="uppercase">{user.preferredChannel}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Donor portal sections">
          {[
            { id: "appointments", label: "Appointments" },
            { id: "eligibility", label: "Eligibility Guidance" },
            { id: "history", label: "Donation History" },
            { id: "profile", label: "Profile & Privacy" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-bold transition ${
                activeTab === tab.id
                  ? "bg-slate-900 text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {banner && (
        <div
          role={banner.type === "err" ? "alert" : "status"}
          className={`mt-6 rounded-xl border p-4 text-sm font-semibold ${
            banner.type === "err"
              ? "border-red-200 bg-red-50 text-red-900"
              : "border-teal-200 bg-teal-50 text-teal-900"
          }`}
        >
          {banner.text}
        </div>
      )}

      {activeTab === "appointments" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section aria-labelledby="upcoming-appts-heading">
              <h2 id="upcoming-appts-heading" className="text-xl font-extrabold text-slate-900">
                Your Appointments
              </h2>

              {appointments.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                  <p className="text-sm font-semibold text-slate-800">No appointments scheduled.</p>
                  <p className="mt-1 text-xs text-slate-600">
                    Use the booking form to schedule your next donation visit.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 space-y-4">
                  {appointments.map((appt) => (
                    <li
                      key={appt.id}
                      className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-slate-900">
                              {appt.centerName}
                            </h3>
                            <StatusBadge status={appt.status} />
                          </div>
                          <p className="mt-1.5 flex items-center gap-2 text-sm text-slate-700">
                            <Calendar className="h-4 w-4 text-slate-500" aria-hidden="true" />
                            <span>
                              {formatConfiguredDate(appt.scheduledDate, dateFormat)} at{" "}
                              <strong className="font-mono">{appt.timeSlot}</strong> ·{" "}
                              {appt.componentPreference}
                            </span>
                          </p>
                          {appt.reminderSent && (
                            <p className="mt-1 text-xs font-medium text-teal-800">
                              Confirmation / reminder delivered
                            </p>
                          )}
                        </div>

                        {["scheduled", "confirmed"].includes(appt.status) && (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void sendReminder(appt.id)}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                            >
                              <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Send reminder</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setRescheduleId(appt.id);
                                setRescheduleDate(appt.scheduledDate);
                                setRescheduleSlot(appt.timeSlot);
                              }}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                            >
                              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Reschedule</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setCancelTarget(appt)}
                              className="inline-flex min-h-[40px] items-center rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>

                      {rescheduleId === appt.id && (
                        <form
                          onSubmit={(e) => void submitReschedule(e)}
                          className="mt-4 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5"
                        >
                          <div>
                            <label
                              htmlFor={`resched-date-${appt.id}`}
                              className="block text-xs font-bold text-slate-700"
                            >
                              New Date
                            </label>
                            <input
                              id={`resched-date-${appt.id}`}
                              type="date"
                              required
                              min={minDate}
                              value={rescheduleDate}
                              onChange={(e) => setRescheduleDate(e.target.value)}
                              className="mt-1 min-h-[40px] rounded-md border border-slate-400 bg-white px-2.5 text-sm"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`resched-slot-${appt.id}`}
                              className="block text-xs font-bold text-slate-700"
                            >
                              New Time
                            </label>
                            <select
                              id={`resched-slot-${appt.id}`}
                              value={rescheduleSlot}
                              onChange={(e) => setRescheduleSlot(e.target.value)}
                              className="mt-1 min-h-[40px] rounded-md border border-slate-400 bg-white px-2.5 text-sm"
                            >
                              {SLOTS.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>
                          <button
                            type="submit"
                            disabled={busy}
                            className="min-h-[40px] rounded-md bg-slate-900 px-3.5 text-xs font-bold text-white"
                          >
                            Save new time
                          </button>
                          <button
                            type="button"
                            onClick={() => setRescheduleId(null)}
                            className="min-h-[40px] rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"
                          >
                            Dismiss
                          </button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Reminders & Confirmations */}
            <section
              aria-labelledby="reminders-heading"
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <h2 id="reminders-heading" className="text-base font-bold text-slate-900">
                Recent Confirmations &amp; Reminders
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Notification previews omit personal health details for your privacy.
              </p>
              {notifications.length === 0 ? (
                <p className="mt-3 text-sm text-slate-600">No recent notifications.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {notifications.slice(0, 4).map((n) => (
                    <li
                      key={n.id}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{n.title}</span>
                        <span className="text-slate-500">
                          {formatConfiguredDate(n.createdAt, dateFormat)}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-700">{n.previewText}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Quick Book Form */}
          <div className="lg:col-span-5">
            <form
              onSubmit={(e) => void bookAppointment(e)}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <h2 className="text-lg font-extrabold text-slate-900">Book New Appointment</h2>
              <div className="mt-4">
                <div className="field-group">
                  <label htmlFor="donor-center" className="field-label">
                    Center or Drive
                  </label>
                  <select
                    id="donor-center"
                    value={centerId}
                    onChange={(e) => setCenterId(e.target.value)}
                    className="field-control"
                  >
                    {centers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.city})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="field-group">
                    <label htmlFor="donor-date" className="field-label">
                      Date
                    </label>
                    <input
                      id="donor-date"
                      type="date"
                      required
                      min={minDate}
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      className="field-control"
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="donor-slot" className="field-label">
                      Time Slot
                    </label>
                    <select
                      id="donor-slot"
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="field-control"
                    >
                      {SLOTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field-group">
                  <label htmlFor="donor-comp" className="field-label">
                    Component Preference
                  </label>
                  <select
                    id="donor-comp"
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
              </div>

              <button
                type="submit"
                disabled={busy}
                className="min-h-[48px] w-full rounded-lg bg-red-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-800"
              >
                {busy ? "Scheduling…" : "Confirm Appointment"}
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === "eligibility" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={(e) => void submitEligibility(e)}
            className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7"
          >
            <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
              <p>
                <strong>Optional General Guidance Only:</strong> Completing this checklist does not
                grant medical clearance. Qualified staff conduct confidential screening and make all
                final eligibility decisions on-site.
              </p>
            </div>

            <h2 className="mt-5 text-lg font-extrabold text-slate-900">
              Pre-Visit Eligibility Self-Check
            </h2>

            <div className="mt-4 space-y-3 text-sm text-slate-800">
              <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5">
                <input
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={(e) => setAgeConfirmed(e.target.checked)}
                />
                <span>I meet the regional minimum donor age requirement (typically 17+).</span>
              </label>

              <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5">
                <input
                  type="checkbox"
                  checked={weightConfirmed}
                  onChange={(e) => setWeightConfirmed(e.target.checked)}
                />
                <span>I meet the baseline minimum weight guideline (at least 50 kg / 110 lbs).</span>
              </label>

              <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5">
                <input
                  type="checkbox"
                  checked={feelingWell}
                  onChange={(e) => setFeelingWell(e.target.checked)}
                />
                <span>I am feeling healthy and well today without fever or acute illness.</span>
              </label>

              <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5">
                <input
                  type="checkbox"
                  checked={recentDonationWithin56Days}
                  onChange={(e) => setRecentDonationWithin56Days(e.target.checked)}
                />
                <span>I donated whole blood within the past 56 days.</span>
              </label>

              <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5">
                <input
                  type="checkbox"
                  checked={recentTattooOrTravelFlag}
                  onChange={(e) => setRecentTattooOrTravelFlag(e.target.checked)}
                />
                <span>
                  I recently received a tattoo/piercing or traveled to a deferral-review region.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>Save General Guidance Check</span>
            </button>
          </form>

          <aside className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <h2 className="text-base font-bold text-slate-900">Recent Self-Check History</h2>
            {eligibilityChecks.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">No self-checks recorded yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {eligibilityChecks.slice(0, 5).map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        {item.guidanceOutcome === "likely_eligible_pending_staff_review"
                          ? "No common flags noted (pending staff review)"
                          : "Consult staff on-site"}
                      </span>
                      <span className="text-slate-500">
                        {formatConfiguredDate(item.createdAt, dateFormat)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}

      {activeTab === "history" && (
        <section aria-labelledby="history-heading" className="mt-8">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-red-700" aria-hidden="true" />
            <h2 id="history-heading" className="text-xl font-extrabold text-slate-900">
              Donation History
            </h2>
          </div>

          {history.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
              No completed donations on record yet.
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="history-table-caption"
              className="table-wrapper mt-4"
            >
              <table className="data-table stack-mobile">
                <caption id="history-table-caption" className="sr-only">
                  Donor donation history
                </caption>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Collection Site</th>
                    <th>Component</th>
                    <th>Volume</th>
                    <th>Unit Reference</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id}>
                      <th>{formatConfiguredDate(h.donatedAt, dateFormat)}</th>
                      <td data-label="Collection Site">{h.centerName}</td>
                      <td data-label="Component" className="font-mono font-semibold">
                        {h.component}
                      </td>
                      <td data-label="Volume">{h.volumeMl} mL</td>
                      <td data-label="Unit Reference" className="font-mono text-xs">
                        {h.unitCodeMasked}
                      </td>
                      <td data-label="Status">
                        <StatusBadge status={h.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === "profile" && (
        <form
          onSubmit={(e) => void saveProfile(e)}
          className="mt-8 grid gap-8 lg:grid-cols-12"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
            <h2 className="text-lg font-extrabold text-slate-900">
              Profile &amp; Contact Preferences
            </h2>
            <div className="mt-4">
              <div className="field-group">
                <label htmlFor="prof-name" className="field-label">
                  Full name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="field-control"
                />
              </div>
              <div className="field-group">
                <label htmlFor="prof-phone" className="field-label">
                  Phone number
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="field-control"
                />
              </div>
              <div className="field-group">
                <label htmlFor="prof-channel" className="field-label">
                  Preferred notification channel
                </label>
                <select
                  id="prof-channel"
                  value={preferredChannel}
                  onChange={(e) => setPreferredChannel(e.target.value as NotificationChannel)}
                  className="field-control"
                >
                  <option value="email">Email (Safe preview only)</option>
                  <option value="sms">SMS (Safe preview only)</option>
                  <option value="in_app">In-App Portal Alerts</option>
                </select>
              </div>
              <div className="field-group">
                <label htmlFor="prof-center" className="field-label">
                  Preferred collection center
                </label>
                <select
                  id="prof-center"
                  value={preferredCenterId}
                  onChange={(e) => setPreferredCenterId(e.target.value)}
                  className="field-control"
                >
                  <option value="">No preference</option>
                  {centers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-teal-700" aria-hidden="true" />
                <h2 className="text-lg font-extrabold text-slate-900">
                  Consent &amp; Privacy Controls
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Your personal identity and blood group are never shown publicly. Manage how we
                contact you below.
              </p>

              <div className="mt-5 space-y-4 text-sm text-slate-700">
                <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5">
                  <input
                    type="checkbox"
                    checked={consentCommunications}
                    onChange={(e) => setConsentCommunications(e.target.checked)}
                  />
                  <span>
                    <strong className="block text-slate-900">Appointment reminders &amp; confirmations</strong>
                    <span className="text-xs text-slate-600">
                      Allow scheduling reminders via your chosen channel without health details.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5">
                  <input
                    type="checkbox"
                    checked={consentEmergencyRecall}
                    onChange={(e) => setConsentEmergencyRecall(e.target.checked)}
                  />
                  <span>
                    <strong className="block text-slate-900">Urgent regional shortage outreach</strong>
                    <span className="text-xs text-slate-600">
                      Opt in to urgent outreach when your blood type reaches critical regional need.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5">
                  <input
                    type="checkbox"
                    checked={consentResearchAnonymized}
                    onChange={(e) => setConsentResearchAnonymized(e.target.checked)}
                  />
                  <span>
                    <strong className="block text-slate-900">De-identified operational research</strong>
                    <span className="text-xs text-slate-600">
                      Allow strictly anonymized utilization statistics to support regional planning.
                    </span>
                  </span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{busy ? "Saving…" : "Save Preferences & Consents"}</span>
            </button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={cancelTarget !== null}
        title="Cancel donation appointment?"
        description={
          cancelTarget
            ? `Cancel your visit at ${cancelTarget.centerName} on ${cancelTarget.scheduledDate} at ${cancelTarget.timeSlot}?`
            : ""
        }
        confirmLabel="Yes, cancel appointment"
        cancelLabel="Keep appointment"
        destructive
        busy={busy}
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
