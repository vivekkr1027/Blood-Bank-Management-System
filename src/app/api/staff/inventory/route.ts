import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiRequest } from "@/lib/auth";
import { isUnitExpired } from "@/lib/compatibility";
import { appendAuditLog } from "@/lib/data-service";
import { getDemoDb, persistDemoDb } from "@/lib/demo-store";
import { dispatchSafeNotification } from "@/lib/notifications";
import { BLOOD_COMPONENTS, type InventoryUnit } from "@/lib/types";

const IntakeSchema = z.object({
  centerId: z.string().min(1),
  bloodGroup: z.enum(["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"]),
  component: z.enum(["WB", "RBC", "PLT", "FFP", "CRYO"]),
  volumeMl: z.coerce.number().int().min(30).max(600),
  storageLocation: z.string().min(2).max(100).trim(),
  appointmentId: z.string().optional(),
});

const UpdateUnitSchema = z.object({
  unitId: z.string().min(1),
  action: z.enum([
    "clear_screening",
    "mark_reactive_hold",
    "process_component",
    "return_to_stock",
    "discard",
    "mark_expired",
  ]),
  newComponent: z.enum(["WB", "RBC", "PLT", "FFP", "CRYO"]).optional(),
  storageLocation: z.string().max(100).trim().optional(),
  discardReason: z.string().max(240).trim().optional(),
});

