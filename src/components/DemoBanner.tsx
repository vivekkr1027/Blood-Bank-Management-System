import { Info } from "lucide-react";
import { getCurrentSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { DemoRoleSwitcher } from "./DemoRoleSwitcher";

export async function DemoBanner() {
  const supabaseReady = isSupabaseConfigured();
  if (supabaseReady) {
    return null;
  }

  const user = await getCurrentSessionUser();

  return (
    <div
      role="region"
      aria-label="Demo mode notice"
      className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-amber-950"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm">
          <Info className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
          <p>
            <strong className="font-bold">Demo Mode (Synthetic Data):</strong> Supabase, email,
            and SMS providers are not configured. All records are synthetic sample data.
          </p>
        </div>
        <DemoRoleSwitcher currentEmail={user?.email} />
      </div>
    </div>
  );
}
