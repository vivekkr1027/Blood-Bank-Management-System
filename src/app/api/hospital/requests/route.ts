import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiRequest } from "@/lib/auth";
import { appendAuditLog } from "@/lib/data-service";
import { getDemoDb, persistDemoDb } from "@/lib/demo-store";
import { dispatchSafeNotification } from "@/lib/notifications";
import type { BloodRequestRecord } from "@/lib/types";

const CreateRequestSchema = z.object({
  bloodGroup: z.enum(["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"]),
  component: z.enum(["WB", "RBC", "PLT", "FFP", "CRYO"]),
  quantityUnits: z.coerce.number().int().min(1, "Minimum 1 unit.").max(20, "Max 20 units per online request; call hotline for larger massive transfusion."),
  urgency: z.enum(["routine", "urgent", "massive_transfusion"]),
  deliveryLocation: z.string().min(3, "Delivery ward or lab location is required.").max(140).trim(),
  requiredBy: z.string().min(8, "Required-by date and time are required."),
  clinicalNotes: z.string().max(400).trim().optional(),
});

const CancelRequestSchema = z.object({
  requestId: z.string().min(1),
  action: z.literal("cancel"),
});

export async function POST(request: Request) {
  const auth = await authorizeApiRequest(["hospital", "admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!auth.user.hospitalId) {
    return NextResponse.json(
      { error: "Your account is not linked to an approved hospital facility." },
      { status: 403 }
    );
  }

  const db = getDemoDb();
  const hospital = db.hospitals.find(
    (h) => h.id === auth.user.hospitalId && h.approvalStatus === "approved"
  );
  if (!hospital) {
    return NextResponse.json(
      { error: "Hospital facility verification is pending or suspended." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const parsed = CreateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid blood request payload." },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  const reqRecord: BloodRequestRecord = {
    id: `req-${Date.now()}`,
    requestCode: `REQ-${new Date().getUTCFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
    hospitalId: hospital.id,
    hospitalName: hospital.name,
    requestedBy: auth.user.id,
    requestedByName: auth.user.fullName,
    bloodGroup: parsed.data.bloodGroup,
    component: parsed.data.component,
    quantityUnits: parsed.data.quantityUnits,
    allocatedUnits: 0,
    urgency: parsed.data.urgency,
    deliveryLocation: parsed.data.deliveryLocation,
    requiredBy: parsed.data.requiredBy,
    status: "submitted",
    clinicalNotes: parsed.data.clinicalNotes || undefined,
    staffVerificationNote:
      "Awaiting blood bank staff review and crossmatch verification. Availability is not confirmed until staff allocate units.",
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.requests.unshift(reqRecord);
  persistDemoDb(db);

  appendAuditLog(
    auth.user,
    "BLOOD_REQUEST_SUBMITTED",
    "blood_request",
    reqRecord.requestCode,
    `${hospital.name} submitted ${reqRecord.urgency} request for ${reqRecord.quantityUnits}x ${reqRecord.bloodGroup} ${reqRecord.component}.`
  );

  await dispatchSafeNotification({
    recipientRole: "staff",
    preferredChannel: "in_app",
    category: "request",
    title: `New ${reqRecord.urgency === "routine" ? "" : `${reqRecord.urgency.toUpperCase()} `}blood request`,
    safePreviewText: `${reqRecord.requestCode} from ${hospital.name} is awaiting staff review.`,
  });

  return NextResponse.json({ ok: true, request: reqRecord }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await authorizeApiRequest(["hospital", "admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = CancelRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request update." }, { status: 400 });
  }

  const db = getDemoDb();
  const reqRecord = db.requests.find((r) => r.id === parsed.data.requestId);
  if (!reqRecord) {
    return NextResponse.json({ error: "Blood request not found." }, { status: 404 });
  }

  if (auth.user.role === "hospital" && reqRecord.hospitalId !== auth.user.hospitalId) {
    return NextResponse.json({ error: "Forbidden for another hospital's request." }, { status: 403 });
  }

  if (["dispatched", "fulfilled"].includes(reqRecord.status)) {
    return NextResponse.json(
      { error: "Dispatched or fulfilled requests cannot be cancelled online; contact blood bank staff." },
      { status: 400 }
    );
  }

  // Release any reserved units back to available
  for (const unit of db.inventory) {
    if (unit.reservedForRequestId === reqRecord.id && unit.status === "reserved") {
      unit.status = "available";
      unit.reservedForRequestId = null;
      unit.updatedAt = new Date().toISOString();
    }
  }

  reqRecord.status = "cancelled";
  reqRecord.allocatedUnits = 0;
  reqRecord.updatedAt = new Date().toISOString();
  persistDemoDb(db);

  appendAuditLog(
    auth.user,
    "BLOOD_REQUEST_CANCELLED",
    "blood_request",
    reqRecord.requestCode,
    `Hospital cancelled request ${reqRecord.requestCode}; any reserved units released.`
  );

  return NextResponse.json({ ok: true, request: reqRecord });
}
