import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { getDemoDb } from "./demo-store";
import { getSessionSecretBytes, isSupabaseConfigured } from "./env";
import { createSupabaseServerClient } from "./supabase/server";
import type { UserProfile, UserRole } from "./types";

export const DEMO_SESSION_COOKIE = "hemalink_demo_session";

interface DemoTokenPayload {
  userId: string;
  role: UserRole;
}

export async function createDemoSessionCookie(userId: string, role: UserRole): Promise<void> {
  const token = await new SignJWT({ userId, role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSessionSecretBytes());

  const cookieStore = await cookies();
  cookieStore.set(DEMO_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearDemoSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_SESSION_COOKIE);
}

function sanitizeProfile(
  raw: UserProfile & { demoPassword?: string }
): UserProfile {
  const { demoPassword: _ignored, ...profile } = raw;
  void _ignored;
  return profile;
}

export async function getCurrentSessionUser(): Promise<UserProfile | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select(
            "id, email, full_name, role, approval_status, phone, preferred_channel, hospital_id, blood_group, preferred_center_id, consent_communications, consent_research_anonymized, consent_emergency_recall, created_at, hospitals(name)"
          )
          .eq("id", user.id)
          .single();

        if (profile) {
          const hospitalObj = profile.hospitals as unknown as { name?: string } | null;
          return {
            id: profile.id,
            email: profile.email,
            fullName: profile.full_name,
            role: profile.role,
            approvalStatus: profile.approval_status,
            phone: profile.phone ?? "",
            preferredChannel: profile.preferred_channel,
            hospitalId: profile.hospital_id,
            hospitalName: hospitalObj?.name ?? null,
            bloodGroup: profile.blood_group,
            preferredCenterId: profile.preferred_center_id,
            consentCommunications: profile.consent_communications,
            consentResearchAnonymized: profile.consent_research_anonymized,
            consentEmergencyRecall: profile.consent_emergency_recall,
            createdAt: profile.created_at,
          };
        }
      }
    }
  }

  // Demo mode session cookie verification
  const cookieStore = await cookies();
  const token = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSessionSecretBytes(), {
      algorithms: ["HS256"],
    });
    const parsed = payload as unknown as DemoTokenPayload;
    if (!parsed.userId) return null;

    const db = getDemoDb();
    const user = db.users.find((u) => u.id === parsed.userId);
    return user ? sanitizeProfile(user) : null;
  } catch {
    return null;
  }
}

export async function requireAuthenticatedUser(): Promise<UserProfile> {
  const user = await getCurrentSessionUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requirePortalUser(allowedRoles: UserRole[]): Promise<UserProfile> {
  const user = await requireAuthenticatedUser();

  if (user.approvalStatus !== "approved") {
    redirect("/pending-approval");
  }

  if (!allowedRoles.includes(user.role)) {
    redirect("/");
  }

  return user;
}

export async function authorizeApiRequest(
  allowedRoles: UserRole[]
): Promise<{ ok: true; user: UserProfile } | { ok: false; status: number; error: string }> {
  const user = await getCurrentSessionUser();
  if (!user) {
    return { ok: false, status: 401, error: "Authentication required." };
  }
  if (user.approvalStatus !== "approved") {
    return {
      ok: false,
      status: 403,
      error: "Account approval is required before accessing restricted features.",
    };
  }
  if (!allowedRoles.includes(user.role)) {
    return {
      ok: false,
      status: 403,
      error: "Insufficient role permissions for this operation.",
    };
  }
  return { ok: true, user };
}
