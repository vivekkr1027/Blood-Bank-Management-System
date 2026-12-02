import "server-only";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  AppNotification,
  AppointmentRecord,
  AuditLogEntry,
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

export interface DemoDatabase {
  users: (UserProfile & { demoPassword: string })[];
  hospitals: HospitalFacility[];
  centers: DonationCenter[];
  appointments: AppointmentRecord[];
  donationHistory: DonationHistoryItem[];
  eligibilityChecks: EligibilityCheckRecord[];
  inventory: InventoryUnit[];
  requests: BloodRequestRecord[];
  messages: RequestMessage[];
  notifications: AppNotification[];
  auditLogs: AuditLogEntry[];
  settings: SystemSettings;
}

function isoDaysFromNow(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function isoTimestampDaysAgo(days: number, hoursOffset = 0): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(d.getUTCHours() - hoursOffset);
  return d.toISOString();
}

export function createInitialDemoDatabase(): DemoDatabase {
  const nowIso = new Date().toISOString();

  const hospitals: HospitalFacility[] = [
    {
      id: "hosp-stjude",
      name: "St. Jude Regional Medical Center",
      facilityCode: "HOSP-SJ-104",
      address: "900 Cathedral Medical Blvd",
      city: "Boston",
      region: "Northeast Metro",
      contactPhone: "+1 (617) 555-0210",
      transfusionLabEmail: "bloodbank@stjude.example.org",
      approvalStatus: "approved",
      createdAt: isoTimestampDaysAgo(90),
    },
    {
      id: "hosp-harborview",
      name: "Harborview Community Clinic",
      facilityCode: "HOSP-HV-209",
      address: "210 Piermont Rd",
      city: "Salem",
      region: "North Shore",
      contactPhone: "+1 (978) 555-0244",
      transfusionLabEmail: "lab@harborview.example.org",
      approvalStatus: "pending",
      createdAt: isoTimestampDaysAgo(2),
    },
  ];

  const users: (UserProfile & { demoPassword: string })[] = [
    {
      id: "user-donor-1",
      email: "donor@demo.hemalink.org",
      demoPassword: "DemoUser!2026",
      fullName: "Maya Lin",
      role: "donor",
      approvalStatus: "approved",
      phone: "+1 (617) 555-0131",
      preferredChannel: "email",
      bloodGroup: "O-",
      preferredCenterId: "ctr-central",
      consentCommunications: true,
      consentResearchAnonymized: true,
      consentEmergencyRecall: true,
      createdAt: isoTimestampDaysAgo(180),
    },
    {
      id: "user-hosp-1",
      email: "hospital@demo.hemalink.org",
      demoPassword: "DemoUser!2026",
      fullName: "Dr. Samuel Patel",
      role: "hospital",
      approvalStatus: "approved",
      phone: "+1 (617) 555-0218",
      preferredChannel: "in_app",
      hospitalId: "hosp-stjude",
      hospitalName: "St. Jude Regional Medical Center",
      consentCommunications: true,
      consentResearchAnonymized: false,
      consentEmergencyRecall: false,
      createdAt: isoTimestampDaysAgo(90),
    },
    {
      id: "user-hosp-pending",
      email: "pending-hospital@demo.hemalink.org",
      demoPassword: "DemoUser!2026",
      fullName: "Claire Moreau, RN",
      role: "hospital",
      approvalStatus: "pending",
      phone: "+1 (978) 555-0249",
      preferredChannel: "email",
      hospitalId: "hosp-harborview",
      hospitalName: "Harborview Community Clinic",
      consentCommunications: true,
      consentResearchAnonymized: false,
      consentEmergencyRecall: false,
      createdAt: isoTimestampDaysAgo(2),
    },
    {
      id: "user-staff-1",
      email: "staff@demo.hemalink.org",
      demoPassword: "DemoUser!2026",
      fullName: "Aris Thorne, MLS(ASCP)",
      role: "staff",
      approvalStatus: "approved",
      phone: "+1 (617) 555-0166",
      preferredChannel: "in_app",
      consentCommunications: true,
      consentResearchAnonymized: false,
      consentEmergencyRecall: false,
      createdAt: isoTimestampDaysAgo(240),
    },
    {
      id: "user-admin-1",
      email: "admin@demo.hemalink.org",
      demoPassword: "DemoUser!2026",
      fullName: "Elena Vance",
      role: "admin",
      approvalStatus: "approved",
      phone: "+1 (617) 555-0101",
      preferredChannel: "in_app",
      consentCommunications: true,
      consentResearchAnonymized: false,
      consentEmergencyRecall: false,
      createdAt: isoTimestampDaysAgo(365),
    },
    {
      id: "user-staff-pending",
      email: "pending-staff@demo.hemalink.org",
      demoPassword: "DemoUser!2026",
      fullName: "Jordan Mercer",
      role: "staff",
      approvalStatus: "pending",
      phone: "+1 (617) 555-0177",
      preferredChannel: "email",
      consentCommunications: true,
      consentResearchAnonymized: false,
      consentEmergencyRecall: false,
      createdAt: isoTimestampDaysAgo(1),
    },
  ];

  const centers: DonationCenter[] = [
    {
      id: "ctr-central",
      name: "HemaLink Central Donor Hub",
      centerType: "fixed_center",
      address: "420 Meridian Health Plaza, Suite 100",
      city: "Boston",
      region: "Northeast Metro",
      postalCode: "02115",
      phone: "+1 (617) 555-0112",
      operatingHours: "Mon–Sat · 07:30–19:00",
      driveDate: null,
      dailyCapacity: 48,
      bookedCount: 18,
      isActive: true,
    },
    {
      id: "ctr-cambridge",
      name: "Cambridge Riverfront Blood Center",
      centerType: "fixed_center",
      address: "88 Charles Park Way",
      city: "Cambridge",
      region: "Northeast Metro",
      postalCode: "02142",
      phone: "+1 (617) 555-0148",
      operatingHours: "Tue–Sun · 08:00–17:30",
      driveDate: null,
      dailyCapacity: 32,
      bookedCount: 11,
      isActive: true,
    },
    {
      id: "ctr-worcester",
      name: "Worcester Regional Collection Annex",
      centerType: "fixed_center",
      address: "150 Lincoln Ave",
      city: "Worcester",
      region: "Central Mass",
      postalCode: "01605",
      phone: "+1 (508) 555-0183",
      operatingHours: "Mon–Fri · 08:00–16:30",
      driveDate: null,
      dailyCapacity: 24,
      bookedCount: 7,
      isActive: true,
    },
    {
      id: "ctr-drive-civic",
      name: "Civic Commons Mobile Blood Drive",
      centerType: "mobile_drive",
      address: "1 City Hall Square (North Pavilion)",
      city: "Boston",
      region: "Northeast Metro",
      postalCode: "02201",
      phone: "+1 (617) 555-0190",
      operatingHours: "Drive Day · 09:00–15:30",
      driveDate: isoDaysFromNow(4),
      dailyCapacity: 28,
      bookedCount: 14,
      isActive: true,
    },
    {
      id: "ctr-drive-campus",
      name: "Northshore University Campus Drive",
      centerType: "mobile_drive",
      address: "75 Harbor Academic Quad",
      city: "Salem",
      region: "North Shore",
      postalCode: "01970",
      phone: "+1 (978) 555-0174",
      operatingHours: "Drive Day · 10:00–16:00",
      driveDate: isoDaysFromNow(9),
      dailyCapacity: 36,
      bookedCount: 9,
      isActive: true,
    },
  ];

  const appointments: AppointmentRecord[] = [
    {
      id: "appt-1001",
      donorId: "user-donor-1",
      donorName: "Maya Lin",
      centerId: "ctr-central",
      centerName: "HemaLink Central Donor Hub",
      componentPreference: "WB",
      scheduledDate: isoDaysFromNow(6),
      timeSlot: "10:00",
      status: "confirmed",
      reminderSent: true,
      notes: "Confirmed morning slot.",
      createdAt: isoTimestampDaysAgo(4),
      updatedAt: isoTimestampDaysAgo(1),
    },
    {
      id: "appt-1002",
      donorId: "user-donor-1",
      donorName: "Maya Lin",
      centerId: "ctr-cambridge",
      centerName: "Cambridge Riverfront Blood Center",
      componentPreference: "RBC",
      scheduledDate: isoDaysFromNow(-65),
      timeSlot: "14:00",
      status: "completed",
      reminderSent: true,
      createdAt: isoTimestampDaysAgo(72),
      updatedAt: isoTimestampDaysAgo(65),
    },
  ];

  const donationHistory: DonationHistoryItem[] = [
    {
      id: "hist-1",
      donorId: "user-donor-1",
      centerName: "Cambridge Riverfront Blood Center",
      component: "RBC",
      volumeMl: 450,
      donatedAt: isoDaysFromNow(-65),
      status: "processed",
      unitCodeMasked: "HL-•••-4821",
    },
    {
      id: "hist-2",
      donorId: "user-donor-1",
      centerName: "HemaLink Central Donor Hub",
      component: "WB",
      volumeMl: 450,
      donatedAt: isoDaysFromNow(-142),
      status: "processed",
      unitCodeMasked: "HL-•••-3190",
    },
  ];

  const eligibilityChecks: EligibilityCheckRecord[] = [
    {
      id: "elig-1",
      donorId: "user-donor-1",
      ageConfirmed: true,
      weightConfirmed: true,
      feelingWell: true,
      recentDonationWithin56Days: false,
      recentTattooOrTravelFlag: false,
      guidanceOutcome: "likely_eligible_pending_staff_review",
      createdAt: isoTimestampDaysAgo(4),
    },
  ];

  const inventory: InventoryUnit[] = [
    {
      id: "unit-1",
      unitCode: "HL-2026-9001",
      donorId: "user-donor-1",
      centerId: "ctr-central",
      centerName: "HemaLink Central Donor Hub",
      bloodGroup: "O-",
      component: "RBC",
      volumeMl: 280,
      collectionDate: isoDaysFromNow(-38),
      expiryDate: isoDaysFromNow(4),
      storageLocation: "Cold Room A · Rack 1 · Shelf B",
      screeningStatus: "cleared",
      status: "available",
      updatedAt: isoTimestampDaysAgo(1),
    },
    {
      id: "unit-2",
      unitCode: "HL-2026-9002",
      donorId: null,
      centerId: "ctr-central",
      centerName: "HemaLink Central Donor Hub",
      bloodGroup: "O-",
      component: "RBC",
      volumeMl: 290,
      collectionDate: isoDaysFromNow(-12),
      expiryDate: isoDaysFromNow(30),
      storageLocation: "Cold Room A · Rack 1 · Shelf A",
      screeningStatus: "cleared",
      status: "available",
      updatedAt: isoTimestampDaysAgo(2),
    },
    {
      id: "unit-3",
      unitCode: "HL-2026-9003",
      donorId: null,
      centerId: "ctr-cambridge",
      centerName: "Cambridge Riverfront Blood Center",
      bloodGroup: "O+",
      component: "RBC",
      volumeMl: 285,
      collectionDate: isoDaysFromNow(-8),
      expiryDate: isoDaysFromNow(34),
      storageLocation: "Cold Room B · Rack 2",
      screeningStatus: "cleared",
      status: "available",
      updatedAt: isoTimestampDaysAgo(1),
    },
    {
      id: "unit-4",
      unitCode: "HL-2026-9004",
      donorId: null,
      centerId: "ctr-central",
      centerName: "HemaLink Central Donor Hub",
      bloodGroup: "O+",
      component: "RBC",
      volumeMl: 280,
      collectionDate: isoDaysFromNow(-10),
      expiryDate: isoDaysFromNow(32),
      storageLocation: "Cold Room A · Rack 2",
      screeningStatus: "cleared",
      status: "available",
      updatedAt: isoTimestampDaysAgo(3),
    },
    {
      id: "unit-5",
      unitCode: "HL-2026-9005",
      donorId: null,
      centerId: "ctr-central",
      centerName: "HemaLink Central Donor Hub",
      bloodGroup: "A+",
      component: "RBC",
      volumeMl: 295,
      collectionDate: isoDaysFromNow(-6),
      expiryDate: isoDaysFromNow(36),
      storageLocation: "Cold Room A · Rack 3",
      screeningStatus: "cleared",
      status: "available",
      updatedAt: isoTimestampDaysAgo(1),
    },
    {
      id: "unit-6",
      unitCode: "HL-2026-9006",
      donorId: null,
      centerId: "ctr-worcester",
      centerName: "Worcester Regional Collection Annex",
      bloodGroup: "A-",
      component: "PLT",
      volumeMl: 240,
      collectionDate: isoDaysFromNow(-3),
      expiryDate: isoDaysFromNow(2),
      storageLocation: "Agitator Incubator 1 · Bay 4",
      screeningStatus: "cleared",
      status: "available",
      updatedAt: isoTimestampDaysAgo(0, 6),
    },
    {
      id: "unit-7",
      unitCode: "HL-2026-9007",
      donorId: null,
      centerId: "ctr-central",
      centerName: "HemaLink Central Donor Hub",
      bloodGroup: "B+",
      component: "FFP",
      volumeMl: 250,
      collectionDate: isoDaysFromNow(-40),
      expiryDate: isoDaysFromNow(325),
      storageLocation: "Blast Freezer -30°C · Drawer C",
      screeningStatus: "cleared",
      status: "available",
      updatedAt: isoTimestampDaysAgo(5),
    },
    {
      id: "unit-8",
      unitCode: "HL-2026-9008",
      donorId: null,
      centerId: "ctr-cambridge",
      centerName: "Cambridge Riverfront Blood Center",
      bloodGroup: "AB+",
      component: "FFP",
      volumeMl: 260,
      collectionDate: isoDaysFromNow(-20),
      expiryDate: isoDaysFromNow(345),
      storageLocation: "Blast Freezer -30°C · Drawer A",
      screeningStatus: "cleared",
      status: "available",
      updatedAt: isoTimestampDaysAgo(4),
    },
    {
      id: "unit-9",
      unitCode: "HL-2026-9009",
      donorId: null,
      centerId: "ctr-central",
      centerName: "HemaLink Central Donor Hub",
      bloodGroup: "B-",
      component: "RBC",
      volumeMl: 280,
      collectionDate: isoDaysFromNow(-1),
      expiryDate: isoDaysFromNow(41),
      storageLocation: "Quarantine Fridge Q1",
      screeningStatus: "pending_screening",
      status: "quarantined",
      updatedAt: isoTimestampDaysAgo(0, 4),
    },
    {
      id: "unit-10",
      unitCode: "HL-2026-9010",
      donorId: null,
      centerId: "ctr-central",
      centerName: "HemaLink Central Donor Hub",
      bloodGroup: "AB-",
      component: "RBC",
      volumeMl: 275,
      collectionDate: isoDaysFromNow(-45),
      expiryDate: isoDaysFromNow(-3),
      storageLocation: "Hold / Disposal Bay 2",
      screeningStatus: "cleared",
      status: "expired",
      discardReason: "Reached 42-day shelf life prior to allocation.",
      updatedAt: isoTimestampDaysAgo(2),
    },
    {
      id: "unit-11",
      unitCode: "HL-2026-9011",
      donorId: null,
      centerId: "ctr-worcester",
      centerName: "Worcester Regional Collection Annex",
      bloodGroup: "O+",
      component: "WB",
      volumeMl: 450,
      collectionDate: isoDaysFromNow(-2),
      expiryDate: isoDaysFromNow(33),
      storageLocation: "Quarantine Hold Q2",
      screeningStatus: "reactive_hold",
      status: "quarantined",
      updatedAt: isoTimestampDaysAgo(1),
    },
    {
      id: "unit-12",
      unitCode: "HL-2026-9012",
      donorId: null,
      centerId: "ctr-central",
      centerName: "HemaLink Central Donor Hub",
      bloodGroup: "A+",
      component: "CRYO",
      volumeMl: 40,
      collectionDate: isoDaysFromNow(-15),
      expiryDate: isoDaysFromNow(350),
      storageLocation: "Blast Freezer -30°C · Drawer D",
      screeningStatus: "cleared",
      status: "available",
      updatedAt: isoTimestampDaysAgo(2),
    },
    {
      id: "unit-13",
      unitCode: "HL-2026-9013",
      donorId: null,
      centerId: "ctr-central",
      centerName: "HemaLink Central Donor Hub",
      bloodGroup: "O+",
      component: "RBC",
      volumeMl: 290,
      collectionDate: isoDaysFromNow(-7),
      expiryDate: isoDaysFromNow(35),
      storageLocation: "Reserved Staging · Bay 1",
      screeningStatus: "cleared",
      status: "reserved",
      reservedForRequestId: "req-2",
      updatedAt: isoTimestampDaysAgo(0, 3),
    },
  ];

  const requests: BloodRequestRecord[] = [
    {
      id: "req-1",
      requestCode: "REQ-2026-041",
      hospitalId: "hosp-stjude",
      hospitalName: "St. Jude Regional Medical Center",
      requestedBy: "user-hosp-1",
      requestedByName: "Dr. Samuel Patel",
      bloodGroup: "O-",
      component: "RBC",
      quantityUnits: 2,
      allocatedUnits: 0,
      urgency: "urgent",
      deliveryLocation: "Surgical Trauma Bay 3 · Blood Bank Pneumatic Drop",
      requiredBy: isoTimestampDaysAgo(0, -6),
      status: "under_review",
      clinicalNotes: "Scheduled high-risk orthopedic revision; crossmatch sample dispatched.",
      staffVerificationNote: "Pending MLS crossmatch review before reserving units.",
      createdAt: isoTimestampDaysAgo(0, 4),
      updatedAt: isoTimestampDaysAgo(0, 2),
    },
    {
      id: "req-2",
      requestCode: "REQ-2026-039",
      hospitalId: "hosp-stjude",
      hospitalName: "St. Jude Regional Medical Center",
      requestedBy: "user-hosp-1",
      requestedByName: "Dr. Samuel Patel",
      bloodGroup: "O+",
      component: "RBC",
      quantityUnits: 1,
      allocatedUnits: 1,
      urgency: "routine",
      deliveryLocation: "Transfusion Lab Window B",
      requiredBy: isoTimestampDaysAgo(-1),
      status: "confirmed",
      clinicalNotes: "Routine inpatient transfusion.",
      staffVerificationNote: "1 unit (HL-2026-9013) crossmatch-verified and reserved by staff.",
      createdAt: isoTimestampDaysAgo(1),
      updatedAt: isoTimestampDaysAgo(0, 3),
    },
  ];

  const messages: RequestMessage[] = [
    {
      id: "msg-1",
      requestId: "req-1",
      senderId: "user-hosp-1",
      senderName: "Dr. Samuel Patel",
      senderRole: "hospital",
      body: "Specimen tube #SJ-882 sent via courier for crossmatch verification.",
      createdAt: isoTimestampDaysAgo(0, 3),
    },
    {
      id: "msg-2",
      requestId: "req-1",
      senderId: "user-staff-1",
      senderName: "Aris Thorne, MLS(ASCP)",
      senderRole: "staff",
      body: "Received specimen notice. Reviewing cleared O- RBC inventory; availability is not confirmed until compatibility check completes.",
      createdAt: isoTimestampDaysAgo(0, 2),
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: "notif-1",
      recipientUserId: "user-donor-1",
      recipientRole: "donor",
      channel: "in_app",
      category: "appointment",
      title: "Appointment confirmed",
      previewText: "Your upcoming donation visit at HemaLink Central Donor Hub is confirmed.",
      deliveryStatus: "delivered_in_app",
      isRead: false,
      createdAt: isoTimestampDaysAgo(1),
    },
    {
      id: "notif-2",
      recipientUserId: "user-hosp-1",
      recipientRole: "hospital",
      channel: "in_app",
      category: "request",
      title: "Request REQ-2026-039 confirmed",
      previewText: "Staff have verified and reserved 1 unit for request REQ-2026-039.",
      deliveryStatus: "delivered_in_app",
      isRead: false,
      createdAt: isoTimestampDaysAgo(0, 3),
    },
    {
      id: "notif-3",
      recipientUserId: "user-staff-1",
      recipientRole: "staff",
      channel: "in_app",
      category: "inventory_alert",
      title: "Expiry & low-stock operational alert",
      previewText: "2 cleared units are approaching expiry within 5 days. Review inventory queue.",
      deliveryStatus: "delivered_in_app",
      isRead: false,
      createdAt: isoTimestampDaysAgo(0, 2),
    },
    {
      id: "notif-4",
      recipientUserId: "user-admin-1",
      recipientRole: "admin",
      channel: "in_app",
      category: "account",
      title: "Pending account approvals",
      previewText: "2 organization or staff onboarding requests are awaiting administrator review.",
      deliveryStatus: "delivered_in_app",
      isRead: false,
      createdAt: isoTimestampDaysAgo(0, 5),
    },
  ];

  const auditLogs: AuditLogEntry[] = [
    {
      id: "aud-1",
      actorId: "user-staff-1",
      actorName: "Aris Thorne, MLS(ASCP)",
      actorRole: "staff",
      action: "UNIT_RESERVED",
      entityType: "inventory_unit",
      entityId: "HL-2026-9013",
      summary: "Verified compatibility and reserved unit HL-2026-9013 for request REQ-2026-039.",
      createdAt: isoTimestampDaysAgo(0, 3),
    },
    {
      id: "aud-2",
      actorId: "user-staff-1",
      actorName: "Aris Thorne, MLS(ASCP)",
      actorRole: "staff",
      action: "SCREENING_HOLD",
      entityType: "inventory_unit",
      entityId: "HL-2026-9011",
      summary: "Placed unit HL-2026-9011 on reactive_hold; blocked from clinical allocation.",
      createdAt: isoTimestampDaysAgo(1),
    },
    {
      id: "aud-3",
      actorId: "user-admin-1",
      actorName: "Elena Vance",
      actorRole: "admin",
      action: "HOSPITAL_APPROVED",
      entityType: "hospital",
      entityId: "hosp-stjude",
      summary: "Approved St. Jude Regional Medical Center (HOSP-SJ-104) for blood request access.",
      createdAt: isoTimestampDaysAgo(15),
    },
  ];

  const settings: SystemSettings = {
    organizationName: process.env.NEXT_PUBLIC_APP_NAME || "HemaLink Regional Blood Network",
    countryCode: process.env.NEXT_PUBLIC_DEFAULT_COUNTRY || "US",
    currencyCode: process.env.NEXT_PUBLIC_DEFAULT_CURRENCY || "USD",
    dateFormat:
      (process.env.NEXT_PUBLIC_DEFAULT_DATE_FORMAT as SystemSettings["dateFormat"]) ||
      "YYYY-MM-DD",
    timezone: process.env.NEXT_PUBLIC_DEFAULT_TIMEZONE || "America/New_York",
    supportEmail: "support@hemalink.example.org",
    supportPhone: "+1 (800) 555-0140",
    urgentHotline: "+1 (800) 555-0199",
    regulatoryLabel: "Configurable Regional Blood Establishment Framework",
    regulatoryDisclaimer:
      "Regional format and threshold settings are configurable for operational display. This software does not certify legal or regulatory compliance without independent review by the operating organization.",
    lowStockThreshold: 3,
    expiryWarningDays: 5,
    emailProviderMode: process.env.RESEND_API_KEY ? "configured" : "demo",
    smsProviderMode: process.env.TWILIO_ACCOUNT_SID ? "configured" : "demo",
    updatedAt: nowIso,
  };

  return {
    users,
    hospitals,
    centers,
    appointments,
    donationHistory,
    eligibilityChecks,
    inventory,
    requests,
    messages,
    notifications,
    auditLogs,
    settings,
  };
}

