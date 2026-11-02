"use client";

import { useEffect, useState } from "react";
import {
  Users,
  Clock3,
  CheckCircle2,
  Gift,
  XCircle,
  RefreshCw,
} from "lucide-react";

export type ReferralStatus =
  | "pending"
  | "qualified"
  | "rewarded"
  | "rejected";

export interface ReferralRecord {
  id: number;
  referred_username: string;
  referral_code_value?: string;
  status: ReferralStatus;
  registered_at: string | null;
  qualified_at: string | null;
  rewarded_at: string | null;
  fraud_flagged: boolean;
  created_at: string;
}

interface ReferralHistoryProps {
  referrals: ReferralRecord[];
  loading?: boolean;
  error?: string | null;
  activeFilter: "all" | ReferralStatus;
  onFilterChange: (
  filter: "all" | ReferralStatus
  ) => void;
  onRetry?: () => void;
}

const filters: {
  label: string;
  value: "all" | ReferralStatus;
}[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Qualified", value: "qualified" },
  { label: "Rewarded", value: "rewarded" },
  { label: "Rejected", value: "rejected" },
];

function getStatusStyle(status: ReferralStatus) {
  switch (status) {
  case "qualified":
    return {
      icon: CheckCircle2,
      className:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    };
  
  case "rewarded":
    return {
      icon: Gift,
      className:
        "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    };
  
  case "rejected":
    return {
      icon: XCircle,
      className:
        "bg-red-500/10 text-red-600 dark:text-red-400",
    };
  
  default:
    return {
      icon: Clock3,
      className:
        "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    };
  
  }
}

function formatDate(value: string | null) {
  if (!value) return "Not available";
  
  const date = new Date(value);
  
  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }
  
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function ReferralHistory({
  referrals,
  loading = false,
  error = null,
  activeFilter,
  onFilterChange,
  onRetry,
}: ReferralHistoryProps) {
  const [search, setSearch] = useState("");
  
  useEffect(() => {
    setSearch("");
  }, [activeFilter]);
  
  const normalizedSearch = search
    .trim()
    .replace(/^@/, "")
    .toLowerCase();
  
  const visibleReferrals = referrals.filter(
    (referral) =>
    referral.referred_username
    .toLowerCase()
    .includes(normalizedSearch)
  );
  
  return (
    <section
      id="referral-history"
      className="mt-8 scroll-mt-6"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-500">
            Your network
          </p>
    
          <h2 className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
            Your Referrals
          </h2>
    
          <p className="mt-1 text-xs text-gray-500 dark:text-white/40">
            Track the people you invited to Tribe.
          </p>
        </div>
    
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
          <Users size={19} />
        </div>
      </div>
    
      <div className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-white/[0.07] dark:bg-[#111111] sm:p-4">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {filters.map((filter) => {
            const selected =
              activeFilter === filter.value;
    
            return (
              <button
                key={filter.value}
                type="button"
                onClick={() =>
                  onFilterChange(filter.value)
                }
                aria-pressed={selected}
                className={`shrink-0 rounded-full px-3 py-2 text-xs font-medium transition ${
                  selected
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-white/[0.06] dark:text-white/60 dark:hover:bg-white/10"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
    
        <div className="mt-2">
          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search username..."
            aria-label="Search referrals by username"
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-indigo-500 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white dark:placeholder:text-white/30"
          />
        </div>
    
        {loading ? (
          <div className="space-y-3 py-5">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="flex animate-pulse items-center gap-3 rounded-xl bg-gray-100 p-4 dark:bg-white/[0.04]"
              >
                <div className="h-10 w-10 rounded-full bg-gray-200 dark:bg-white/10" />
    
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-28 rounded bg-gray-200 dark:bg-white/10" />
                  <div className="h-2 w-20 rounded bg-gray-200 dark:bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="py-8 text-center">
            <p className="text-sm text-red-500">
              {error}
            </p>
    
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white"
              >
                <RefreshCw size={14} />
                Try again
              </button>
            )}
          </div>
        ) : visibleReferrals.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
              <Users size={22} />
            </div>
    
            <h3 className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">
              {search
                ? "No matching referrals"
                : activeFilter === "all"
                  ? "Your Tribe is waiting"
                  : `No ${activeFilter} referrals`}
            </h3>
    
            <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-gray-500 dark:text-white/40">
              {search
                ? "Try searching for a different username."
                : "Your invited users will appear here as their referrals are recorded."}
            </p>
          </div>
        ) : (
          <div className="mt-3 divide-y divide-gray-100 dark:divide-white/[0.06]">
            {visibleReferrals.map((referral) => {
              const statusStyle = getStatusStyle(
                referral.status
              );
              const StatusIcon = statusStyle.icon;
    
              return (
                <div
                  key={referral.id}
                  className="flex items-center gap-3 py-4 first:pt-2 last:pb-2"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/10 text-sm font-semibold text-indigo-500">
                    {referral.referred_username
                      .charAt(0)
                      .toUpperCase()}
                  </div>
    
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                      @{referral.referred_username}
                    </p>
    
                    <p className="mt-1 text-[11px] text-gray-500 dark:text-white/40">
                      Joined referral list ·{" "}
                      {formatDate(
                        referral.registered_at ??
                          referral.created_at
                      )}
                    </p>
    
                    {referral.fraud_flagged && (
                      <p className="mt-1 text-[10px] text-amber-600 dark:text-amber-400">
                        Under review
                      </p>
                    )}
                  </div>
    
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-medium capitalize ${statusStyle.className}`}
                  >
                    <StatusIcon size={12} />
                    {referral.status}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  
  );
}