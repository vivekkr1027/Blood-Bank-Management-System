import { NextResponse } from "next/server";
import { z } from "zod";
import { createDemoSessionCookie } from "@/lib/auth";
import { appendAuditLog } from "@/lib/data-service";
import { getDemoDb } from "@/lib/demo-store";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const LoginSchema = z.object({
  email: z.string().email("Please enter a valid email address.").trim().toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters.").optional(),
  demoQuickRole: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid login input." },
        { status: 400 }
      );
    }

    const { email, password, demoQuickRole } = parsed.data;

    if (isSupabaseConfigured() && !demoQuickRole) {
      if (!password) {
        return NextResponse.json({ error: "Password is required." }, { status: 400 });
      }
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error || !data.user) {
          return NextResponse.json(
            { error: error?.message || "Invalid email or password." },
            { status: 401 }
          );
        }
        return NextResponse.json({ ok: true, mode: "supabase" });
      }
    }

    // Demo Mode authentication
    const db = getDemoDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      return NextResponse.json({ error: "No account found for that email address." }, { status: 401 });
    }

    if (!demoQuickRole && user.demoPassword !== password) {
      return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
    }

    await createDemoSessionCookie(user.id, user.role);
    appendAuditLog(
      user,
      "USER_SIGN_IN",
      "profile",
      user.id,
      `Signed in as ${user.role} (${user.approvalStatus}).`
    );

    const destination =
      user.approvalStatus !== "approved"
        ? "/pending-approval"
        : user.role === "donor"
          ? "/donor"
          : user.role === "hospital"
            ? "/hospital"
            : user.role === "staff"
              ? "/staff"
              : "/admin";

    return NextResponse.json({
      ok: true,
      mode: "demo",
      redirectTo: destination,
      role: user.role,
      approvalStatus: user.approvalStatus,
    });
  } catch {
    return NextResponse.json({ error: "Unable to process sign-in request." }, { status: 500 });
  }
}
