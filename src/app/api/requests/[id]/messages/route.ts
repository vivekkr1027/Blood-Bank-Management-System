import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiRequest } from "@/lib/auth";
import { appendAuditLog } from "@/lib/data-service";
import { getDemoDb, persistDemoDb } from "@/lib/demo-store";
import { dispatchSafeNotification } from "@/lib/notifications";
import type { RequestMessage } from "@/lib/types";

const MessageSchema = z.object({
  body: z.string().min(2, "Message cannot be empty.").max(500).trim(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await authorizeApiRequest(["hospital", "staff", "admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const payload = await request.json();
  const parsed = MessageSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid message." },
      { status: 400 }
    );
  }

  const db = getDemoDb();
  const bloodRequest = db.requests.find((r) => r.id === id);
  if (!bloodRequest) {
    return NextResponse.json({ error: "Blood request not found." }, { status: 404 });
  }

  if (auth.user.role === "hospital" && bloodRequest.hospitalId !== auth.user.hospitalId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const message: RequestMessage = {
    id: `msg-${Date.now()}`,
    requestId: bloodRequest.id,
    senderId: auth.user.id,
    senderName: auth.user.fullName,
    senderRole: auth.user.role,
    body: parsed.data.body,
    createdAt: new Date().toISOString(),
  };

  db.messages.push(message);
  bloodRequest.updatedAt = new Date().toISOString();
  persistDemoDb(db);

  appendAuditLog(
    auth.user,
    "REQUEST_MESSAGE_POSTED",
    "blood_request",
    bloodRequest.requestCode,
    `${auth.user.role} posted a communication update on ${bloodRequest.requestCode}.`
  );

  await dispatchSafeNotification({
    recipientUserId: auth.user.role === "hospital" ? null : bloodRequest.requestedBy,
    recipientRole: auth.user.role === "hospital" ? "staff" : "hospital",
    preferredChannel: "in_app",
    category: "request",
    title: `New message on ${bloodRequest.requestCode}`,
    safePreviewText: `A new operational update was posted on request ${bloodRequest.requestCode}.`,
  });

  return NextResponse.json({ ok: true, message }, { status: 201 });
}
