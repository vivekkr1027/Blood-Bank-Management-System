export type UserRole = "donor" | "hospital" | "staff" | "admin";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "suspended";
export type BloodGroup = "O-" | "O+" | "A-" | "A+" | "B-" | "B+" | "AB-" | "AB+";
export type BloodComponent = "WB" | "RBC" | "PLT" | "FFP" | "CRYO";
export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "checked_in"
  | "completed"
  | "cancelled"
  | "no_show";
export type ScreeningStatus = "pending_screening" | "cleared" | "reactive_hold";
export type UnitStatus =
  | "quarantined"
  | "available"
  | "reserved"
  | "dispatched"
  | "returned"
  | "discarded"
  | "expired";
export type RequestUrgency = "routine" | "urgent" | "massive_transfusion";
export type RequestStatus =
  | "submitted"
  | "under_review"
  | "partially_allocated"
  | "confirmed"
  | "dispatched"
  | "fulfilled"
  | "cancelled"
  | "declined";
export type NotificationChannel = "in_app" | "email" | "sms";
export type DateFormatOption = "YYYY-MM-DD" | "MM/DD/YYYY" | "DD/MM/YYYY";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  approvalStatus: ApprovalStatus;
  phone: string;
  preferredChannel: NotificationChannel;
  hospitalId?: string | null;
  hospitalName?: string | null;
  bloodGroup?: BloodGroup | null;
  preferredCenterId?: string | null;
  consentCommunications: boolean;
  consentResearchAnonymized: boolean;
  consentEmergencyRecall: boolean;
  createdAt: string;
}

export interface HospitalFacility {
  id: string;
  name: string;
  facilityCode: string;
  address: string;
  city: string;
  region: string;
  contactPhone: string;
  transfusionLabEmail: string;
  approvalStatus: ApprovalStatus;
  createdAt: string;
}

export interface DonationCenter {
  id: string;
  name: string;
  centerType: "fixed_center" | "mobile_drive";
  address: string;
  city: string;
  region: string;
  postalCode?: string;
  phone: string;
  operatingHours: string;
  driveDate?: string | null;
  dailyCapacity: number;
  bookedCount?: number;
  isActive: boolean;
}

export interface AppointmentRecord {
  id: string;
  donorId: string;
  donorName: string;
  centerId: string;
  centerName: string;
  componentPreference: BloodComponent;
  scheduledDate: string;
  timeSlot: string;
  status: AppointmentStatus;
  reminderSent: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DonationHistoryItem {
  id: string;
  donorId: string;
  centerName: string;
  component: BloodComponent;
  volumeMl: number;
  donatedAt: string;
  status: "processed" | "in_screening" | "deferred";
  unitCodeMasked: string;
}

export interface EligibilityCheckRecord {
  id: string;
  donorId: string;
  ageConfirmed: boolean;
  weightConfirmed: boolean;
  feelingWell: boolean;
  recentDonationWithin56Days: boolean;
  recentTattooOrTravelFlag: boolean;
  guidanceOutcome: "likely_eligible_pending_staff_review" | "deferral_likely_consult_staff";
  createdAt: string;
}

export interface InventoryUnit {
  id: string;
  unitCode: string;
  donorId?: string | null;
  centerId: string;
  centerName: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  volumeMl: number;
  collectionDate: string;
  expiryDate: string;
  storageLocation: string;
  screeningStatus: ScreeningStatus;
  status: UnitStatus;
  reservedForRequestId?: string | null;
  discardReason?: string | null;
  updatedAt: string;
}

export interface BloodRequestRecord {
  id: string;
  requestCode: string;
  hospitalId: string;
  hospitalName: string;
  requestedBy: string;
  requestedByName: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  quantityUnits: number;
  allocatedUnits: number;
  urgency: RequestUrgency;
  deliveryLocation: string;
  requiredBy: string;
  status: RequestStatus;
  clinicalNotes?: string;
  staffVerificationNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RequestMessage {
  id: string;
  requestId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  recipientUserId?: string | null;
  recipientRole?: UserRole | null;
  channel: NotificationChannel;
  category: "appointment" | "request" | "inventory_alert" | "account";
  title: string;
  previewText: string;
  deliveryStatus: "delivered_in_app" | "simulated_demo_dispatch" | "sent";
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface SystemSettings {
  organizationName: string;
  countryCode: string;
  currencyCode: string;
  dateFormat: DateFormatOption;
  timezone: string;
  supportEmail: string;
  supportPhone: string;
  urgentHotline: string;
  regulatoryLabel: string;
  regulatoryDisclaimer: string;
  lowStockThreshold: number;
  expiryWarningDays: number;
  emailProviderMode: "demo" | "configured";
  smsProviderMode: "demo" | "configured";
  updatedAt: string;
}

export const BLOOD_GROUPS: BloodGroup[] = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];
export const BLOOD_COMPONENTS: { code: BloodComponent; label: string; shelfLifeDays: number }[] = [
  { code: "RBC", label: "Red Blood Cells (RBC)", shelfLifeDays: 42 },
  { code: "WB", label: "Whole Blood (WB)", shelfLifeDays: 35 },
  { code: "PLT", label: "Platelets (PLT)", shelfLifeDays: 5 },
  { code: "FFP", label: "Fresh Frozen Plasma (FFP)", shelfLifeDays: 365 },
  { code: "CRYO", label: "Cryoprecipitate (CRYO)", shelfLifeDays: 365 },
];
