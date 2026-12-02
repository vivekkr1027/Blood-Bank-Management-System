import type { DateFormatOption, SystemSettings } from "./types";

export function formatConfiguredDate(
  isoDateOrTimestamp: string | null | undefined,
  format: DateFormatOption = "YYYY-MM-DD"
): string {
  if (!isoDateOrTimestamp) return "—";
  const datePart = isoDateOrTimestamp.slice(0, 10);
  const [y, m, d] = datePart.split("-");
  if (!y || !m || !d) return isoDateOrTimestamp;

  if (format === "MM/DD/YYYY") return `${m}/${d}/${y}`;
  if (format === "DD/MM/YYYY") return `${d}/${m}/${y}`;
  return `${y}-${m}-${d}`;
}

export function formatConfiguredDateTime(
  timestamp: string | null | undefined,
  settings?: Pick<SystemSettings, "dateFormat" | "timezone">
): string {
  if (!timestamp) return "—";
  const dateStr = formatConfiguredDate(timestamp, settings?.dateFormat ?? "YYYY-MM-DD");
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return dateStr;

  try {
    const timeStr = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: settings?.timezone || "UTC",
    }).format(d);
    return `${dateStr} ${timeStr}`;
  } catch {
    return `${dateStr} ${timestamp.slice(11, 16)}`;
  }
}

export function formatCurrencyAmount(amount: number, currencyCode = "USD", countryCode = "US"): string {
  try {
    return new Intl.NumberFormat(`en-${countryCode}`, {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
}
