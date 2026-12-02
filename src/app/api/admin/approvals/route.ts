import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiRequest } from "@/lib/auth";
import { appendAuditLog } from "@/lib/data-service";
import { getDemoDb, persistDemoDb } from "@/lib/demo-store";
import { dispatchSafeNotification } from "@/lib/notifications";

const ApprovalSchema = z.object({
  targetType: z.enum(["user", "hospital"]),
  targetId: z.string().min(1),
  approvalStatus: z.enum(["approved", "rejected", "suspended", "pending"]).optional(),
  role: z.enum(["donor", "hospital", "staff", "admin"]).optional(),
});

export async function PATCH(request: Request) {
  const auth = await authorizeApiRequest(["admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = ApprovalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid approval payload." }, { status: 400 });
  }

  const db = getDemoDb();

  if (parsed.data.targetType === "hospital") {
    const hospital = db.hospitals.find((h) => h.id === parsed.data.targetId);
    if (!hospital) {
      return NextResponse.json({ error: "Hospital not found." }, { status: 404 });
    }
    if (!parsed.data.approvalStatus) {
      return NextResponse.json({ error: "Approval status is required." }, { status: 400 });
    }
    hospital.approvalStatus = parsed.data.approvalStatus;
    // Sync linked hospital users when facility is approved or suspended
    for (const u of db.users) {
      if (u.hospitalId === hospital.id && u.role === "hospital") {
        u.approvalStatus = parsed.data.approvalStatus;
      }
    }
    persistDemoDb(db);

    appendAuditLog(
      auth.user,
      "HOSPITAL_APPROVAL_UPDATED",
      "hospital",
      hospital.id,
      `Set hospital ${hospital.name} approval status to ${hospital.approvalStatus}.`
    );

    return NextResponse.json({ ok: true, hospital });
  }

  const targetUser = db.users.find((u) => u.id === parsed.data.targetId);
  if (!targetUser) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  if (parsed.data.approvalStatus) {
    targetUser.approvalStatus = parsed.data.approvalStatus;
  }
  if (parsed.data.role) {
    targetUser.role = parsed.data.role;
  }

  persistDemoDb(db);

  appendAuditLog(
    auth.user,
    "USER_ACCESS_UPDATED",
    "profile",
    targetUser.id,
    `Updated ${targetUser.fullName} -> role: ${targetUser.role}, status: ${targetUser.approvalStatus}.`
  );

  await dispatchSafeNotification({
    recipientUserId: targetUser.id,
    recipientRole: targetUser.role,
    preferredChannel: targetUser.preferredChannel,
    category: "account",
    title: "Account access updated",
    safePreviewText: `Your HemaLink account status is now ${targetUser.approvalStatus}.`,
  });

  return NextResponse.json({ ok: true });
}
