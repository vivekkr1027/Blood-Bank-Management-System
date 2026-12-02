import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiRequest } from "@/lib/auth";
import { appendAuditLog } from "@/lib/data-service";
import { getDemoDb, persistDemoDb } from "@/lib/demo-store";
import type { EligibilityCheckRecord } from "@/lib/types";

const EligibilitySchema = z.object({
  ageConfirmed: z.boolean(),
  weightConfirmed: z.boolean(),
  feelingWell: z.boolean(),
  recentDonationWithin56Days: z.boolean(),
  recentTattooOrTravelFlag: z.boolean(),
});

export async function POST(request: Request) {
  const auth = await authorizeApiRequest(["donor", "staff", "admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = EligibilitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please complete all questionnaire items." }, { status: 400 });
  }

  const d = parsed.data;
  // Guidance only: qualified staff make the final eligibility decision on-site.
  const guidanceOutcome: EligibilityCheckRecord["guidanceOutcome"] =
    d.ageConfirmed &&
    d.weightConfirmed &&
    d.feelingWell &&
    !d.recentDonationWithin56Days &&
    !d.recentTattooOrTravelFlag
      ? "likely_eligible_pending_staff_review"
      : "deferral_likely_consult_staff";

  const record: EligibilityCheckRecord = {
    id: `elig-${Date.now()}`,
    donorId: auth.user.id,
    ...d,
    guidanceOutcome,
    createdAt: new Date().toISOString(),
  };

  const db = getDemoDb();
  db.eligibilityChecks.unshift(record);
  persistDemoDb(db);

  appendAuditLog(
    auth.user,
    "ELIGIBILITY_SELF_CHECK",
    "eligibility_check",
    record.id,
    `Recorded optional general-guidance questionnaire (${guidanceOutcome}).`
  );

  return NextResponse.json({
    ok: true,
    record,
    disclaimer:
      "This self-check provides general guidance only. Qualified clinical staff perform vitals, hemoglobin screening, and final eligibility determination on-site.",
  });
}
