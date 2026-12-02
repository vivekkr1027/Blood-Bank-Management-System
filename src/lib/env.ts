export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.NEXT_PUBLIC_SUPABASE_URL.startsWith("http")
  );
}

export function isEmailProviderConfigured(): boolean {
  return Boolean(process.env.EMAIL_PROVIDER === "resend" && process.env.RESEND_API_KEY);
}

export function isSmsProviderConfigured(): boolean {
  return Boolean(
    process.env.SMS_PROVIDER === "twilio" &&
      process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM_NUMBER
  );
}

export function getSessionSecretBytes(): Uint8Array {
  // In production, set SESSION_SECRET. In unconfigured demo deployments, use a deterministic
  // non-secret fallback derived solely for synthetic demo session cookies.
  const secret =
    process.env.SESSION_SECRET ||
    "hemalink-synthetic-demo-mode-signing-key-change-in-production";
  return new TextEncoder().encode(secret);
}
