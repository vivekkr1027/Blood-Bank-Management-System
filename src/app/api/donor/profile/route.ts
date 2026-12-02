import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiRequest } from "@/lib/auth";
import { appendAuditLog } from "@/lib/data-service";
import { getDemoDb, persistDemoDb } from "@/lib/demo-store";

const ProfileUpdateSchema = z.object({
  fullName: z.string().min(2).max(100).trim(),
  phone: z.string().min(7).max(30).trim(),
  preferredChannel: z.enum(["in_app", "email", "sms"]),
  preferredCenterId: z.string().optional().nullable(),
  consentCommunications: z.boolean(),
  consentResearchAnonymized: z.boolean(),
  consentEmergencyRecall: z.boolean(),
});

export async function PATCH(request: Request) {
  const auth = await authorizeApiRequest(["donor", "hospital", "staff", "admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = ProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile settings." },
      { status: 400 }
    );
  }

  const db = getDemoDb();
  const user = db.users.find((u) => u.id === auth.user.id);
  if (!user) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  user.fullName = parsed.data.fullName;
  user.phone = parsed.data.phone;
  user.preferredChannel = parsed.data.preferredChannel;
  user.preferredCenterId = parsed.data.preferredCenterId || null;
  user.consentCommunications = parsed.data.consentCommunications;
  user.consentResearchAnonymized = parsed.data.consentResearchAnonymized;
  user.consentEmergencyRecall = parsed.data.consentEmergencyRecall;

  persistDemoDb(db);
  appendAuditLog(
    auth.user,
    "PROFILE_PREFERENCES_UPDATED",
    "profile",
    user.id,
    "Updated contact preferences and privacy consent controls."
  );

  return NextResponse.json({ ok: true });
}
