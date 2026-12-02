"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";

const DEMO_CARDS = [
  {
    role: "Donor",
    email: "donor@demo.hemalink.org",
    name: "Maya Lin",
    note: "Approved · Appointments, eligibility guidance, privacy consents",
  },
  {
    role: "Verified Hospital",
    email: "hospital@demo.hemalink.org",
    name: "Dr. Samuel Patel · St. Jude Regional",
    note: "Approved · Blood requests, tracking, staff messaging",
  },
  {
    role: "Pending Hospital",
    email: "pending-hospital@demo.hemalink.org",
    name: "Claire Moreau · Harborview Clinic",
    note: "Pending approval · Demonstrates restricted portal gating",
  },
  {
    role: "Blood Bank Staff",
    email: "staff@demo.hemalink.org",
    name: "Aris Thorne, MLS(ASCP)",
    note: "Approved · Inventory, screening, compatibility review & dispatch",
  },
  {
    role: "Administrator",
    email: "admin@demo.hemalink.org",
    name: "Elena Vance",
    note: "Approved · Approvals, centers, exports, audit logs & settings",
  },
];

export function LoginForm({
  nextUrl,
  isSupabaseMode,
}: {
  nextUrl?: string;
  isSupabaseMode: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touchedEmail, setTouchedEmail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const emailInvalid =
    touchedEmail && (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));

  async function submitCredentials(e: React.FormEvent) {
    e.preventDefault();
    setTouchedEmail(true);
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg("Please enter both your email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Sign-in failed.");
        return;
      }

      const target =
        data.approvalStatus && data.approvalStatus !== "approved"
          ? "/pending-approval"
          : nextUrl || data.redirectTo || "/";
      router.push(target);
      router.refresh();
    } catch {
      setErrorMsg("Unable to reach sign-in service.");
    } finally {
      setSubmitting(false);
    }
  }

  async function quickDemoSignIn(demoEmail: string) {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: demoEmail, demoQuickRole: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Demo sign-in failed.");
        return;
      }
      router.push(
        data.approvalStatus && data.approvalStatus !== "approved"
          ? "/pending-approval"
          : nextUrl || data.redirectTo || "/"
      );
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form
        onSubmit={(e) => void submitCredentials(e)}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6"
        aria-labelledby="login-heading"
      >
        <h1 id="login-heading" className="text-2xl font-extrabold text-slate-900">
          Sign in to HemaLink
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Access your Donor, Hospital, Blood Bank Staff, or Administrator portal.
        </p>

        <div className="mt-6">
          <div className="field-group">
            <label htmlFor="login-email" className="field-label">
              Email address <span aria-hidden="true">*</span>
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onBlur={() => setTouchedEmail(true)}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={emailInvalid || undefined}
              aria-describedby={emailInvalid ? "login-email-err" : undefined}
              placeholder="name@organization.org"
              className="field-control"
            />
            {emailInvalid && (
              <span id="login-email-err" className="field-error">
                Please enter a valid email address.
              </span>
            )}
          </div>

          <div className="field-group">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="field-label">
                Password <span aria-hidden="true">*</span>
              </label>
              <button
                type="button"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-950"
              >
                {showPassword ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Show</span>
                  </>
                )}
              </button>
            </div>
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field-control"
            />
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800"
          >
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-red-700 px-5 py-3 text-sm font-bold text-white hover:bg-red-800 disabled:bg-red-400"
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          <span>{submitting ? "Signing in…" : "Sign in"}</span>
        </button>

        <p className="mt-5 text-center text-sm text-slate-600">
          Need an account?{" "}
          <Link href="/register" className="font-bold text-red-700 hover:underline">
            Register as donor, hospital, or staff
          </Link>
        </p>
      </form>

      <aside className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
        <div className="flex items-center gap-2 text-slate-900">
          <ShieldCheck className="h-5 w-5 text-teal-700" aria-hidden="true" />
          <h2 className="text-lg font-extrabold">
            {isSupabaseMode ? "Account Access" : "Synthetic Demo Accounts"}
          </h2>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          {isSupabaseMode
            ? "Sign in with your Supabase-authenticated organization credentials."
            : "Click any synthetic demo role below for instant evaluation, or enter the email with password DemoUser!2026."}
        </p>

        {!isSupabaseMode && (
          <ul className="mt-4 space-y-2.5">
            {DEMO_CARDS.map((card) => (
              <li
                key={card.email}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {card.role} — <span className="font-medium text-slate-700">{card.name}</span>
                  </p>
                  <p className="font-mono text-xs text-slate-600">{card.email}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{card.note}</p>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void quickDemoSignIn(card.email)}
                  className="min-h-[40px] shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Use role
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
