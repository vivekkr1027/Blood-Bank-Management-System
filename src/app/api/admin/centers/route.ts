import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiRequest } from "@/lib/auth";
import { appendAuditLog } from "@/lib/data-service";
import { getDemoDb, persistDemoDb } from "@/lib/demo-store";
import type { DonationCenter } from "@/lib/types";

const CreateCenterSchema = z.object({
  name: z.string().min(3).max(120).trim(),
  centerType: z.enum(["fixed_center", "mobile_drive"]),
  address: z.string().min(4).max(180).trim(),
  city: z.string().min(2).max(80).trim(),
  region: z.string().min(2).max(80).trim(),
  phone: z.string().min(6).max(30).trim(),
  operatingHours: z.string().min(4).max(80).trim(),
  driveDate: z.string().optional().nullable(),
  dailyCapacity: z.coerce.number().int().min(5).max(300),
});

const ToggleCenterSchema = z.object({
  centerId: z.string().min(1),
  isActive: z.boolean(),
});

export async function POST(request: Request) {
  const auth = await authorizeApiRequest(["admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = CreateCenterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid center details." },
      { status: 400 }
    );
  }

  const db = getDemoDb();
  const center: DonationCenter = {
    id: `ctr-${Date.now()}`,
    name: parsed.data.name,
    centerType: parsed.data.centerType,
    address: parsed.data.address,
    city: parsed.data.city,
    region: parsed.data.region,
    phone: parsed.data.phone,
    operatingHours: parsed.data.operatingHours,
    driveDate: parsed.data.driveDate || null,
    dailyCapacity: parsed.data.dailyCapacity,
    bookedCount: 0,
    isActive: true,
  };

  db.centers.unshift(center);
  persistDemoDb(db);

  appendAuditLog(
    auth.user,
    "CENTER_CREATED",
    "donation_center",
    center.id,
    `Created ${center.centerType} "${center.name}" in ${center.city}.`
  );

  return NextResponse.json({ ok: true, center }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await authorizeApiRequest(["admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = ToggleCenterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const db = getDemoDb();
  const center = db.centers.find((c) => c.id === parsed.data.centerId);
  if (!center) {
    return NextResponse.json({ error: "Center not found." }, { status: 404 });
  }

  center.isActive = parsed.data.isActive;
  persistDemoDb(db);

  appendAuditLog(
    auth.user,
    "CENTER_STATUS_TOGGLED",
    "donation_center",
    center.id,
    `Set "${center.name}" active status to ${center.isActive}.`
  );

  return NextResponse.json({ ok: true, center });
}
