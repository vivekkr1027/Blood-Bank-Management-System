"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Calendar, Clock, MapPin, Phone, Search } from "lucide-react";
import { formatConfiguredDate } from "@/lib/format";
import type { DateFormatOption, DonationCenter } from "@/lib/types";

export function CentersExplorer({
  centers,
  dateFormat,
}: {
  centers: DonationCenter[];
  dateFormat: DateFormatOption;
}) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "fixed_center" | "mobile_drive">("all");
  const [regionFilter, setRegionFilter] = useState("all");

  const regions = useMemo(
    () => Array.from(new Set(centers.map((c) => c.region))).sort(),
    [centers]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return centers.filter((c) => {
      if (typeFilter !== "all" && c.centerType !== typeFilter) return false;
      if (regionFilter !== "all" && c.region !== regionFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
      );
    });
  }, [centers, query, regionFilter, typeFilter]);

  return (
    <div>
      <search className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="grid gap-4 sm:grid-cols-3"
          aria-label="Filter donation centers and drives"
        >
          <div className="field-group mb-0">
            <label htmlFor="center-search" className="field-label">
              Search city, address, or center
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-slate-500"
                aria-hidden="true"
              />
              <input
                id="center-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Boston, Cambridge, Civic"
                className="field-control w-full pl-9"
              />
            </div>
          </div>

          <div className="field-group mb-0">
            <label htmlFor="center-type" className="field-label">
              Site type
            </label>
            <select
              id="center-type"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "all" | "fixed_center" | "mobile_drive")
              }
              className="field-control w-full"
            >
              <option value="all">All centers &amp; drives</option>
              <option value="fixed_center">Fixed Donor Centers</option>
              <option value="mobile_drive">Mobile Blood Drives</option>
            </select>
          </div>

          <div className="field-group mb-0">
            <label htmlFor="center-region" className="field-label">
              Region
            </label>
            <select
              id="center-region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="field-control w-full"
            >
              <option value="all">All regions</option>
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </form>
      </search>

      <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
        <p role="status">
          Showing <strong>{filtered.length}</strong> of {centers.length} active collection sites
        </p>
        {(query || typeFilter !== "all" || regionFilter !== "all") && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setTypeFilter("all");
              setRegionFilter("all");
            }}
            className="font-semibold text-red-700 hover:underline"
          >
            Reset filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-base font-bold text-slate-900">No matching centers or drives</h2>
          <p className="mt-1 text-sm text-slate-600">
            Try clearing your search query or switching regions.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {filtered.map((center) => {
            const remaining = Math.max(0, center.dailyCapacity - (center.bookedCount ?? 0));
            return (
              <article
                key={center.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-2xs"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        center.centerType === "mobile_drive"
                          ? "bg-sky-50 text-sky-900 border border-sky-200"
                          : "bg-slate-100 text-slate-800 border border-slate-200"
                      }`}
                    >
                      {center.centerType === "mobile_drive" ? "Mobile Blood Drive" : "Fixed Center"}
                    </span>
                    <span className="text-xs font-semibold text-teal-800">
                      {remaining} slots open today
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-extrabold text-slate-900">{center.name}</h2>

                  <dl className="mt-3 space-y-2 text-sm text-slate-600">
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                      <dd>
                        {center.address}, {center.city} ({center.region})
                      </dd>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                      <dd>{center.operatingHours}</dd>
                    </div>
                    {center.driveDate && (
                      <div className="flex items-center gap-2 font-semibold text-slate-800">
                        <Calendar className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                        <dd>Drive date: {formatConfiguredDate(center.driveDate, dateFormat)}</dd>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                      <dd>{center.phone}</dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4">
                  <span className="text-xs text-slate-500">
                    Daily capacity: {center.dailyCapacity}
                  </span>
                  <Link
                    href={`/book?centerId=${center.id}`}
                    className="inline-flex min-h-[44px] items-center rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
                  >
                    Book appointment
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
