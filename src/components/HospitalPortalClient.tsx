"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, MessageSquare, PlusCircle, Send, ShieldAlert, Users } from "lucide-react";
import { ConfirmDialog } from "./ConfirmDialog";
import { StatusBadge } from "./StatusBadge";
import { formatConfiguredDateTime } from "@/lib/format";
import {
  BLOOD_COMPONENTS,
  BLOOD_GROUPS,
  type BloodComponent,
  type BloodGroup,
  type BloodRequestRecord,
  type HospitalFacility,
  type RequestMessage,
  type RequestUrgency,
  type SystemSettings,
  type UserProfile,
} from "@/lib/types";

export function HospitalPortalClient({
  user,
  hospital,
  authorizedUsers,
  requests,
  messagesByRequest,
  settings,
}: {
  user: UserProfile;
  hospital: HospitalFacility | null;
  authorizedUsers: Omit<
    UserProfile,
    "consentCommunications" | "consentResearchAnonymized" | "consentEmergencyRecall"
  >[];
  requests: BloodRequestRecord[];
  messagesByRequest: Record<string, RequestMessage[]>;
  settings: SystemSettings;
}) {
  const router = useRouter();
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O-");
  const [component, setComponent] = useState<BloodComponent>("RBC");
  const [quantityUnits, setQuantityUnits] = useState(2);
  const [urgency, setUrgency] = useState<RequestUrgency>("routine");
  const [deliveryLocation, setDeliveryLocation] = useState("Transfusion Lab Window B");
  const [requiredBy, setRequiredBy] = useState(() => {
    const d = new Date(Date.now() + 8 * 3600000);
    return d.toISOString().slice(0, 16);
  });
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedRequestId, setSelectedRequestId] = useState<string>(requests[0]?.id || "");
  const [messageBody, setMessageBody] = useState("");
  const [cancelTarget, setCancelTarget] = useState<BloodRequestRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const filteredRequests = requests.filter((r) =>
    statusFilter === "all" ? true : r.status === statusFilter
  );
  const activeRequest =
    requests.find((r) => r.id === selectedRequestId) ?? filteredRequests[0] ?? null;

  async function submitBloodRequest(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/hospital/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bloodGroup,
          component,
          quantityUnits,
          urgency,
          deliveryLocation,
          requiredBy: new Date(requiredBy).toISOString(),
          clinicalNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Unable to submit blood request." });
        return;
      }
      setSelectedRequestId(data.request.id);
      setClinicalNotes("");
      setBanner({
        type: "ok",
        text: `Request ${data.request.requestCode} submitted. Stock is NOT reserved until blood bank staff verify compatibility and confirm allocation.`,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function postMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!activeRequest || !messageBody.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/requests/${activeRequest.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: messageBody }),
      });
      if (res.ok) {
        setMessageBody("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function confirmCancelRequest() {
    if (!cancelTarget) return;
    setBusy(true);
    try {
      const res = await fetch("/api/hospital/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: cancelTarget.id, action: "cancel" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Unable to cancel request." });
      } else {
        setBanner({ type: "ok", text: `Request ${cancelTarget.requestCode} cancelled.` });
      }
      setCancelTarget(null);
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
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">Hospital Portal</p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
            {hospital?.name || "Hospital Transfusion Desk"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Facility Code: <strong className="font-mono">{hospital?.facilityCode || "—"}</strong> ·
            Signed in as <strong>{user.fullName}</strong>
          </p>
        </div>
        {hospital && <StatusBadge status={hospital.approvalStatus} label="Verified Facility" />}
      </div>

      {/* Clinical Guardrail Banner */}
      <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
          <p>
            <strong>Availability Confirmation Policy:</strong> Submitting a blood request does not
            reserve or promise unit availability. Units are only committed once blood bank staff
            confirm serological compatibility and update the request status to{" "}
            <strong>Confirmed</strong> or <strong>Dispatched</strong>. For Massive Transfusion or
            immediate needs, call <strong className="font-mono">{settings.urgentHotline}</strong>.
          </p>
        </div>
      </div>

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

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Request Form */}
        <section className="lg:col-span-5" aria-labelledby="new-req-heading">
          <form
            onSubmit={(e) => void submitBloodRequest(e)}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-red-700" aria-hidden="true" />
              <h2 id="new-req-heading" className="text-lg font-extrabold text-slate-900">
                Submit Blood Request
              </h2>
            </div>

            <div className="mt-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field-group">
                  <label htmlFor="req-group" className="field-label">
                    Blood Group
                  </label>
                  <select
                    id="req-group"
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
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
                  <label htmlFor="req-comp" className="field-label">
                    Component
                  </label>
                  <select
                    id="req-comp"
                    value={component}
                    onChange={(e) => setComponent(e.target.value as BloodComponent)}
                    className="field-control"
                  >
                    {BLOOD_COMPONENTS.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field-group">
                  <label htmlFor="req-qty" className="field-label">
                    Quantity (Units)
                  </label>
                  <input
                    id="req-qty"
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={quantityUnits}
                    onChange={(e) => setQuantityUnits(Number(e.target.value))}
                    className="field-control"
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="req-urgency" className="field-label">
                    Urgency
                  </label>
                  <select
                    id="req-urgency"
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value as RequestUrgency)}
                    className="field-control"
                  >
                    <option value="routine">Routine</option>
                    <option value="urgent">Urgent</option>
                    <option value="massive_transfusion">Massive Transfusion</option>
                  </select>
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="req-delivery" className="field-label">
                  Delivery Location / Ward
                </label>
                <input
                  id="req-delivery"
                  type="text"
                  required
                  value={deliveryLocation}
                  onChange={(e) => setDeliveryLocation(e.target.value)}
                  className="field-control"
                />
              </div>

              <div className="field-group">
                <label htmlFor="req-by" className="field-label">
                  Required By
                </label>
                <input
                  id="req-by"
                  type="datetime-local"
                  required
                  value={requiredBy}
                  onChange={(e) => setRequiredBy(e.target.value)}
                  className="field-control"
                />
              </div>

              <div className="field-group">
                <label htmlFor="req-notes" className="field-label">
                  Operational Notes (Avoid patient identifiers)
                </label>
                <textarea
                  id="req-notes"
                  rows={2}
                  maxLength={400}
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  placeholder="Crossmatch tube status, courier bay instructions..."
                  className="field-control"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="min-h-[48px] w-full rounded-lg bg-red-700 px-5 py-3 text-sm font-bold text-white hover:bg-red-800 disabled:bg-red-400"
            >
              {busy ? "Submitting…" : "Submit Request for Staff Review"}
            </button>
          </form>

          {/* Hospital Profile & Authorized Users */}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-slate-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">Hospital Profile &amp; Team</h2>
            </div>
            {hospital && (
              <dl className="mt-3 space-y-1 text-xs text-slate-600">
                <p>
                  <strong>Address:</strong> {hospital.address}, {hospital.city}
                </p>
                <p>
                  <strong>Transfusion Lab Email:</strong> {hospital.transfusionLabEmail}
                </p>
                <p>
                  <strong>Phone:</strong> {hospital.contactPhone}
                </p>
              </dl>
            )}
            <div className="mt-4 border-t border-slate-200 pt-3">
              <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Users className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <span>Authorized Hospital Users ({authorizedUsers.length})</span>
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                {authorizedUsers.map((u) => (
                  <li key={u.id} className="flex items-center justify-between">
                    <span>{u.fullName}</span>
                    <StatusBadge status={u.approvalStatus} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Request Tracking, History, and Staff Messaging */}
        <section className="lg:col-span-7 space-y-6" aria-labelledby="req-history-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="req-history-heading" className="text-xl font-extrabold text-slate-900">
              Request Tracking &amp; History
            </h2>
            <select
              aria-label="Filter requests by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold"
            >
              <option value="all">All statuses ({requests.length})</option>
              <option value="submitted">Submitted</option>
              <option value="under_review">Under review</option>
              <option value="confirmed">Confirmed</option>
              <option value="dispatched">Dispatched</option>
              <option value="fulfilled">Fulfilled</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {filteredRequests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
              No blood requests match the selected filter.
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="hosp-requests-caption"
              className="table-wrapper"
            >
              <table className="data-table stack-mobile">
                <caption id="hosp-requests-caption" className="sr-only">
                  Hospital blood requests
                </caption>
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Product</th>
                    <th>Urgency</th>
                    <th>Allocation</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((req) => (
                    <tr
                      key={req.id}
                      className={activeRequest?.id === req.id ? "bg-red-50/40" : undefined}
                    >
                      <th>
                        <button
                          type="button"
                          onClick={() => setSelectedRequestId(req.id)}
                          className="font-mono text-left font-bold text-red-700 hover:underline"
                        >
                          {req.requestCode}
                        </button>
                      </th>
                      <td data-label="Product">
                        <span className="font-mono font-bold">{req.bloodGroup}</span> {req.component}{" "}
                        × {req.quantityUnits}
                      </td>
                      <td data-label="Urgency">
                        <StatusBadge status={req.urgency} />
                      </td>
                      <td data-label="Allocation" className="font-mono text-xs">
                        {req.allocatedUnits}/{req.quantityUnits} units
                      </td>
                      <td data-label="Status">
                        <StatusBadge status={req.status} />
                      </td>
                      <td data-label="Action">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedRequestId(req.id)}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                          >
                            Messages
                          </button>
                          {!["dispatched", "fulfilled", "cancelled", "declined"].includes(
                            req.status
                          ) && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(req)}
                              className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Selected Request Detail & Staff Thread */}
          {activeRequest && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <p className="font-mono text-xs font-bold text-red-700">
                    {activeRequest.requestCode}
                  </p>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {activeRequest.quantityUnits}× {activeRequest.bloodGroup} {activeRequest.component}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Delivery: {activeRequest.deliveryLocation} · Required by:{" "}
                    {formatConfiguredDateTime(activeRequest.requiredBy, settings)}
                  </p>
                </div>
                <StatusBadge status={activeRequest.status} />
              </div>

              {activeRequest.staffVerificationNote && (
                <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  <strong>Staff Status Note:</strong> {activeRequest.staffVerificationNote}
                </p>
              )}

              <div className="mt-5">
                <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <MessageSquare className="h-4 w-4 text-slate-600" aria-hidden="true" />
                  <span>Communication with Blood Bank Staff</span>
                </h4>
                <ul className="mt-3 space-y-2.5 max-h-60 overflow-auto">
                  {(messagesByRequest[activeRequest.id] ?? []).map((msg) => (
                    <li
                      key={msg.id}
                      className={`rounded-xl border p-3 text-xs ${
                        msg.senderRole === "hospital"
                          ? "border-slate-200 bg-slate-50"
                          : "border-teal-200 bg-teal-50/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          {msg.senderName} ({msg.senderRole})
                        </span>
                        <span className="text-slate-500">
                          {formatConfiguredDateTime(msg.createdAt, settings)}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-700">{msg.body}</p>
                    </li>
                  ))}
                  {(messagesByRequest[activeRequest.id] ?? []).length === 0 && (
                    <li className="text-xs text-slate-500">No messages yet on this request.</li>
                  )}
                </ul>

                <form onSubmit={(e) => void postMessage(e)} className="mt-4 flex gap-2">
                  <label htmlFor="hosp-msg-input" className="sr-only">
                    Message blood bank staff
                  </label>
                  <input
                    id="hosp-msg-input"
                    type="text"
                    required
                    value={messageBody}
                    onChange={(e) => setMessageBody(e.target.value)}
                    placeholder="Send courier update or crossmatch note to staff…"
                    className="field-control flex-1"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-sm font-bold text-white hover:bg-slate-800"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={cancelTarget !== null}
        title="Cancel hospital blood request?"
        description={
          cancelTarget
            ? `Cancel ${cancelTarget.requestCode} (${cancelTarget.quantityUnits}× ${cancelTarget.bloodGroup} ${cancelTarget.component})? Any reserved units will be released back to available inventory.`
            : ""
        }
        confirmLabel="Cancel request"
        cancelLabel="Keep request"
        destructive
        busy={busy}
        onConfirm={confirmCancelRequest}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