export async function POST(request: Request) {
  const auth = await authorizeApiRequest(["staff", "admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = IntakeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid intake fields." },
      { status: 400 }
    );
  }

  const db = getDemoDb();
  const center = db.centers.find((c) => c.id === parsed.data.centerId);
  if (!center) {
    return NextResponse.json({ error: "Donation center not found." }, { status: 404 });
  }

  const compMeta = BLOOD_COMPONENTS.find((c) => c.code === parsed.data.component)!;
  const now = new Date();
  const expiry = new Date(now);
  expiry.setUTCDate(expiry.getUTCDate() + compMeta.shelfLifeDays);

  let donorId: string | null = null;
  if (parsed.data.appointmentId) {
    const appt = db.appointments.find((a) => a.id === parsed.data.appointmentId);
    if (appt) {
      appt.status = "completed";
      appt.updatedAt = now.toISOString();
      donorId = appt.donorId;
    }
  }

  const unitCode = `HL-${now.getUTCFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const unit: InventoryUnit = {
    id: `unit-${Date.now()}`,
    unitCode,
    donorId,
    centerId: center.id,
    centerName: center.name,
    bloodGroup: parsed.data.bloodGroup,
    component: parsed.data.component,
    volumeMl: parsed.data.volumeMl,
    collectionDate: now.toISOString().slice(0, 10),
    expiryDate: expiry.toISOString().slice(0, 10),
    storageLocation: parsed.data.storageLocation,
    // Always enters quarantine until serological/NAT screening clears
    screeningStatus: "pending_screening",
    status: "quarantined",
    updatedAt: now.toISOString(),
  };

  db.inventory.unshift(unit);
  persistDemoDb(db);

  appendAuditLog(
    auth.user,
    "DONATION_INTAKE_LOGGED",
    "inventory_unit",
    unit.unitCode,
    `Logged intake ${unit.unitCode} (${unit.bloodGroup} ${unit.component}) into quarantine pending screening.`
  );

  return NextResponse.json({ ok: true, unit }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await authorizeApiRequest(["staff", "admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = UpdateUnitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid unit update payload." }, { status: 400 });
  }

  const db = getDemoDb();
  const unit = db.inventory.find((u) => u.id === parsed.data.unitId);
  if (!unit) {
    return NextResponse.json({ error: "Inventory unit not found." }, { status: 404 });
  }

  const nowIso = new Date().toISOString();

  switch (parsed.data.action) {
    case "clear_screening": {
      if (isUnitExpired(unit.expiryDate)) {
        return NextResponse.json(
          { error: "Cannot release an expired unit to available inventory." },
          { status: 400 }
        );
      }
      unit.screeningStatus = "cleared";
      unit.status = "available";
      if (parsed.data.storageLocation) unit.storageLocation = parsed.data.storageLocation;
      unit.updatedAt = nowIso;
      appendAuditLog(
        auth.user,
        "UNIT_SCREENING_CLEARED",
        "inventory_unit",
        unit.unitCode,
        `Cleared screening for ${unit.unitCode}; moved from quarantine to available.`
      );
      break;
    }

    case "mark_reactive_hold": {
      unit.screeningStatus = "reactive_hold";
      unit.status = "quarantined";
      unit.reservedForRequestId = null;
      unit.updatedAt = nowIso;
      appendAuditLog(
        auth.user,
        "UNIT_REACTIVE_HOLD",
        "inventory_unit",
        unit.unitCode,
        `Placed ${unit.unitCode} on reactive_hold; locked from clinical use.`
      );
      await dispatchSafeNotification({
        recipientRole: "staff",
        preferredChannel: "in_app",
        category: "inventory_alert",
        title: `Quarantine hold updated (${unit.unitCode})`,
        safePreviewText: `Unit ${unit.unitCode} was placed on laboratory hold and blocked from allocation.`,
      });
      break;
    }

    case "process_component": {
      if (!parsed.data.newComponent) {
        return NextResponse.json({ error: "Target component is required." }, { status: 400 });
      }
      const compMeta = BLOOD_COMPONENTS.find((c) => c.code === parsed.data.newComponent)!;
      const collection = new Date(unit.collectionDate);
      collection.setUTCDate(collection.getUTCDate() + compMeta.shelfLifeDays);
      unit.component = parsed.data.newComponent;
      unit.expiryDate = collection.toISOString().slice(0, 10);
      if (parsed.data.storageLocation) unit.storageLocation = parsed.data.storageLocation;
      unit.updatedAt = nowIso;
      appendAuditLog(
        auth.user,
        "UNIT_PROCESSED",
        "inventory_unit",
        unit.unitCode,
        `Processed ${unit.unitCode} to ${unit.component} (updated expiry ${unit.expiryDate}).`
      );
      break;
    }

    case "return_to_stock": {
      if (unit.status !== "dispatched" && unit.status !== "reserved") {
        return NextResponse.json(
          { error: "Only dispatched or reserved units can be processed as returns." },
          { status: 400 }
        );
      }
      if (isUnitExpired(unit.expiryDate) || unit.screeningStatus !== "cleared") {
        unit.status = "quarantined";
      } else {
        // Returned units go to quarantine/inspection before re-release unless inspected
        unit.status = "returned";
      }
      unit.reservedForRequestId = null;
      unit.updatedAt = nowIso;
      appendAuditLog(
        auth.user,
        "UNIT_RETURNED",
        "inventory_unit",
        unit.unitCode,
        `Logged return of ${unit.unitCode}; requires cold-chain inspection before re-release.`
      );
      break;
    }

    case "discard": {
      if (!parsed.data.discardReason || parsed.data.discardReason.length < 4) {
        return NextResponse.json(
          { error: "Please provide a discard reason for the audit record." },
          { status: 400 }
        );
      }
      unit.status = "discarded";
      unit.reservedForRequestId = null;
      unit.discardReason = parsed.data.discardReason;
      unit.updatedAt = nowIso;
      appendAuditLog(
        auth.user,
        "UNIT_DISCARDED",
        "inventory_unit",
        unit.unitCode,
        `Discarded ${unit.unitCode}. Reason: ${parsed.data.discardReason}`
      );
      break;
    }

    case "mark_expired": {
      unit.status = "expired";
      unit.reservedForRequestId = null;
      unit.discardReason = parsed.data.discardReason || "Expired shelf life";
      unit.updatedAt = nowIso;
      appendAuditLog(
        auth.user,
        "UNIT_EXPIRED",
        "inventory_unit",
        unit.unitCode,
        `Marked ${unit.unitCode} as expired and removed from allocatable pool.`
      );
      break;
    }
  }

  persistDemoDb(db);
  return NextResponse.json({ ok: true, unit });
}
