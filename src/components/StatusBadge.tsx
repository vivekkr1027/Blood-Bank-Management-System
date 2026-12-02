import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Lock,
  ShieldAlert,
  Truck,
  XCircle,
} from "lucide-react";

type Variant =
  | "success"
  | "warning"
  | "danger"
  | "neutral"
  | "info"
  | "locked";

const VARIANT_MAP: Record<
  Variant,
  { classes: string; Icon: typeof CheckCircle2 }
> = {
  success: {
    classes: "bg-teal-50 text-teal-800 border-teal-200",
    Icon: CheckCircle2,
  },
  warning: {
    classes: "bg-amber-50 text-amber-900 border-amber-200",
    Icon: Clock,
  },
  danger: {
    classes: "bg-red-50 text-red-800 border-red-200",
    Icon: ShieldAlert,
  },
  neutral: {
    classes: "bg-slate-100 text-slate-700 border-slate-200",
    Icon: AlertCircle,
  },
  info: {
    classes: "bg-sky-50 text-sky-900 border-sky-200",
    Icon: Truck,
  },
  locked: {
    classes: "bg-rose-50 text-rose-900 border-rose-200",
    Icon: Lock,
  },
};

export function inferStatusVariant(status: string): Variant {
  const s = status.toLowerCase();
  if (
    ["available", "cleared", "approved", "confirmed", "fulfilled", "healthy", "processed"].includes(
      s
    )
  ) {
    return "success";
  }
  if (
    [
      "pending",
      "pending_screening",
      "under_review",
      "submitted",
      "scheduled",
      "partially_allocated",
      "low",
      "returned",
      "urgent",
    ].includes(s)
  ) {
    return "warning";
  }
  if (["dispatched", "reserved", "checked_in"].includes(s)) {
    return "info";
  }
  if (["quarantined", "reactive_hold"].includes(s)) {
    return "locked";
  }
  if (["expired", "discarded", "rejected", "suspended", "declined", "critical", "massive_transfusion"].includes(s)) {
    return "danger";
  }
  return "neutral";
}

export function StatusBadge({
  status,
  label,
  variant,
}: {
  status: string;
  label?: string;
  variant?: Variant;
}) {
  const resolved = variant ?? inferStatusVariant(status);
  const { classes, Icon } = VARIANT_MAP[resolved];
  const display =
    label ?? status.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());

  if (status === "cancelled" || status === "no_show") {
    return (
      <span className="status-pill inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{display}</span>
      </span>
    );
  }

  return (
    <span
      className={`status-pill inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{display}</span>
    </span>
  );
}