const DEMO_FILE_PATH = path.join(os.tmpdir(), "hemalink-demo-state-v1.json");

declare global {
  var __hemalinkDemoDb: DemoDatabase | undefined;
}

export function getDemoDb(): DemoDatabase {
  if (globalThis.__hemalinkDemoDb) {
    return globalThis.__hemalinkDemoDb;
  }

  try {
    if (fs.existsSync(DEMO_FILE_PATH)) {
      const raw = fs.readFileSync(DEMO_FILE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as DemoDatabase;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.inventory)) {
        globalThis.__hemalinkDemoDb = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh synthetic dataset if tmp file is unreadable.
  }

  const initial = createInitialDemoDatabase();
  globalThis.__hemalinkDemoDb = initial;
  persistDemoDb(initial);
  return initial;
}

export function persistDemoDb(db: DemoDatabase): void {
  globalThis.__hemalinkDemoDb = db;
  try {
    fs.writeFileSync(DEMO_FILE_PATH, JSON.stringify(db), "utf-8");
  } catch {
    // Non-fatal in read-only edge/serverless environments; in-memory instance remains updated.
  }
}

export function resetDemoDb(): DemoDatabase {
  const fresh = createInitialDemoDatabase();
  persistDemoDb(fresh);
  return fresh;
}
