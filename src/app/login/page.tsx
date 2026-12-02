import { Suspense } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "@/components/LoginForm";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  return <LoginForm nextUrl={params.next} isSupabaseMode={isSupabaseConfigured()} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-slate-200" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
