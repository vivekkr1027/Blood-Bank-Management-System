import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiRequest } from "@/lib/auth";
import { canAllocateUnit } from "@/lib/compatibility";
import { appendAuditLog } from "@/lib/data-service";
import { getDemoDb, persistDemoDb } from "@/lib/demo-store";
import { dispatchSafeNotification } from "@/lib/notifications";

const StaffRequestActionSchema = z.object({
  requestId: z.string().min(1),
  action: z.enum(["allocate_and_confirm", "dispatch", "mark_fulfilled", "decline"]),
  unitIds: z.array(z.string()).optional(),
  staffVerificationConfirmed: z.boolean().optional(),
  staffNote: z.string().max(300).trim().optional(),
});

export async function PATCH(request: Request) {
  const auth = await authorizeApiRequest(["staff", "admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = StaffRequestActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request fulfillment payload." },
      { status: 400 }
    );
  }

  const db = getDemoDb();
  const bloodRequest = db.requests.find((r) => r.id === parsed.data.requestId);
  if (!bloodRequest) {
    return NextResponse.json({ error: "Blood request not found." }, { status: 404 });
  }

  const nowIso = new Date().toISOString();

  if (parsed.data.action === "allocate_and_confirm") {
    if (!parsed.data.staffVerificationConfirmed) {
      return NextResponse.json(
        {
          error:
            "Qualified staff must verify compatibility and crossmatch before approving allocation.",
        },
        { status: 400 }
      );
    }

    const selectedIds = parsed.data.unitIds ?? [];
    if (selectedIds.length === 0) {
      return NextResponse.json(
        { error: "Select at least one cleared, non-expired unit to allocate." },
        { status: 400 }
      );
    }

    const selectedUnits = selectedIds.map((id) => db.inventory.find((u) => u.id === id));
    for (const unit of selectedUnits) {
      if (!unit) {
        return NextResponse.json({ error: "One or more selected units do not exist." }, { status: 404 });
      }
      const guard = canAllocateUnit(unit);
      if (!guard.allowed) {
        return NextResponse.json(
          { error: `Allocation blocked for ${unit.unitCode}: ${guard.reason}` },
          { status: 400 }
        );
      }
    }

    for (const unit of selectedUnits) {
      if (!unit) continue;
      unit.status = "reserved";
      unit.reservedForRequestId = bloodRequest.id;
      unit.updatedAt = nowIso;
    }

    const reservedCount = db.inventory.filter(
      (u) => u.reservedForRequestId === bloodRequest.id && u.status === "reserved"
    ).length;

    bloodRequest.allocatedUnits = reservedCount;
    bloodRequest.status =
      reservedCount >= bloodRequest.quantityUnits ? "confirmed" : "partially_allocated";
    bloodRequest.staffVerificationNote =
      parsed.data.staffNote ||
      `Verified & allocated ${reservedCount}/${bloodRequest.quantityUnits} units by ${auth.user.fullName}.`;
    bloodRequest.updatedAt = nowIso;

    persistDemoDb(db);

    appendAuditLog(
      auth.user,
      "REQUEST_UNITS_ALLOCATED",
      "blood_request",
      bloodRequest.requestCode,
      `Allocated ${selectedUnits.map((u) => u?.unitCode).join(", ")} to ${bloodRequest.requestCode} after staff verification.`
    );

    await dispatchSafeNotification({
      recipientUserId: bloodRequest.requestedBy,
      recipientRole: "hospital",
      preferredChannel: "in_app",
      category: "request",
      title: `Request ${bloodRequest.requestCode} ${bloodRequest.status.replace("_", " ")}`,
      safePreviewText: `Blood bank staff updated ${bloodRequest.requestCode} (${reservedCount}/${bloodRequest.quantityUnits} units allocated).`,
    });

    return NextResponse.json({ ok: true, request: bloodRequest });
  }

  if (parsed.data.action === "dispatch") {
    const reservedUnits = db.inventory.filter(
      (u) => u.reservedForRequestId === bloodRequest.id && u.status === "reserved"
    );
    if (reservedUnits.length === 0) {
      return NextResponse.json(
        { error: "No reserved units found for this request. Allocate cleared units first." },
        { status: 400 }
      );
    }

    for (const unit of reservedUnits) {
      unit.status = "dispatched";
      unit.updatedAt = nowIso;
    }
    bloodRequest.status = "dispatched";
    bloodRequest.staffVerificationNote =
      parsed.data.staffNote || `Dispatched ${reservedUnits.length} unit(s) to ${bloodRequest.deliveryLocation}.`;
    bloodRequest.updatedAt = nowIso;
    persistDemoDb(db);

    appendAuditLog(
      auth.user,
      "REQUEST_DISPATCHED",
      "blood_request",
      bloodRequest.requestCode,
      `Dispatched ${reservedUnits.map((u) => u.unitCode).join(", ")} for ${bloodRequest.requestCode}.`
    );

    await dispatchSafeNotification({
      recipientUserId: bloodRequest.requestedBy,
      recipientRole: "hospital",
      preferredChannel: "in_app",
      category: "request",
      title: `Units dispatched for ${bloodRequest.requestCode}`,
      safePreviewText: `Allocated units for ${bloodRequest.requestCode} have been dispatched to ${bloodRequest.deliveryLocation}.`,
    });

    return NextResponse.json({ ok: true, request: bloodRequest });
  }

  if (parsed.data.action === "mark_fulfilled") {
    bloodRequest.status = "fulfilled";
    bloodRequest.updatedAt = nowIso;
    persistDemoDb(db);

    appendAuditLog(
      auth.user,
      "REQUEST_FULFILLED",
      "blood_request",
      bloodRequest.requestCode,
      `Marked ${bloodRequest.requestCode} as fulfilled.`
    );
    return NextResponse.json({ ok: true, request: bloodRequest });
  }

  // Decline
  for (const unit of db.inventory) {
    if (unit.reservedForRequestId === bloodRequest.id && unit.status === "reserved") {
      unit.status = "available";
      unit.reservedForRequestId = null;
      unit.updatedAt = nowIso;
    }
  }
  bloodRequest.status = "declined";
  bloodRequest.allocatedUnits = 0;
  bloodRequest.staffVerificationNote =
    parsed.data.staffNote || "Request declined by blood bank staff; please contact urgent desk.";
  bloodRequest.updatedAt = nowIso;
  persistDemoDb(db);

  appendAuditLog(
    auth.user,
    "REQUEST_DECLINED",
    "blood_request",
    bloodRequest.requestCode,
    `Declined ${bloodRequest.requestCode}. Note: ${bloodRequest.staffVerificationNote}`
  );

  await dispatchSafeNotification({
    recipientUserId: bloodRequest.requestedBy,
    recipientRole: "hospital",
    preferredChannel: "in_app",
    category: "request",
    title: `Update on ${bloodRequest.requestCode}`,
    safePreviewText: `Blood bank staff updated status of ${bloodRequest.requestCode}. Open portal for details.`,
  });

  return NextResponse.json({ ok: true, request: bloodRequest });
}
