"use client";

import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center" role="alert">
      <p className="font-mono text-xs font-bold uppercase tracking-wider text-red-700">
        Operational Error
      </p>
      <h1 className="mt-2 text-2xl font-extrabold text-slate-900">Something went wrong</h1>
      <p className="mt-2 text-sm text-slate-600">
        {error.message || "An unexpected error occurred while loading this portal."}
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="min-h-[44px] rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800"
        >
          Overview
        </Link>
      </div>
    </div>
  );
}
