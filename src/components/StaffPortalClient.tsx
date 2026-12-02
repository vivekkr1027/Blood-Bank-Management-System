"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  History,
  PackagePlus,
  Send,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { ConfirmDialog } from "./ConfirmDialog";
import {
  canAllocateUnit,
  daysUntilExpiry,
  getAdvisoryCompatibleDonorGroups,
} from "@/lib/compatibility";
import { formatConfiguredDate, formatConfiguredDateTime } from "@/lib/format";
import {
  BLOOD_COMPONENTS,
  BLOOD_GROUPS,
  type AppointmentRecord,
  type AuditLogEntry,
  type BloodComponent,
  type BloodGroup,
  type BloodRequestRecord,
  type DonationCenter,
  type InventoryUnit,
  type RequestMessage,
  type SystemSettings,
  type UserProfile,
} from "@/lib/types";
import type { StaffAlertsSummary } from "@/lib/data-service";

export function StaffPortalClient({
  user,
  inventory,
  requests,
  messagesByRequest,
  appointments,
  centers,
  alerts,
  auditLogs,
  settings,
}: {
  user: UserProfile;
  inventory: InventoryUnit[];
  requests: BloodRequestRecord[];
  messagesByRequest: Record<string, RequestMessage[]>;
  appointments: AppointmentRecord[];
  centers: DonationCenter[];
  alerts: StaffAlertsSummary;
  auditLogs: AuditLogEntry[];
  settings: SystemSettings;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"inventory" | "intake" | "requests" | "audit">("inventory");

  // Inventory filters
  const [groupFilter, setGroupFilter] = useState("all");
  const [compFilter, setCompFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Intake form
  const [intakeCenterId, setIntakeCenterId] = useState(centers[0]?.id || "");
  const [intakeGroup, setIntakeGroup] = useState<BloodGroup>("O+");
  const [intakeComp, setIntakeComp] = useState<BloodComponent>("WB");
  const [intakeVolume, setIntakeVolume] = useState(450);
  const [intakeStorage, setIntakeStorage] = useState("Quarantine Fridge Q1");
  const [intakeApptId, setIntakeApptId] = useState("");

  // Discard prompt
  const [discardTarget, setDiscardTarget] = useState<InventoryUnit | null>(null);
  const [discardReason, setDiscardReason] = useState("Expired shelf life / cold-chain breach");

  // Request review & allocation
  const [selectedReqId, setSelectedReqId] = useState<string>(requests[0]?.id || "");
  const [useAdvisoryCompat, setUseAdvisoryCompat] = useState(true);
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([]);
  const [staffVerifiedCheck, setStaffVerifiedCheck] = useState(false);
  const [staffNote, setStaffNote] = useState("");
  const [replyBody, setReplyBody] = useState("");

  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const filteredInventory = useMemo(() => {
    return inventory.filter((u) => {
      if (groupFilter !== "all" && u.bloodGroup !== groupFilter) return false;
      if (compFilter !== "all" && u.component !== compFilter) return false;
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      return true;
    });
  }, [compFilter, groupFilter, inventory, statusFilter]);

  const activeRequest = requests.find((r) => r.id === selectedReqId) ?? requests[0] ?? null;

  const allocatableCandidates = useMemo(() => {
    if (!activeRequest) return [];
    const advisoryGroups = useAdvisoryCompat
      ? getAdvisoryCompatibleDonorGroups(activeRequest.bloodGroup, activeRequest.component)
      : [activeRequest.bloodGroup];

    return inventory.filter((u) => {
      if (u.component !== activeRequest.component) return false;
      if (!advisoryGroups.includes(u.bloodGroup)) return false;
      return canAllocateUnit(u).allowed;
    });
  }, [activeRequest, inventory, useAdvisoryCompat]);

  async function submitIntake(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/staff/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          centerId: intakeCenterId,
          bloodGroup: intakeGroup,
          component: intakeComp,
          volumeMl: intakeVolume,
          storageLocation: intakeStorage,
          appointmentId: intakeApptId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Failed to log intake." });
        return;
      }
      setBanner({
        type: "ok",
        text: `Unit ${data.unit.unitCode} logged into quarantine pending infectious-disease screening.`,
      });
      setTab("inventory");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function mutateUnit(
    unitId: string,
    action: string,
    extra: Record<string, unknown> = {}
  ) {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/staff/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unitId, action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Unable to update unit." });
        return;
      }
      setBanner({ type: "ok", text: `Updated unit ${data.unit.unitCode} (${data.unit.status}).` });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function allocateToRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!activeRequest) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/staff/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: activeRequest.id,
          action: "allocate_and_confirm",
          unitIds: selectedUnitIds,
          staffVerificationConfirmed: staffVerifiedCheck,
          staffNote: staffNote || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Allocation failed." });
        return;
      }
      setSelectedUnitIds([]);
      setStaffVerifiedCheck(false);
      setStaffNote("");
      setBanner({
        type: "ok",
        text: `Request ${data.request.requestCode} updated to ${data.request.status}.`,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function performRequestAction(
    requestId: string,
    action: "dispatch" | "mark_fulfilled" | "decline"
  ) {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/staff/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          action,
          staffNote: staffNote || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Action failed." });
        return;
      }
      setBanner({
        type: "ok",
        text: `Request ${data.request.requestCode} is now ${data.request.status}.`,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function postReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeRequest || !replyBody.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/requests/${activeRequest.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyBody }),
      });
      if (res.ok) {
        setReplyBody("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">
            Blood Bank Staff &amp; Laboratory Operations
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
            Inventory, Screening &amp; Fulfillment
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Operator: <strong>{user.fullName}</strong> · Expired, quarantined, and reactive-hold
            units are strictly blocked from allocation.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Staff sections">
          {[
            { id: "inventory", label: `Inventory (${inventory.length})`, Icon: FlaskConical },
            { id: "intake", label: "Donation Intake", Icon: PackagePlus },
            { id: "requests", label: `Hospital Requests (${requests.length})`, Icon: ClipboardList },
            { id: "audit", label: "Audit Trail", Icon: History },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id as typeof tab)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
                tab === id
                  ? "bg-slate-900 text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Operational Alerts */}
      <section aria-label="Operational inventory alerts" className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-800" aria-hidden="true" />
            <span>Approaching Expiry (≤ {settings.expiryWarningDays}d)</span>
          </div>
          <p className="mt-1 text-xs text-amber-900">
            {alerts.approachingExpiryUnits.length === 0
              ? "No available units near expiry."
              : alerts.approachingExpiryUnits
                  .map(
                    (u) =>
                      `${u.unitCode} (${u.bloodGroup} ${u.component}, ${daysUntilExpiry(u.expiryDate)}d left)`
                  )
                  .join(" · ")}
          </p>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-red-950">
            <ShieldAlert className="h-4 w-4 text-red-700" aria-hidden="true" />
            <span>Low Stock RBC (&lt; {settings.lowStockThreshold} units)</span>
          </div>
          <p className="mt-1 text-xs text-red-900">
            {alerts.lowStockGroups.length === 0
              ? "All blood groups above threshold."
              : alerts.lowStockGroups.map((g) => `${g.bloodGroup}: ${g.count}`).join(" · ")}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-bold text-slate-900">Quarantine &amp; Expiry Guardrails</p>
          <p className="mt-1 text-xs text-slate-600">
            <strong>{alerts.quarantinedUnits.length}</strong> quarantined/unscreened ·{" "}
            <strong>{alerts.expiredUnits.length}</strong> expired (locked from allocation).
          </p>
        </div>
      </section>

      {banner && (
        <div
          role={banner.type === "err" ? "alert" : "status"}
          className={`mt-5 rounded-xl border p-4 text-sm font-semibold ${
            banner.type === "err"
              ? "border-red-200 bg-red-50 text-red-900"
              : "border-teal-200 bg-teal-50 text-teal-900"
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* TAB 1: INVENTORY */}
      {tab === "inventory" && (
        <section className="mt-8" aria-labelledby="inv-table-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="inv-table-heading" className="text-xl font-extrabold text-slate-900">
              Unit-Level Cold-Chain Inventory
            </h2>
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Filter by blood group"
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="all">All groups</option>
                {BLOOD_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by component"
                value={compFilter}
                onChange={(e) => setCompFilter(e.target.value)}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="all">All components</option>
                {BLOOD_COMPONENTS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by unit status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="all">All statuses</option>
                <option value="available">Available</option>
                <option value="quarantined">Quarantined</option>
                <option value="reserved">Reserved</option>
                <option value="dispatched">Dispatched</option>
                <option value="returned">Returned</option>
                <option value="expired">Expired</option>
                <option value="discarded">Discarded</option>
              </select>
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="staff-inv-caption"
            className="table-wrapper mt-4"
          >
            <table className="data-table stack-mobile">
              <caption id="staff-inv-caption" className="sr-only">
                Blood inventory units
              </caption>
              <thead>
                <tr>
                  <th>Unit Code</th>
                  <th>Group / Comp</th>
                  <th>Collection / Expiry</th>
                  <th>Storage Location</th>
                  <th>Screening</th>
                  <th>Status</th>
                  <th>Staff Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInventory.map((unit) => {
                  const daysLeft = daysUntilExpiry(unit.expiryDate);
                  return (
                    <tr key={unit.id}>
                      <th className="font-mono text-xs">{unit.unitCode}</th>
                      <td data-label="Group / Comp">
                        <span className="font-mono font-bold text-slate-900">{unit.bloodGroup}</span>{" "}
                        {unit.component} · {unit.volumeMl} mL
                      </td>
                      <td data-label="Dates" className="text-xs">
                        <div>Col: {formatConfiguredDate(unit.collectionDate, settings.dateFormat)}</div>
                        <div className={daysLeft <= settings.expiryWarningDays ? "font-bold text-amber-800" : ""}>
                          Exp: {formatConfiguredDate(unit.expiryDate, settings.dateFormat)} ({daysLeft}d)
                        </div>
                      </td>
                      <td data-label="Location" className="text-xs">
                        <div>{unit.storageLocation}</div>
                        <div className="text-slate-500">{unit.centerName}</div>
                      </td>
                      <td data-label="Screening">
                        <StatusBadge status={unit.screeningStatus} />
                      </td>
                      <td data-label="Status">
                        <StatusBadge status={unit.status} />
                      </td>
                      <td data-label="Actions">
                        <div className="flex flex-wrap gap-1.5">
                          {unit.screeningStatus === "pending_screening" && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void mutateUnit(unit.id, "clear_screening")}
                                className="rounded-md bg-teal-700 px-2.5 py-1 text-xs font-bold text-white hover:bg-teal-800"
                              >
                                Clear Screening
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void mutateUnit(unit.id, "mark_reactive_hold")}
                                className="rounded-md border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-800"
                              >
                                Reactive Hold
                              </button>
                            </>
                          )}

                          {unit.status === "available" && unit.component === "WB" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void mutateUnit(unit.id, "process_component", {
                                  newComponent: "RBC",
                                })
                              }
                              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
                            >
                              Separate to RBC
                            </button>
                          )}

                          {(unit.status === "dispatched" || unit.status === "reserved") && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void mutateUnit(unit.id, "return_to_stock")}
                              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
                            >
                              Log Return
                            </button>
                          )}

                          {!["discarded", "dispatched"].includes(unit.status) && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setDiscardTarget(unit)}
                              className="rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-50"
                            >
                              Discard
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: DONATION INTAKE */}
      {tab === "intake" && (
        <section className="mt-8 max-w-2xl" aria-labelledby="intake-heading">
          <form
            onSubmit={(e) => void submitIntake(e)}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <h2 id="intake-heading" className="text-xl font-extrabold text-slate-900">
              Log Donation Collection Intake
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Newly logged collections enter <strong>quarantined</strong> status with{" "}
              <strong>pending screening</strong> and cannot be allocated until cleared.
            </p>

            <div className="mt-5">
              <div className="field-group">
                <label htmlFor="intake-center" className="field-label">
                  Collection Center
                </label>
                <select
                  id="intake-center"
                  value={intakeCenterId}
                  onChange={(e) => setIntakeCenterId(e.target.value)}
                  className="field-control"
                >
                  {centers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="field-group">
                  <label htmlFor="intake-bg" className="field-label">
                    Blood Group
                  </label>
                  <select
                    id="intake-bg"
                    value={intakeGroup}
                    onChange={(e) => setIntakeGroup(e.target.value as BloodGroup)}
                    className="field-control font-mono"
                  >
                    {BLOOD_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <label htmlFor="intake-comp" className="field-label">
                    Component
                  </label>
                  <select
                    id="intake-comp"
                    value={intakeComp}
                    onChange={(e) => setIntakeComp(e.target.value as BloodComponent)}
                    className="field-control"
                  >
                    {BLOOD_COMPONENTS.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <label htmlFor="intake-vol" className="field-label">
                    Volume (mL)
                  </label>
                  <input
                    id="intake-vol"
                    type="number"
                    min={30}
                    max={600}
                    required
                    value={intakeVolume}
                    onChange={(e) => setIntakeVolume(Number(e.target.value))}
                    className="field-control"
                  />
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="intake-storage" className="field-label">
                  Quarantine Storage Location
                </label>
                <input
                  id="intake-storage"
                  type="text"
                  required
                  value={intakeStorage}
                  onChange={(e) => setIntakeStorage(e.target.value)}
                  className="field-control"
                />
              </div>

              <div className="field-group">
                <label htmlFor="intake-appt" className="field-label">
                  Link Scheduled Appointment (Optional)
                </label>
                <select
                  id="intake-appt"
                  value={intakeApptId}
                  onChange={(e) => setIntakeApptId(e.target.value)}
                  className="field-control"
                >
                  <option value="">Walk-in / unlinked</option>
                  {appointments
                    .filter((a) => ["scheduled", "confirmed"].includes(a.status))
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.donorName} · {a.scheduledDate} {a.timeSlot} ({a.centerName})
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="min-h-[48px] w-full rounded-lg bg-red-700 px-5 py-3 text-sm font-bold text-white hover:bg-red-800"
            >
              {busy ? "Logging…" : "Log Unit into Quarantine"}
            </button>
          </form>
        </section>
      )}

      {/* TAB 3: HOSPITAL REQUEST REVIEW & FULFILLMENT */}
      {tab === "requests" && (
        <section className="mt-8 grid gap-8 lg:grid-cols-12" aria-labelledby="staff-req-heading">
          <div className="lg:col-span-5 space-y-3">
            <h2 id="staff-req-heading" className="text-xl font-extrabold text-slate-900">
              Incoming Hospital Requests
            </h2>
            {requests.map((req) => (
              <button
                key={req.id}
                type="button"
                onClick={() => {
                  setSelectedReqId(req.id);
                  setSelectedUnitIds([]);
                  setStaffVerifiedCheck(false);
                }}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  activeRequest?.id === req.id
                    ? "border-red-700 bg-red-50/50"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-red-700">
                    {req.requestCode}
                  </span>
                  <StatusBadge status={req.status} />
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {req.hospitalName} — {req.quantityUnits}× {req.bloodGroup} {req.component}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Urgency: <strong className="uppercase">{req.urgency}</strong> · Allocated:{" "}
                  {req.allocatedUnits}/{req.quantityUnits}
                </p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7">
            {activeRequest ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <p className="font-mono text-xs font-bold text-red-700">
                      {activeRequest.requestCode}
                    </p>
                    <h3 className="text-xl font-extrabold text-slate-900">
                      {activeRequest.hospitalName}
                    </h3>
                    <p className="mt-1 text-sm text-slate-700">
                      Requested: <strong>{activeRequest.quantityUnits}×</strong>{" "}
                      <span className="font-mono font-bold">{activeRequest.bloodGroup}</span>{" "}
                      {activeRequest.component} · Delivery: {activeRequest.deliveryLocation}
                    </p>
                  </div>
                  <StatusBadge status={activeRequest.status} />
                </div>

                {/* Allocation Form */}
                {!["dispatched", "fulfilled", "cancelled", "declined"].includes(
                  activeRequest.status
                ) && (
                  <form onSubmit={(e) => void allocateToRequest(e)} className="space-y-4">
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                      <strong>Advisory Compatibility Filter Only:</strong> The unit filter below
                      narrows cleared, non-expired options. Qualified laboratory staff must perform
                      serological crossmatch and approve every allocation.
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        Select Cleared, Non-Expired Units ({allocatableCandidates.length} eligible)
                      </span>
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={useAdvisoryCompat}
                          onChange={(e) => setUseAdvisoryCompat(e.target.checked)}
                        />
                        <span>Include advisory ABO/Rh compatible</span>
                      </label>
                    </div>

                    {allocatableCandidates.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-300 p-4 text-xs text-slate-600">
                        No cleared, non-expired {activeRequest.component} units match this filter.
                      </p>
                    ) : (
                      <ul className="max-h-48 space-y-2 overflow-auto">
                        {allocatableCandidates.map((u) => {
                          const checked = selectedUnitIds.includes(u.id);
                          return (
                            <li key={u.id}>
                              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-xs hover:bg-slate-50">
                                <span className="flex items-center gap-2.5">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) =>
                                      setSelectedUnitIds((prev) =>
                                        e.target.checked
                                          ? [...prev, u.id]
                                          : prev.filter((id) => id !== u.id)
                                      )
                                    }
                                  />
                                  <span className="font-mono font-bold text-slate-900">
                                    {u.unitCode}
                                  </span>
                                  <span className="font-mono font-semibold text-red-700">
                                    {u.bloodGroup}
                                  </span>
                                  <span>{u.storageLocation}</span>
                                </span>
                                <span className="text-slate-600">
                                  Exp {formatConfiguredDate(u.expiryDate, settings.dateFormat)}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    <div>
                      <label htmlFor="staff-verify-note" className="field-label text-xs">
                        Verification / Crossmatch Note
                      </label>
                      <input
                        id="staff-verify-note"
                        type="text"
                        value={staffNote}
                        onChange={(e) => setStaffNote(e.target.value)}
                        placeholder="Crossmatch verified by MLS…"
                        className="field-control mt-1 w-full"
                      />
                    </div>

                    <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-800">
                      <input
                        type="checkbox"
                        checked={staffVerifiedCheck}
                        onChange={(e) => setStaffVerifiedCheck(e.target.checked)}
                      />
                      <span>
                        I verify that serological compatibility/crossmatch checks are complete and
                        approve allocation of the selected cleared units.
                      </span>
                    </label>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={busy || selectedUnitIds.length === 0}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:bg-slate-300"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Allocate &amp; Confirm Availability</span>
                      </button>

                      {activeRequest.allocatedUnits > 0 && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void performRequestAction(activeRequest.id, "dispatch")}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                        >
                          <Truck className="h-4 w-4" aria-hidden="true" />
                          <span>Dispatch Reserved Units</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void performRequestAction(activeRequest.id, "decline")}
                        className="inline-flex min-h-[44px] items-center rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-800"
                      >
                        Decline Request
                      </button>
                    </div>
                  </form>
                )}

                {activeRequest.status === "dispatched" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void performRequestAction(activeRequest.id, "mark_fulfilled")}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Mark Request Fulfilled</span>
                  </button>
                )}

                {/* Communication Thread */}
                <div className="border-t border-slate-200 pt-4">
                  <h4 className="text-sm font-bold text-slate-900">Hospital Communication</h4>
                  <ul className="mt-2 max-h-44 space-y-2 overflow-auto">
                    {(messagesByRequest[activeRequest.id] ?? []).map((m) => (
                      <li
                        key={m.id}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs"
                      >
                        <span className="font-bold text-slate-900">
                          {m.senderName} ({m.senderRole}):
                        </span>{" "}
                        {m.body}
                      </li>
                    ))}
                  </ul>
                  <form onSubmit={(e) => void postReply(e)} className="mt-3 flex gap-2">
                    <label htmlFor="staff-reply" className="sr-only">
                      Reply to hospital
                    </label>
                    <input
                      id="staff-reply"
                      type="text"
                      required
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder="Post update to hospital…"
                      className="field-control flex-1"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex min-h-[48px] items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-bold text-white"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>Send</span>
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                Select a hospital request to review.
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 4: AUDIT TRAIL */}
      {tab === "audit" && (
        <section className="mt-8" aria-labelledby="staff-audit-heading">
          <h2 id="staff-audit-heading" className="text-xl font-extrabold text-slate-900">
            Timestamped Operational Audit Trail
          </h2>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="staff-audit-caption"
            className="table-wrapper mt-4"
          >
            <table className="data-table stack-mobile">
              <caption id="staff-audit-caption" className="sr-only">
                Inventory and request audit logs
              </caption>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Summary</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <th className="font-mono text-xs">
                      {formatConfiguredDateTime(log.createdAt, settings)}
                    </th>
                    <td data-label="Actor" className="text-xs">
                      {log.actorName} ({log.actorRole})
                    </td>
                    <td data-label="Action" className="font-mono text-xs font-bold text-slate-800">
                      {log.action}
                    </td>
                    <td data-label="Entity" className="font-mono text-xs">
                      {log.entityId}
                    </td>
                    <td data-label="Summary" className="text-xs">
                      {log.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ConfirmDialog
        open={discardTarget !== null}
        title="Record unit discard?"
        description={
          discardTarget
            ? `Discard unit ${discardTarget.unitCode} (${discardTarget.bloodGroup} ${discardTarget.component})? This permanently removes the unit from allocatable inventory.`
            : ""
        }
        confirmLabel="Confirm discard"
        cancelLabel="Cancel"
        destructive
        busy={busy}
        onConfirm={async () => {
          if (!discardTarget) return;
          const target = discardTarget;
          setDiscardTarget(null);
          await mutateUnit(target.id, "discard", { discardReason });
        }}
        onCancel={() => setDiscardTarget(null)}
      >
        <label htmlFor="discard-reason-input" className="block text-xs font-bold text-slate-800">
          Discard reason (recorded in audit log)
        </label>
        <input
          id="discard-reason-input"
          type="text"
          required
          value={discardReason}
          onChange={(e) => setDiscardReason(e.target.value)}
          className="field-control mt-1 w-full"
        />
      </ConfirmDialog>
    </div>
  );
}
