"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const DEMO_ACCOUNTS = [
  { label: "Donor", email: "donor@demo.hemalink.org" },
  { label: "Verified Hospital", email: "hospital@demo.hemalink.org" },
  { label: "Pending Hospital", email: "pending-hospital@demo.hemalink.org" },
  { label: "Staff", email: "staff@demo.hemalink.org" },
  { label: "Admin", email: "admin@demo.hemalink.org" },
];

export function DemoRoleSwitcher({ currentEmail }: { currentEmail?: string | null }) {
  const router = useRouter();
  const [busyEmail, setBusyEmail] = useState<string | null>(null);

  async function switchRole(email: string) {
    setBusyEmail(email);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, demoQuickRole: true }),
      });
      const data = await res.json();
      if (res.ok && data.redirectTo) {
        router.push(data.redirectTo);
        router.refresh();
      }
    } finally {
      setBusyEmail(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs font-semibold text-amber-900">Quick demo switch:</span>
      {DEMO_ACCOUNTS.map((acct) => {
        const active = currentEmail?.toLowerCase() === acct.email;
        return (
          <button
            key={acct.email}
            type="button"
            disabled={busyEmail !== null}
            onClick={() => void switchRole(acct.email)}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              active
                ? "bg-amber-900 text-white"
                : "border border-amber-300 bg-white text-amber-950 hover:bg-amber-100"
            }`}
          >
            {busyEmail === acct.email ? "Switching…" : acct.label}
          </button>
        );
      })}
    </div>
  );
}
