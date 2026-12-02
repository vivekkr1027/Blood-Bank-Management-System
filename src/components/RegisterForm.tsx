"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, UserPlus } from "lucide-react";

export function RegisterForm() {
  const router = useRouter();
  const [role, setRole] = useState<"donor" | "hospital" | "staff">("donor");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [hospitalName, setHospitalName] = useState("");
  const [facilityCode, setFacilityCode] = useState("");
  const [hospitalCity, setHospitalCity] = useState("");
  const [consentCommunications, setConsentCommunications] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          password,
          role,
          hospitalName: role === "hospital" ? hospitalName : undefined,
          facilityCode: role === "hospital" ? facilityCode : undefined,
          hospitalCity: role === "hospital" ? hospitalCity : undefined,
          consentCommunications,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to register account.");
        return;
      }

      router.push(data.redirectTo || "/");
      router.refresh();
    } catch {
      setErrorMsg("Network error while creating account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs"
      aria-labelledby="register-heading"
    >
      <h1 id="register-heading" className="text-2xl font-extrabold text-slate-900">
        Create a HemaLink Account
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Donor accounts activate immediately. Hospital and Blood Bank Staff accounts require
        administrator verification before accessing restricted clinical portals.
      </p>

      <fieldset className="mt-6">
        <legend className="field-label mb-2">Select account role</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { id: "donor", title: "Blood Donor", desc: "Book & manage visits" },
            { id: "hospital", title: "Hospital / Clinic", desc: "Requires approval" },
            { id: "staff", title: "Blood Bank Staff", desc: "Requires approval" },
          ].map((opt) => (
            <label
              key={opt.id}
              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 transition ${
                role === opt.id
                  ? "border-red-700 bg-red-50/60"
                  : "border-slate-300 bg-white hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name="role"
                value={opt.id}
                checked={role === opt.id}
                onChange={() => setRole(opt.id as "donor" | "hospital" | "staff")}
                className="mt-0.5"
              />
              <span>
                <span className="block text-sm font-bold text-slate-900">{opt.title}</span>
                <span className="block text-xs text-slate-600">{opt.desc}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6">
        <div className="field-group">
          <label htmlFor="reg-name" className="field-label">
            Full name <span aria-hidden="true">*</span>
          </label>
          <input
            id="reg-name"
            name="fullName"
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="field-control"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="field-group">
            <label htmlFor="reg-email" className="field-label">
              Email address <span aria-hidden="true">*</span>
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field-control"
            />
          </div>

          <div className="field-group">
            <label htmlFor="reg-phone" className="field-label">
              Contact phone <span aria-hidden="true">*</span>
            </label>
            <input
              id="reg-phone"
              name="phone"
              type="tel"
              required
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="field-control"
            />
          </div>
        </div>

        {role === "hospital" && (
          <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h2 className="text-sm font-bold text-slate-900">Hospital / Clinic Verification</h2>
            <div className="mt-3">
              <div className="field-group">
                <label htmlFor="reg-hosp-name" className="field-label">
                  Hospital or clinic name <span aria-hidden="true">*</span>
                </label>
                <input
                  id="reg-hosp-name"
                  name="hospitalName"
                  type="text"
                  required
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  className="field-control"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field-group mb-0">
                  <label htmlFor="reg-hosp-code" className="field-label">
                    Facility / License code
                  </label>
                  <input
                    id="reg-hosp-code"
                    name="facilityCode"
                    type="text"
                    value={facilityCode}
                    onChange={(e) => setFacilityCode(e.target.value)}
                    className="field-control"
                  />
                </div>
                <div className="field-group mb-0">
                  <label htmlFor="reg-hosp-city" className="field-label">
                    City
                  </label>
                  <input
                    id="reg-hosp-city"
                    name="hospitalCity"
                    type="text"
                    value={hospitalCity}
                    onChange={(e) => setHospitalCity(e.target.value)}
                    className="field-control"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="field-group">
          <div className="flex items-center justify-between">
            <label htmlFor="reg-password" className="field-label">
              Password <span aria-hidden="true">*</span>
            </label>
            <button
              type="button"
              aria-pressed={showPassword}
              onClick={() => setShowPassword((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700"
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
            id="reg-password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            aria-describedby="reg-pass-hint"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field-control"
          />
          <span id="reg-pass-hint" className="field-hint">
            At least 8 characters. Do not reuse passwords from other systems.
          </span>
        </div>

        <label className="mb-6 flex items-start gap-2.5 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={consentCommunications}
            onChange={(e) => setConsentCommunications(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            Receive appointment or account status notifications (notification previews never include
            sensitive health details).
          </span>
        </label>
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
        <UserPlus className="h-4 w-4" aria-hidden="true" />
        <span>{submitting ? "Creating account…" : "Create account"}</span>
      </button>

      <p className="mt-4 text-center text-sm text-slate-600">
        Already registered?{" "}
        <Link href="/login" className="font-bold text-red-700 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
