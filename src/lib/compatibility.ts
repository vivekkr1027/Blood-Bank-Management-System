import type { BloodComponent, BloodGroup, InventoryUnit } from "./types";

/**
 * Advisory ABO/Rh donor-to-recipient compatibility lookup.
 * NOTE: This helper assists staff filtering only. It does NOT make clinical
 * decisions; qualified staff must perform serological crossmatch and approve
 * every unit allocation.
 */
const RBC_COMPATIBLE_DONORS: Record<BloodGroup, BloodGroup[]> = {
  "O-": ["O-"],
  "O+": ["O-", "O+"],
  "A-": ["O-", "A-"],
  "A+": ["O-", "O+", "A-", "A+"],
  "B-": ["O-", "B-"],
  "B+": ["O-", "O+", "B-", "B+"],
  "AB-": ["O-", "A-", "B-", "AB-"],
  "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
};

const PLASMA_COMPATIBLE_DONORS: Record<BloodGroup, BloodGroup[]> = {
  "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
  "O+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
  "A-": ["A-", "A+", "AB-", "AB+"],
  "A+": ["A-", "A+", "AB-", "AB+"],
  "B-": ["B-", "B+", "AB-", "AB+"],
  "B+": ["B-", "B+", "AB-", "AB+"],
  "AB-": ["AB-", "AB+"],
  "AB+": ["AB-", "AB+"],
};

export function getAdvisoryCompatibleDonorGroups(
  recipientGroup: BloodGroup,
  component: BloodComponent
): BloodGroup[] {
  if (component === "FFP" || component === "CRYO") {
    return PLASMA_COMPATIBLE_DONORS[recipientGroup];
  }
  if (component === "WB") {
    return [recipientGroup];
  }
  return RBC_COMPATIBLE_DONORS[recipientGroup];
}

export function isUnitExpired(expiryDateIso: string, now: Date = new Date()): boolean {
  const today = now.toISOString().slice(0, 10);
  return expiryDateIso < today;
}

export function daysUntilExpiry(expiryDateIso: string, now: Date = new Date()): number {
  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const [year, month, day] = expiryDateIso.split("-").map(Number);
  const expMs = Date.UTC(year, (month || 1) - 1, day || 1);
  return Math.round((expMs - todayMs) / (1000 * 60 * 60 * 24));
}

export function canAllocateUnit(
  unit: InventoryUnit,
  now: Date = new Date()
): { allowed: boolean; reason?: string } {
  if (unit.status !== "available") {
    return { allowed: false, reason: `Unit status is "${unit.status}" and cannot be allocated.` };
  }
  if (unit.screeningStatus !== "cleared") {
    return {
      allowed: false,
      reason: `Unit screening status is "${unit.screeningStatus}" — only cleared units may be allocated.`,
    };
  }
  if (isUnitExpired(unit.expiryDate, now)) {
    return {
      allowed: false,
      reason: `Unit expired on ${unit.expiryDate} and is blocked from allocation.`,
    };
  }
  return { allowed: true };
}
