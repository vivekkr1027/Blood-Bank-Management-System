import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiRequest } from "@/lib/auth";
import { appendAuditLog } from "@/lib/data-service";
import { getDemoDb, persistDemoDb, resetDemoDb } from "@/lib/demo-store";

const SettingsSchema = z.object({
  organizationName: z.string().min(3).max(120).trim(),
  countryCode: z.string().min(2).max(5).trim().toUpperCase(),
  currencyCode: z.string().min(3).max(5).trim().toUpperCase(),
  dateFormat: z.enum(["YYYY-MM-DD", "MM/DD/YYYY", "DD/MM/YYYY"]),
  timezone: z.string().min(2).max(60).trim(),
  supportEmail: z.string().email().trim(),
  supportPhone: z.string().min(6).max(30).trim(),
  urgentHotline: z.string().min(6).max(30).trim(),
  regulatoryLabel: z.string().min(3).max(140).trim(),
  regulatoryDisclaimer: z.string().min(10).max(400).trim(),
  lowStockThreshold: z.coerce.number().int().min(1).max(50),
  expiryWarningDays: z.coerce.number().int().min(1).max(30),
});

export async function PATCH(request: Request) {
  const auth = await authorizeApiRequest(["admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = SettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid configuration settings." },
      { status: 400 }
    );
  }

  const db = getDemoDb();
  db.settings = {
    ...db.settings,
    ...parsed.data,
    updatedAt: new Date().toISOString(),
  };
  persistDemoDb(db);

  appendAuditLog(
    auth.user,
    "SYSTEM_SETTINGS_UPDATED",
    "system_settings",
    "global",
    `Updated regional/operational settings (${parsed.data.countryCode}, ${parsed.data.currencyCode}, ${parsed.data.dateFormat}).`
  );

  return NextResponse.json({ ok: true, settings: db.settings });
}

export async function POST() {
  const auth = await authorizeApiRequest(["admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const fresh = resetDemoDb();
  appendAuditLog(
    auth.user,
    "DEMO_DATA_RESET",
    "system",
    "demo_db",
    "Administrator reset synthetic demo database to initial state."
  );

  return NextResponse.json({ ok: true, updatedAt: fresh.settings.updatedAt });
}
