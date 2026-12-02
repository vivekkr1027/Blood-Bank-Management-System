import "server-only";
import { daysUntilExpiry, isUnitExpired } from "./compatibility";
import { getDemoDb, persistDemoDb } from "./demo-store";
import { isSupabaseConfigured } from "./env";
import type {
  AppNotification,
  AppointmentRecord,
  AuditLogEntry,
  BloodComponent,
  BloodGroup,
  BloodRequestRecord,
  DonationCenter,
  DonationHistoryItem,
  EligibilityCheckRecord,
  HospitalFacility,
  InventoryUnit,
  RequestMessage,
  SystemSettings,
  UserProfile,
} from "./types";
import { BLOOD_GROUPS } from "./types";

export interface PublicAggregateLevel {
  bloodGroup: BloodGroup;
  availableUnits: number;
  status: "healthy" | "low" | "critical";
}

export function appendAuditLog(
  actor: Pick<UserProfile, "id" | "fullName" | "role">,
  action: string,
  entityType: string,
  entityId: string,
  summary: string
): AuditLogEntry {
  const db = getDemoDb();
  const entry: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action,
    entityType,
    entityId,
    summary,
    createdAt: new Date().toISOString(),
  };
  db.auditLogs.unshift(entry);
  if (db.auditLogs.length > 300) {
    db.auditLogs = db.auditLogs.slice(0, 300);
  }
  persistDemoDb(db);
  return entry;
}

export async function getSystemSettings(): Promise<SystemSettings> {
  const db = getDemoDb();
  return db.settings;
}

export async function getPublicCenters(): Promise<DonationCenter[]> {
  const db = getDemoDb();
  return db.centers.filter((c) => c.isActive);
}

export async function getAllCentersForAdmin(): Promise<DonationCenter[]> {
  const db = getDemoDb();
  return db.centers;
}

/**
 * Public-safe aggregate inventory summary.
 * Zero donor PII, zero unit IDs, zero storage locations.
 */
export async function getPublicInventoryLevels(): Promise<PublicAggregateLevel[]> {
  const db = getDemoDb();
  const threshold = db.settings.lowStockThreshold;
  const now = new Date();

  return BLOOD_GROUPS.map((group) => {
    const count = db.inventory.filter(
      (u) =>
        u.bloodGroup === group &&
        u.status === "available" &&
        u.screeningStatus === "cleared" &&
        !isUnitExpired(u.expiryDate, now)
    ).length;

    const status = count === 0 ? "critical" : count < threshold ? "low" : "healthy";
    return { bloodGroup: group, availableUnits: count, status };
  });
}

export async function getUserNotifications(user: UserProfile): Promise<AppNotification[]> {
  const db = getDemoDb();
  return db.notifications
    .filter(
      (n) =>
        n.recipientUserId === user.id ||
        (!n.recipientUserId && n.recipientRole === user.role)
    )
    .slice(0, 25);
}

export async function getDonorDashboardData(donorId: string): Promise<{
  appointments: AppointmentRecord[];
  history: DonationHistoryItem[];
  eligibilityChecks: EligibilityCheckRecord[];
  centers: DonationCenter[];
}> {
  const db = getDemoDb();
  return {
    appointments: db.appointments.filter((a) => a.donorId === donorId),
    history: db.donationHistory.filter((h) => h.donorId === donorId),
    eligibilityChecks: db.eligibilityChecks.filter((e) => e.donorId === donorId),
    centers: db.centers.filter((c) => c.isActive),
  };
}

