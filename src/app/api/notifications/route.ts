import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/lib/auth";
import { getUserNotifications } from "@/lib/data-service";
import { getDemoDb, persistDemoDb } from "@/lib/demo-store";

export async function GET() {
  const user = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const notifications = await getUserNotifications(user);
  return NextResponse.json({ notifications });
}

const MarkReadSchema = z.object({
  id: z.string().min(1),
});

export async function PATCH(request: Request) {
  const user = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const body = await request.json();
  const parsed = MarkReadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid notification ID." }, { status: 400 });
  }

  const db = getDemoDb();
  const notif = db.notifications.find(
    (n) =>
      n.id === parsed.data.id &&
      (n.recipientUserId === user.id || (!n.recipientUserId && n.recipientRole === user.role))
  );
  if (!notif) {
    return NextResponse.json({ error: "Notification not found." }, { status: 404 });
  }

  notif.isRead = true;
  persistDemoDb(db);
  return NextResponse.json({ ok: true, notification: notif });
}
