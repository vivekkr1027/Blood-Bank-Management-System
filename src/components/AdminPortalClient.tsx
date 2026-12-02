"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Download,
  FileBarChart2,
  MapPin,
  RotateCcw,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { ConfirmDialog } from "./ConfirmDialog";
import { StatusBadge } from "./StatusBadge";
import { daysUntilExpiry, isUnitExpired } from "@/lib/compatibility";
import { formatConfiguredDate, formatConfiguredDateTime } from "@/lib/format";
import type {
  AppointmentRecord,
  AuditLogEntry,
  BloodRequestRecord,
  DateFormatOption,
  DonationCenter,
  HospitalFacility,
  InventoryUnit,
  SystemSettings,
  UserProfile,
  UserRole,
} from "@/lib/types";

export function AdminPortalClient({
  currentUser,
  users,
  hospitals,
  centers,
  inventory,
  requests,
  appointments,
  auditLogs,
  settings,
  isSupabaseMode,
}: {
  currentUser: UserProfile;
  users: UserProfile[];
  hospitals: HospitalFacility[];
  centers: DonationCenter[];
  inventory: InventoryUnit[];
  requests: BloodRequestRecord[];
  appointments: AppointmentRecord[];
  auditLogs: AuditLogEntry[];
  settings: SystemSettings;
  isSupabaseMode: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<
    "overview" | "approvals" | "centers" | "reports" | "audit" | "settings"
  >("overview");

  // New center/drive form
  const [cName, setCName] = useState("");
  const [cType, setCType] = useState<"fixed_center" | "mobile_drive">("mobile_drive");
  const [cAddress, setCAddress] = useState("");
  const [cCity, setCCity] = useState("");
  const [cRegion, setCRegion] = useState("Northeast Metro");
  const [cPhone, setCPhone] = useState("+1 (617) 555-0195");
  const [cHours, setCHours] = useState("Drive Day · 09:00–16:00");
  const [cDriveDate, setCDriveDate] = useState(() =>
    new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10)
  );
  const [cCapacity, setCCapacity] = useState(30);

  // Settings form
  const [orgName, setOrgName] = useState(settings.organizationName);
  const [countryCode, setCountryCode] = useState(settings.countryCode);
  const [currencyCode, setCurrencyCode] = useState(settings.currencyCode);
  const [dateFormat, setDateFormat] = useState<DateFormatOption>(settings.dateFormat);
  const [timezone, setTimezone] = useState(settings.timezone);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [supportPhone, setSupportPhone] = useState(settings.supportPhone);
  const [urgentHotline, setUrgentHotline] = useState(settings.urgentHotline);
  const [lowStockThreshold, setLowStockThreshold] = useState(settings.lowStockThreshold);
  const [expiryWarningDays, setExpiryWarningDays] = useState(settings.expiryWarningDays);
  const [regulatoryLabel, setRegulatoryLabel] = useState(settings.regulatoryLabel);
  const [regulatoryDisclaimer, setRegulatoryDisclaimer] = useState(settings.regulatoryDisclaimer);

  // Filters
  const [reportStatusFilter, setReportStatusFilter] = useState("all");
  const [auditQuery, setAuditQuery] = useState("");
  const [resetOpen, setResetOpen] = useState(false);

  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const metrics = useMemo(() => {
    const availableCount = inventory.filter(
      (u) => u.status === "available" && u.screeningStatus === "cleared" && !isUnitExpired(u.expiryDate)
    ).length;
    const approachingCount = inventory.filter(
      (u) => u.status === "available" && daysUntilExpiry(u.expiryDate) <= settings.expiryWarningDays
    ).length;
    const pendingRequests = requests.filter((r) =>
      ["submitted", "under_review", "partially_allocated"].includes(r.status)
    ).length;
    const upcomingAppts = appointments.filter((a) =>
      ["scheduled", "confirmed"].includes(a.status)
    ).length;
    const pendingApprovals =
      users.filter((u) => u.approvalStatus === "pending").length +
      hospitals.filter((h) => h.approvalStatus === "pending").length;

    return {
      availableCount,
      approachingCount,
      pendingRequests,
      upcomingAppts,
      pendingApprovals,
    };
  }, [appointments, hospitals, inventory, requests, settings.expiryWarningDays, users]);

  const filteredAudit = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (l) =>
        l.actorName.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q) ||
        l.entityId.toLowerCase().includes(q)
    );
  }, [auditLogs, auditQuery]);

  const filteredReportUnits = useMemo(() => {
    if (reportStatusFilter === "all") return inventory;
    return inventory.filter((u) => u.status === reportStatusFilter);
  }, [inventory, reportStatusFilter]);

  async function updateApproval(
    targetType: "user" | "hospital",
    targetId: string,
    payload: { approvalStatus?: string; role?: UserRole }
  ) {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/approvals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Update failed." });
        return;
      }
      setBanner({ type: "ok", text: "Access permissions updated and logged to audit trail." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function createCenter(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/centers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cName,
          centerType: cType,
          address: cAddress,
          city: cCity,
          region: cRegion,
          phone: cPhone,
          operatingHours: cHours,
          driveDate: cType === "mobile_drive" ? cDriveDate : null,
          dailyCapacity: cCapacity,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Unable to create center." });
        return;
      }
      setCName("");
      setCAddress("");
      setCCity("");
      setBanner({ type: "ok", text: `Added "${data.center.name}" to active network.` });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function toggleCenter(centerId: string, isActive: boolean) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/centers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ centerId, isActive }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationName: orgName,
          countryCode,
          currencyCode,
          dateFormat,
          timezone,
          supportEmail,
          supportPhone,
          urgentHotline,
          lowStockThreshold,
          expiryWarningDays,
          regulatoryLabel,
          regulatoryDisclaimer,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Failed to save settings." });
        return;
      }
      setBanner({ type: "ok", text: "Regional and operational configuration saved." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function resetDemoData() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/settings", { method: "POST" });
      if (res.ok) {
        setResetOpen(false);
        setBanner({ type: "ok", text: "Synthetic demo dataset reset to initial state." });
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
            Administration &amp; Governance
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
            Network Oversight Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Administrator: <strong>{currentUser.fullName}</strong> · Mode:{" "}
            <strong>{isSupabaseMode ? "Supabase" : "Demo (Synthetic Data)"}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/staff"
            className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            Open Staff Inventory
          </Link>
          <Link
            href="/hospital"
            className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            Open Hospital View
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
        {[
          { id: "overview", label: "Dashboard", Icon: ShieldCheck },
          {
            id: "approvals",
            label: `Users & Approvals (${metrics.pendingApprovals} pending)`,
            Icon: Users,
          },
          { id: "centers", label: "Centers & Drives", Icon: MapPin },
          { id: "reports", label: "Reports & Exports", Icon: FileBarChart2 },
          { id: "audit", label: "Audit Logs", Icon: Building2 },
          { id: "settings", label: "Regional & Notifications", Icon: Settings },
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

      {/* TAB: OVERVIEW */}
      {tab === "overview" && (
        <div className="mt-8 space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-slate-500">Cleared Available Units</p>
              <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
                {metrics.availableCount}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {metrics.approachingCount} approaching expiry (≤ {settings.expiryWarningDays}d)
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-slate-500">Pending Hospital Requests</p>
              <p className="mt-2 font-mono text-3xl font-extrabold text-red-700">
                {metrics.pendingRequests}
              </p>
              <p className="mt-1 text-xs text-slate-600">Awaiting staff verification/dispatch</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-slate-500">Upcoming Appointments</p>
              <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
                {metrics.upcomingAppts}
              </p>
              <p className="mt-1 text-xs text-slate-600">Across {centers.filter((c) => c.isActive).length} active sites</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-slate-500">Pending Verifications</p>
              <p className="mt-2 font-mono text-3xl font-extrabold text-amber-800">
                {metrics.pendingApprovals}
              </p>
              <p className="mt-1 text-xs text-slate-600">Hospitals &amp; staff awaiting review</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-extrabold text-slate-900">Recent Audit Activity</h2>
            <ul className="mt-4 divide-y divide-slate-200 text-sm">
              {auditLogs.slice(0, 6).map((log) => (
                <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <span className="font-mono text-xs font-bold text-red-700">{log.action}</span>{" "}
                    <span className="text-slate-800">{log.summary}</span>
                  </div>
                  <span className="font-mono text-xs text-slate-500">
                    {formatConfiguredDateTime(log.createdAt, settings)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB: USERS & APPROVALS */}
      {tab === "approvals" && (
        <div className="mt-8 space-y-8">
          <section aria-labelledby="hosp-approvals-heading">
            <h2 id="hosp-approvals-heading" className="text-xl font-extrabold text-slate-900">
              Hospital &amp; Clinic Verification Queue
            </h2>
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="admin-hosp-caption"
              className="table-wrapper mt-4"
            >
              <table className="data-table stack-mobile">
                <caption id="admin-hosp-caption" className="sr-only">
                  Hospital approval list
                </caption>
                <thead>
                  <tr>
                    <th>Facility</th>
                    <th>Code</th>
                    <th>City / Region</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {hospitals.map((h) => (
                    <tr key={h.id}>
                      <th>{h.name}</th>
                      <td data-label="Code" className="font-mono text-xs">
                        {h.facilityCode}
                      </td>
                      <td data-label="Location">
                        {h.city}, {h.region}
                      </td>
                      <td data-label="Status">
                        <StatusBadge status={h.approvalStatus} />
                      </td>
                      <td data-label="Actions">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy || h.approvalStatus === "approved"}
                            onClick={() =>
                              void updateApproval("hospital", h.id, { approvalStatus: "approved" })
                            }
                            className="rounded-md bg-teal-700 px-3 py-1 text-xs font-bold text-white disabled:bg-slate-300"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busy || h.approvalStatus === "suspended"}
                            onClick={() =>
                              void updateApproval("hospital", h.id, { approvalStatus: "suspended" })
                            }
                            className="rounded-md border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-800 disabled:opacity-40"
                          >
                            Suspend
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="user-mgmt-heading">
            <h2 id="user-mgmt-heading" className="text-xl font-extrabold text-slate-900">
              User &amp; Role Management
            </h2>
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="admin-users-caption"
              className="table-wrapper mt-4"
            >
              <table className="data-table stack-mobile">
                <caption id="admin-users-caption" className="sr-only">
                  User roles and approvals
                </caption>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Approval</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <th>{u.fullName}</th>
                      <td data-label="Email" className="font-mono text-xs">
                        {u.email}
                      </td>
                      <td data-label="Role">
                        <select
                          aria-label={`Role for ${u.fullName}`}
                          value={u.role}
                          disabled={busy || u.id === currentUser.id}
                          onChange={(e) =>
                            void updateApproval("user", u.id, {
                              role: e.target.value as UserRole,
                            })
                          }
                          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                        >
                          <option value="donor">Donor</option>
                          <option value="hospital">Hospital</option>
                          <option value="staff">Staff</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td data-label="Approval">
                        <StatusBadge status={u.approvalStatus} />
                      </td>
                      <td data-label="Actions">
                        <div className="flex flex-wrap gap-1.5">
                          {u.approvalStatus !== "approved" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void updateApproval("user", u.id, { approvalStatus: "approved" })
                              }
                              className="rounded-md bg-teal-700 px-2.5 py-1 text-xs font-bold text-white"
                            >
                              Approve
                            </button>
                          )}
                          {u.id !== currentUser.id && u.approvalStatus === "approved" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void updateApproval("user", u.id, { approvalStatus: "suspended" })
                              }
                              className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-800"
                            >
                              Suspend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB: CENTERS & DRIVES */}
      {tab === "centers" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={(e) => void createCenter(e)}
            className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5"
          >
            <h2 className="text-lg font-extrabold text-slate-900">
              Add Donation Center or Drive
            </h2>
            <div className="mt-4">
              <div className="field-group">
                <label htmlFor="c-name" className="field-label">
                  Site Name
                </label>
                <input
                  id="c-name"
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  className="field-control"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field-group">
                  <label htmlFor="c-type" className="field-label">
                    Type
                  </label>
                  <select
                    id="c-type"
                    value={cType}
                    onChange={(e) =>
                      setCType(e.target.value as "fixed_center" | "mobile_drive")
                    }
                    className="field-control"
                  >
                    <option value="fixed_center">Fixed Center</option>
                    <option value="mobile_drive">Mobile Drive</option>
                  </select>
                </div>
                <div className="field-group">
                  <label htmlFor="c-cap" className="field-label">
                    Daily Capacity
                  </label>
                  <input
                    id="c-cap"
                    type="number"
                    min={5}
                    max={300}
                    required
                    value={cCapacity}
                    onChange={(e) => setCCapacity(Number(e.target.value))}
                    className="field-control"
                  />
                </div>
              </div>
              <div className="field-group">
                <label htmlFor="c-addr" className="field-label">
                  Street Address
                </label>
                <input
                  id="c-addr"
                  type="text"
                  required
                  value={cAddress}
                  onChange={(e) => setCAddress(e.target.value)}
                  className="field-control"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field-group">
                  <label htmlFor="c-city" className="field-label">
                    City
                  </label>
                  <input
                    id="c-city"
                    type="text"
                    required
                    value={cCity}
                    onChange={(e) => setCCity(e.target.value)}
                    className="field-control"
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="c-region" className="field-label">
                    Region
                  </label>
                  <input
                    id="c-region"
                    type="text"
                    required
                    value={cRegion}
                    onChange={(e) => setCRegion(e.target.value)}
                    className="field-control"
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field-group">
                  <label htmlFor="c-phone" className="field-label">
                    Phone
                  </label>
                  <input
                    id="c-phone"
                    type="tel"
                    required
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    className="field-control"
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="c-hours" className="field-label">
                    Operating Hours
                  </label>
                  <input
                    id="c-hours"
                    type="text"
                    required
                    value={cHours}
                    onChange={(e) => setCHours(e.target.value)}
                    className="field-control"
                  />
                </div>
              </div>
              {cType === "mobile_drive" && (
                <div className="field-group">
                  <label htmlFor="c-date" className="field-label">
                    Drive Date
                  </label>
                  <input
                    id="c-date"
                    type="date"
                    value={cDriveDate}
                    onChange={(e) => setCDriveDate(e.target.value)}
                    className="field-control"
                  />
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[48px] w-full rounded-lg bg-red-700 px-4 py-2.5 text-sm font-bold text-white"
            >
              Add Collection Site
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="text-lg font-extrabold text-slate-900">
              Configured Centers &amp; Drives ({centers.length})
            </h2>
            {centers.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">{c.name}</p>
                  <p className="text-xs text-slate-600">
                    {c.address}, {c.city} · {c.operatingHours}
                    {c.driveDate ? ` · Drive: ${formatConfiguredDate(c.driveDate, settings.dateFormat)}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void toggleCenter(c.id, !c.isActive)}
                  className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold ${
                    c.isActive
                      ? "bg-teal-50 text-teal-800 border border-teal-200"
                      : "bg-slate-100 text-slate-700 border border-slate-300"
                  }`}
                >
                  {c.isActive ? "Active (Click to Pause)" : "Paused (Click to Activate)"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: REPORTS & CONTROLLED EXPORTS */}
      {tab === "reports" && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Controlled CSV Exports (PII Excluded)
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                All controlled exports exclude donor personal identifiers and are recorded in the
                system audit log.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="/api/admin/export?dataset=inventory"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Inventory CSV</span>
              </a>
              <a
                href="/api/admin/export?dataset=requests"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Requests CSV</span>
              </a>
              <a
                href="/api/admin/export?dataset=audit"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Audit Logs CSV</span>
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-bold text-slate-900">
              Filterable Inventory Report ({filteredReportUnits.length} units)
            </h3>
            <select
              aria-label="Filter inventory report by status"
              value={reportStatusFilter}
              onChange={(e) => setReportStatusFilter(e.target.value)}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="all">All statuses</option>
              <option value="available">Available</option>
              <option value="quarantined">Quarantined</option>
              <option value="reserved">Reserved</option>
              <option value="dispatched">Dispatched</option>
              <option value="expired">Expired</option>
              <option value="discarded">Discarded</option>
            </select>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="report-table-caption"
            className="table-wrapper"
          >
            <table className="data-table stack-mobile">
              <caption id="report-table-caption" className="sr-only">
                Filterable inventory report
              </caption>
              <thead>
                <tr>
                  <th>Unit Code</th>
                  <th>Group</th>
                  <th>Component</th>
                  <th>Expiry</th>
                  <th>Screening</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredReportUnits.map((u) => (
                  <tr key={u.id}>
                    <th className="font-mono text-xs">{u.unitCode}</th>
                    <td data-label="Group" className="font-mono font-bold">
                      {u.bloodGroup}
                    </td>
                    <td data-label="Component">{u.component}</td>
                    <td data-label="Expiry">
                      {formatConfiguredDate(u.expiryDate, settings.dateFormat)}
                    </td>
                    <td data-label="Screening">
                      <StatusBadge status={u.screeningStatus} />
                    </td>
                    <td data-label="Status">
                      <StatusBadge status={u.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: AUDIT LOGS */}
      {tab === "audit" && (
        <div className="mt-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-slate-900">System Audit Log</h2>
            <input
              type="search"
              aria-label="Filter audit logs"
              placeholder="Filter by action, actor, or unit…"
              value={auditQuery}
              onChange={(e) => setAuditQuery(e.target.value)}
              className="field-control min-w-[260px]"
            />
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="admin-audit-caption"
            className="table-wrapper"
          >
            <table className="data-table stack-mobile">
              <caption id="admin-audit-caption" className="sr-only">
                System audit log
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
                {filteredAudit.map((log) => (
                  <tr key={log.id}>
                    <th className="font-mono text-xs">
                      {formatConfiguredDateTime(log.createdAt, settings)}
                    </th>
                    <td data-label="Actor" className="text-xs">
                      {log.actorName} ({log.actorRole})
                    </td>
                    <td data-label="Action" className="font-mono text-xs font-bold text-red-700">
                      {log.action}
                    </td>
                    <td data-label="Entity" className="font-mono text-xs">
                      {log.entityType}:{log.entityId}
                    </td>
                    <td data-label="Summary" className="text-xs">
                      {log.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: REGIONAL, REGULATORY & NOTIFICATIONS SETTINGS */}
      {tab === "settings" && (
        <form onSubmit={(e) => void saveSettings(e)} className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <h2 className="text-lg font-extrabold text-slate-900">
              Regional, Contact &amp; Threshold Configuration
            </h2>
            <div className="mt-4">
              <div className="field-group">
                <label htmlFor="s-org" className="field-label">
                  Organization Name
                </label>
                <input
                  id="s-org"
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="field-control"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="field-group">
                  <label htmlFor="s-country" className="field-label">
                    Country Code
                  </label>
                  <input
                    id="s-country"
                    type="text"
                    required
                    maxLength={5}
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="field-control"
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="s-currency" className="field-label">
                    Currency
                  </label>
                  <input
                    id="s-currency"
                    type="text"
                    required
                    maxLength={5}
                    value={currencyCode}
                    onChange={(e) => setCurrencyCode(e.target.value)}
                    className="field-control"
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="s-datefmt" className="field-label">
                    Date Format
                  </label>
                  <select
                    id="s-datefmt"
                    value={dateFormat}
                    onChange={(e) => setDateFormat(e.target.value as DateFormatOption)}
                    className="field-control"
                  >
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field-group">
                  <label htmlFor="s-tz" className="field-label">
                    Timezone
                  </label>
                  <input
                    id="s-tz"
                    type="text"
                    required
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="field-control"
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="s-hotline" className="field-label">
                    24/7 Urgent Hotline
                  </label>
                  <input
                    id="s-hotline"
                    type="text"
                    required
                    value={urgentHotline}
                    onChange={(e) => setUrgentHotline(e.target.value)}
                    className="field-control"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field-group">
                  <label htmlFor="s-email" className="field-label">
                    Support Email
                  </label>
                  <input
                    id="s-email"
                    type="email"
                    required
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    className="field-control"
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="s-phone" className="field-label">
                    Support Phone
                  </label>
                  <input
                    id="s-phone"
                    type="text"
                    required
                    value={supportPhone}
                    onChange={(e) => setSupportPhone(e.target.value)}
                    className="field-control"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field-group">
                  <label htmlFor="s-low" className="field-label">
                    Low-Stock Alert Threshold (Units)
                  </label>
                  <input
                    id="s-low"
                    type="number"
                    min={1}
                    max={50}
                    required
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(Number(e.target.value))}
                    className="field-control"
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="s-exp" className="field-label">
                    Expiry Warning Window (Days)
                  </label>
                  <input
                    id="s-exp"
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={expiryWarningDays}
                    onChange={(e) => setExpiryWarningDays(Number(e.target.value))}
                    className="field-control"
                  />
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="s-reg-label" className="field-label">
                  Regulatory Framework Display Label
                </label>
                <input
                  id="s-reg-label"
                  type="text"
                  required
                  value={regulatoryLabel}
                  onChange={(e) => setRegulatoryLabel(e.target.value)}
                  className="field-control"
                />
              </div>

              <div className="field-group">
                <label htmlFor="s-reg-disc" className="field-label">
                  Compliance Disclaimer
                </label>
                <textarea
                  id="s-reg-disc"
                  rows={3}
                  required
                  value={regulatoryDisclaimer}
                  onChange={(e) => setRegulatoryDisclaimer(e.target.value)}
                  className="field-control"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="min-h-[48px] w-full rounded-lg bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800"
            >
              Save System Settings
            </button>
          </div>

          <aside className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-extrabold text-slate-900">
                Notification Providers Status
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                External providers require server environment credentials. Unconfigured channels
                safely fall back to in-app simulation without exposing health details.
              </p>
              <dl className="mt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                  <dt className="font-bold text-slate-900">In-App Portal Alerts</dt>
                  <dd>
                    <StatusBadge status="available" label="Active" />
                  </dd>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                  <div>
                    <dt className="font-bold text-slate-900">Email (Resend)</dt>
                    <dd className="font-mono text-slate-500">RESEND_API_KEY</dd>
                  </div>
                  <StatusBadge
                    status={settings.emailProviderMode === "configured" ? "available" : "pending"}
                    label={
                      settings.emailProviderMode === "configured"
                        ? "Configured"
                        : "Demo Fallback"
                    }
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                  <div>
                    <dt className="font-bold text-slate-900">SMS (Twilio)</dt>
                    <dd className="font-mono text-slate-500">TWILIO_ACCOUNT_SID</dd>
                  </div>
                  <StatusBadge
                    status={settings.smsProviderMode === "configured" ? "available" : "pending"}
                    label={
                      settings.smsProviderMode === "configured"
                        ? "Configured"
                        : "Demo Fallback"
                    }
                  />
                </div>
              </dl>
            </div>

            {!isSupabaseMode && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6">
                <h2 className="text-base font-extrabold text-amber-950">Demo Dataset Maintenance</h2>
                <p className="mt-1 text-xs text-amber-900">
                  Restore all synthetic appointments, inventory units, requests, and audit logs to
                  their clean baseline state.
                </p>
                <button
                  type="button"
                  onClick={() => setResetOpen(true)}
                  className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-amber-400 bg-white px-4 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reset Synthetic Demo Data</span>
                </button>
              </div>
            )}
          </aside>
        </form>
      )}

      <ConfirmDialog
        open={resetOpen}
        title="Reset synthetic demo database?"
        description="This restores all synthetic appointments, blood requests, inventory units, approvals, and audit logs to the initial demonstration seed."
        confirmLabel="Reset demo data"
        cancelLabel="Cancel"
        destructive
        busy={busy}
        onConfirm={resetDemoData}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