export async function getHospitalDashboardData(hospitalId: string | null | undefined): Promise<{
  hospital: HospitalFacility | null;
  authorizedUsers: Omit<UserProfile, "consentCommunications" | "consentResearchAnonymized" | "consentEmergencyRecall">[];
  requests: BloodRequestRecord[];
  messagesByRequest: Record<string, RequestMessage[]>;
}> {
  const db = getDemoDb();
  const hospital = db.hospitals.find((h) => h.id === hospitalId) ?? null;
  const authorizedUsers = db.users
    .filter((u) => u.hospitalId && u.hospitalId === hospitalId)
    .map(({ demoPassword: _d, ...rest }) => {
      void _d;
      return rest;
    });

  const requests = db.requests.filter((r) => r.hospitalId === hospitalId);
  const messagesByRequest: Record<string, RequestMessage[]> = {};
  for (const req of requests) {
    messagesByRequest[req.id] = db.messages.filter((m) => m.requestId === req.id);
  }

  return { hospital, authorizedUsers, requests, messagesByRequest };
}

export interface StaffAlertsSummary {
  lowStockGroups: { bloodGroup: BloodGroup; component: BloodComponent; count: number }[];
  approachingExpiryUnits: InventoryUnit[];
  expiredUnits: InventoryUnit[];
  quarantinedUnits: InventoryUnit[];
}

export async function getStaffDashboardData(): Promise<{
  inventory: InventoryUnit[];
  requests: BloodRequestRecord[];
  messagesByRequest: Record<string, RequestMessage[]>;
  appointments: AppointmentRecord[];
  centers: DonationCenter[];
  alerts: StaffAlertsSummary;
  auditLogs: AuditLogEntry[];
}> {
  const db = getDemoDb();
  const now = new Date();
  const warnDays = db.settings.expiryWarningDays;
  const lowStockThreshold = db.settings.lowStockThreshold;

  const approachingExpiryUnits = db.inventory.filter((u) => {
    if (u.status !== "available" || isUnitExpired(u.expiryDate, now)) return false;
    const daysLeft = daysUntilExpiry(u.expiryDate, now);
    return daysLeft >= 0 && daysLeft <= warnDays;
  });

  const expiredUnits = db.inventory.filter(
    (u) => u.status === "expired" || (u.status === "available" && isUnitExpired(u.expiryDate, now))
  );

  const quarantinedUnits = db.inventory.filter(
    (u) => u.status === "quarantined" || u.screeningStatus !== "cleared"
  );

  const lowStockGroups: StaffAlertsSummary["lowStockGroups"] = [];
  for (const bg of BLOOD_GROUPS) {
    const rbcCount = db.inventory.filter(
      (u) =>
        u.bloodGroup === bg &&
        u.component === "RBC" &&
        u.status === "available" &&
        u.screeningStatus === "cleared" &&
        !isUnitExpired(u.expiryDate, now)
    ).length;
    if (rbcCount < lowStockThreshold) {
      lowStockGroups.push({ bloodGroup: bg, component: "RBC", count: rbcCount });
    }
  }

  const messagesByRequest: Record<string, RequestMessage[]> = {};
  for (const req of db.requests) {
    messagesByRequest[req.id] = db.messages.filter((m) => m.requestId === req.id);
  }

  return {
    inventory: db.inventory,
    requests: db.requests,
    messagesByRequest,
    appointments: db.appointments,
    centers: db.centers,
    alerts: {
      lowStockGroups,
      approachingExpiryUnits,
      expiredUnits,
      quarantinedUnits,
    },
    auditLogs: db.auditLogs.slice(0, 60),
  };
}

export async function getAdminDashboardData(): Promise<{
  users: UserProfile[];
  hospitals: HospitalFacility[];
  centers: DonationCenter[];
  inventory: InventoryUnit[];
  requests: BloodRequestRecord[];
  appointments: AppointmentRecord[];
  auditLogs: AuditLogEntry[];
  settings: SystemSettings;
  isSupabaseMode: boolean;
}> {
  const db = getDemoDb();
  const users = db.users.map(({ demoPassword: _d, ...profile }) => {
    void _d;
    return profile;
  });

  return {
    users,
    hospitals: db.hospitals,
    centers: db.centers,
    inventory: db.inventory,
    requests: db.requests,
    appointments: db.appointments,
    auditLogs: db.auditLogs,
    settings: db.settings,
    isSupabaseMode: isSupabaseConfigured(),
  };
}
