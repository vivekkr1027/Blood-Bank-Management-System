import { NextResponse } from "next/server";
import { z } from "zod";
import { createDemoSessionCookie } from "@/lib/auth";
import { appendAuditLog } from "@/lib/data-service";
import { getDemoDb, persistDemoDb } from "@/lib/demo-store";
import { isSupabaseConfigured } from "@/lib/env";
import { dispatchSafeNotification } from "@/lib/notifications";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ApprovalStatus, HospitalFacility, UserProfile } from "@/lib/types";

const RegisterSchema = z.object({
  fullName: z.string().min(2, "Please enter your full name.").max(100).trim(),
  email: z.string().email("Please enter a valid email address.").trim().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters long."),
  phone: z.string().min(7, "Please enter a contact phone number.").max(30).trim(),
  role: z.enum(["donor", "hospital", "staff"]),
  hospitalName: z.string().max(140).trim().optional(),
  facilityCode: z.string().max(40).trim().optional(),
  hospitalCity: z.string().max(80).trim().optional(),
  consentCommunications: z.boolean().default(true),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check all required fields." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.role === "hospital" && (!input.hospitalName || input.hospitalName.length < 3)) {
      return NextResponse.json(
        { error: "Please provide the hospital or clinic name for verification." },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: input.email,
          password: input.password,
          options: {
            data: {
              full_name: input.fullName,
              requested_role: input.role,
            },
          },
        });
        if (error || !data.user) {
          return NextResponse.json(
            { error: error?.message || "Unable to create account." },
            { status: 400 }
          );
        }
        return NextResponse.json({
          ok: true,
          mode: "supabase",
          redirectTo: input.role === "donor" ? "/donor" : "/pending-approval",
        });
      }
    }

    // Demo Mode Registration
    const db = getDemoDb();
    if (db.users.some((u) => u.email.toLowerCase() === input.email)) {
      return NextResponse.json(
        { error: "An account with that email already exists." },
        { status: 409 }
      );
    }

    let hospitalId: string | null = null;
    let hospitalName: string | null = null;

    if (input.role === "hospital" && input.hospitalName) {
      const existingHosp = db.hospitals.find(
        (h) => h.name.toLowerCase() === input.hospitalName!.toLowerCase()
      );
      if (existingHosp) {
        hospitalId = existingHosp.id;
        hospitalName = existingHosp.name;
      } else {
        const newHosp: HospitalFacility = {
          id: `hosp-${Date.now()}`,
          name: input.hospitalName,
          facilityCode: input.facilityCode || `HOSP-${Math.floor(100 + Math.random() * 900)}`,
          address: "Pending Facility Verification",
          city: input.hospitalCity || "Boston",
          region: "Regional Network",
          contactPhone: input.phone,
          transfusionLabEmail: input.email,
          approvalStatus: "pending",
          createdAt: new Date().toISOString(),
        };
        db.hospitals.push(newHosp);
        hospitalId = newHosp.id;
        hospitalName = newHosp.name;
      }
    }

    // Security policy: Donors can access donor portal right away; Hospital & Staff require admin approval.
    const approvalStatus: ApprovalStatus = input.role === "donor" ? "approved" : "pending";

    const newUser: UserProfile & { demoPassword: string } = {
      id: `user-${Date.now()}`,
      email: input.email,
      demoPassword: input.password,
      fullName: input.fullName,
      role: input.role,
      approvalStatus,
      phone: input.phone,
      preferredChannel: "email",
      hospitalId,
      hospitalName,
      consentCommunications: input.consentCommunications,
      consentResearchAnonymized: false,
      consentEmergencyRecall: false,
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    persistDemoDb(db);

    await createDemoSessionCookie(newUser.id, newUser.role);
    appendAuditLog(
      newUser,
      "USER_REGISTERED",
      "profile",
      newUser.id,
      `Registered ${newUser.role} account (${newUser.approvalStatus}).`
    );

    if (approvalStatus === "pending") {
      await dispatchSafeNotification({
        recipientRole: "admin",
        preferredChannel: "in_app",
        category: "account",
        title: "New approval request",
        safePreviewText: `A new ${input.role} onboarding request is awaiting administrator verification.`,
      });
    }

    return NextResponse.json({
      ok: true,
      mode: "demo",
      redirectTo: approvalStatus === "approved" ? "/donor" : "/pending-approval",
      approvalStatus,
    });
  } catch {
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
