"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, Droplet, LogOut, Menu, UserCheck } from "lucide-react";
import type { AppNotification, UserProfile } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
}

export function SiteNavClient({
  organizationName,
  user,
  initialNotifications,
}: {
  organizationName: string;
  user: UserProfile | null;
  initialNotifications: AppNotification[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [readIds, setReadIds] = useState<string[]>([]);
  const [signingOut, setSigningOut] = useState(false);

  const notifications = initialNotifications.map((n) =>
    readIds.includes(n.id) ? { ...n, isRead: true } : n
  );

  useEffect(() => {
    if (typeof HTMLElement !== "undefined" && !Object.hasOwn(HTMLElement.prototype, "popover")) {
      import("@oddbird/popover-polyfill").catch(() => {});
    }
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const portalHref = !user
    ? null
    : user.approvalStatus !== "approved"
      ? "/pending-approval"
      : user.role === "donor"
        ? "/donor"
        : user.role === "hospital"
          ? "/hospital"
          : user.role === "staff"
            ? "/staff"
            : "/admin";

  const navLinks: NavItem[] = [
    { href: "/", label: "Overview" },
    { href: "/eligibility", label: "Eligibility & FAQ" },
    { href: "/centers", label: "Centers & Drives" },
    { href: "/book", label: "Book Donation" },
    { href: "/contact", label: "Urgent & Contact" },
  ];

  if (portalHref) {
    navLinks.push({
      href: portalHref,
      label:
        user?.role === "admin"
          ? "Admin Console"
          : user?.role === "staff"
            ? "Staff & Inventory"
            : user?.role === "hospital"
              ? "Hospital Portal"
              : "Donor Portal",
    });
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  async function markNotificationRead(id: string) {
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 rounded-lg py-1 text-slate-900 no-underline"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-red-700 text-white shadow-xs">
            <Droplet className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-base font-extrabold tracking-tight text-slate-900">
              {organizationName.split(" ")[0]}
            </span>
            <span className="hidden text-[11px] font-medium text-slate-600 sm:block">
              Blood Bank Network
            </span>
          </span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-2 lg:gap-4">
          {/* Desktop inline navigation */}
          <ul className="hidden items-center gap-0.5 lg:flex">
            {navLinks.map((item) => {
              const isCurrent =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isCurrent ? "page" : undefined}
                    className="nav-link inline-flex min-h-[40px] items-center whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-950 xl:px-3"
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {user && (
              <div className="relative">
                <button
                  type="button"
                  popoverTarget="notifications-popover"
                  aria-label={`Notifications (${unreadCount} unread)`}
                  className="notif-button relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                >
                  <Bell className="h-5 w-5" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-700 px-1 text-[11px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <div
                  id="notifications-popover"
                  popover="auto"
                  className="site-menu rounded-xl border border-slate-200 bg-white p-4 shadow-xl"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <h2 className="text-sm font-bold text-slate-900">Notifications</h2>
                    <span className="text-xs text-slate-600">{unreadCount} unread</span>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-4 text-sm text-slate-600">No notifications yet.</p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {notifications.slice(0, 6).map((n) => (
                        <li
                          key={n.id}
                          className={`rounded-lg border p-2.5 text-xs ${
                            n.isRead
                              ? "border-slate-200 bg-slate-50 text-slate-600"
                              : "border-red-200 bg-red-50/50 text-slate-900"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold">{n.title}</span>
                            {!n.isRead && (
                              <button
                                type="button"
                                onClick={() => void markNotificationRead(n.id)}
                                className="shrink-0 font-semibold text-red-700 hover:underline"
                              >
                                Mark read
                              </button>
                            )}
                          </div>
                          <p className="mt-1 text-slate-700">{n.previewText}</p>
                          <p className="mt-1 text-[11px] text-slate-500">
                            Channel: {n.channel.toUpperCase()} ({n.deliveryStatus.replaceAll("_", " ")})
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {user ? (
              <div className="hidden items-center gap-2 sm:flex">
                <span className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 2xl:inline-flex">
                  <UserCheck className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  <span className="max-w-[120px] truncate">{user.fullName}</span>
                </span>
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={() => void handleSignOut()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{signingOut ? "Signing out…" : "Sign out"}</span>
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/login"
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Sign in
                </Link>
                <Link
                  href="/book"
                  className="inline-flex min-h-[44px] items-center rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
                >
                  Donate Blood
                </Link>
              </div>
            )}

            {/* Mobile Popover Menu Trigger */}
            <button
              type="button"
              popoverTarget="site-mobile-menu"
              aria-controls="site-mobile-menu"
              className="menu-button inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
              <span>Menu</span>
            </button>

            <ul
              id="site-mobile-menu"
              popover="auto"
              className="site-menu rounded-xl border border-slate-200 bg-white p-3 shadow-xl lg:hidden"
            >
              {navLinks.map((item) => {
                const isCurrent =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isCurrent ? "page" : undefined}
                      className="nav-link flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
              <li className="mt-2 border-t border-slate-200 pt-2">
                {user ? (
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={() => void handleSignOut()}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-700 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign out ({user.fullName})</span>
                  </button>
                ) : (
                  <Link
                    href="/login"
                    className="flex min-h-[44px] items-center justify-center rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
                  >
                    Sign in / Register
                  </Link>
                )}
              </li>
            </ul>
          </div>
        </nav>
      </div>
    </header>
  );
}
