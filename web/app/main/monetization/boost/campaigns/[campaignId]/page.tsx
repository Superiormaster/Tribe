"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  Activity,
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  Eye,
  MousePointerClick,
  RefreshCw,
  Target,
  TrendingUp,
  Users,
  Video,
  Wallet,
  Clock3,
  CheckCircle2,
} from "lucide-react";

import { useParams } from "next/navigation";
import { useNavigation } from "@/utils/useNavigation";
import { apiRequest } from "@/utils/api";

type DailyDelivery = {
  delivery_date: string;
  impressions: number;
  qualified_views: number;
  engagements: number;
  spend_trbc: string | number;
};

type BoostAnalytics = {
  campaign: {
    id: number;
    objective: string;
    status: string;
    budget_trbc: string;
    spent_trbc: string;
    remaining_budget_trbc: string;
    currency: string;
    start_date: string | null;
    end_date: string | null;
    created_at: string | null;
  };

  summary: {
    impressions: number;
    unique_reach: number;
    qualified_views: number;
    engagements: number;
    engagement_rate: number;
  };

  daily: DailyDelivery[];

  tracking: {
    impression_events: number;
    qualified_view_events: number;
    engagement_events: number;
  };

  reservations: {
    reserved: number;
    impression: number;
    expired: number;
  };
};

function formatNumber(
  value: number | string | null | undefined,
) {
  const number = Number(value ?? 0);

  return new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 8,
  }).format(
    Number.isFinite(number) ? number : 0,
  );
}

function formatAmount(
  value: number | string | null | undefined,
  currency = "TRBC",
) {
  return `${formatNumber(value)} ${currency}`;
}

function formatDate(
  value: string | null | undefined,
) {
  if (!value) {
    return "Not set";
  }

  // Date-only values should not shift to the previous
  // day because of timezone conversion.
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);

  const date = dateOnly
    ? new Date(`${value}T12:00:00`)
    : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function statusLabel(status: string) {
  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase(),
    );
}

function statusClasses(status: string) {
  switch (status) {
    case "active":
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";

    case "scheduled":
      return "bg-blue-500/10 text-blue-600 dark:text-blue-400";

    case "completed":
      return "bg-gray-500/10 text-gray-600 dark:text-gray-300";

    case "paused":
      return "bg-orange-500/10 text-orange-600 dark:text-orange-400";

    case "rejected":
    case "cancelled":
    case "failed":
      return "bg-red-500/10 text-red-600 dark:text-red-400";

    default:
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400";
  }
}

export default function BoostCampaignAnalyticsPage() {
  const params = useParams();
  const { push } = useNavigation();

  const rawCampaignId = params.campaignId;

  const campaignId = Array.isArray(rawCampaignId)
    ? rawCampaignId[0]
    : rawCampaignId;

  const [data, setData] =
    useState<BoostAnalytics | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const campaignsUrl =
    "/main/monetization/boost/campaigns";

  const loadAnalytics = useCallback(
    async (refresh = false) => {
      if (
        !campaignId ||
        !/^\d+$/.test(String(campaignId))
      ) {
        setError("Invalid Boost campaign ID.");
        setLoading(false);
        setRefreshing(false);
        return;
      }

      try {
        if (refresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError(null);

        const response = await apiRequest(
          `api/advertising/boosts/${campaignId}/analytics/`,
          {
            method: "GET",
          },
        );

        if (
          !response?.campaign ||
          !response?.summary ||
          !Array.isArray(response?.daily) ||
          !response?.tracking ||
          !response?.reservations
        ) {
          throw new Error(
            "The analytics response is incomplete. Please check the Django analytics endpoint.",
          );
        }

        setData(response as BoostAnalytics);
      } catch (err: unknown) {
        console.error(
          "[Boost Analytics] Failed to load campaign:",
          err,
        );

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load campaign analytics.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [campaignId],
  );

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 px-4 py-6 dark:bg-[#090909]">
        <div className="mx-auto max-w-5xl space-y-5">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-gray-200 dark:bg-white/[0.06]" />

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map(
              (_, index) => (
                <div
                  key={index}
                  className="h-28 animate-pulse rounded-2xl bg-white dark:bg-[#111111]"
                />
              ),
            )}
          </div>

          <div className="h-64 animate-pulse rounded-2xl bg-white dark:bg-[#111111]" />
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="min-h-screen bg-gray-100 px-4 py-8 dark:bg-[#090909]">
        <div className="mx-auto max-w-3xl">
          <button
            type="button"
            onClick={() => push(campaignsUrl)}
            className="mb-6 flex items-center gap-2 text-sm text-gray-600 dark:text-white/60"
          >
            <ArrowLeft size={16} />
            Back to campaigns
          </button>

          <div className="rounded-2xl border border-red-200 bg-white p-6 dark:border-red-900/40 dark:bg-[#111111]">
            <AlertCircle
              size={28}
              className="text-red-500"
            />

            <h1 className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">
              Unable to load analytics
            </h1>

            <p className="mt-2 text-sm text-gray-600 dark:text-white/50">
              {error ||
                "Campaign analytics are unavailable."}
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  void loadAnalytics()
                }
                className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Try again
              </button>

              <button
                type="button"
                onClick={() => push(campaignsUrl)}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:border-white/10 dark:text-white/70"
              >
                Back to campaigns
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const {
    campaign,
    summary,
    daily,
    tracking,
    reservations,
  } = data;

  const budget =
    Number(campaign.budget_trbc) || 0;

  const spent =
    Number(campaign.spent_trbc) || 0;

  // Use the authoritative campaign values to avoid
  // displaying a negative or stale remaining balance.
  const remainingBudget = Math.max(
    0,
    budget - spent,
  );

  const spentPercentage =
    budget > 0
      ? Math.min(
          100,
          Math.max(0, (spent / budget) * 100),
        )
      : 0;

  const maxDailyImpressions = Math.max(
    1,
    ...daily.map(
      (item) => Number(item.impressions) || 0,
    ),
  );

  return (
    <main className="min-h-screen bg-gray-100 pb-24 dark:bg-[#090909]">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
        {/* Navigation */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => push(campaignsUrl)}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-white/[0.08] dark:bg-[#111111] dark:text-white/70"
          >
            <ArrowLeft size={15} />
            My campaigns
          </button>

          <button
            type="button"
            onClick={() =>
              void loadAnalytics(true)
            }
            disabled={refreshing}
            aria-label="Refresh analytics"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 dark:border-white/[0.08] dark:bg-[#111111] dark:text-white/60"
          >
            <RefreshCw
              size={16}
              className={
                refreshing ? "animate-spin" : ""
              }
            />
          </button>
        </div>

        {/* Campaign heading */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#111111] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
                <BarChart3 size={21} />
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-500 dark:text-indigo-400">
                  Tribe Boost Analytics
                </p>

                <h1 className="mt-1 text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">
                  Campaign #{campaign.id}
                </h1>

                <p className="mt-1 text-sm capitalize text-gray-500 dark:text-white/40">
                  {campaign.objective.replaceAll(
                    "_",
                    " ",
                  )}{" "}
                  objective
                </p>
              </div>
            </div>

            <span
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusClasses(
                campaign.status,
              )}`}
            >
              {statusLabel(campaign.status)}
            </span>
          </div>

          <div className="mt-5 grid gap-4 border-t border-gray-100 pt-4 dark:border-white/[0.06] sm:grid-cols-2">
            <div>
              <p className="text-xs text-gray-500 dark:text-white/40">
                Campaign period
              </p>

              <p className="mt-1 flex items-center gap-2 text-sm font-medium text-gray-800 dark:text-white/80">
                <CalendarDays
                  size={15}
                  className="text-indigo-500"
                />
                {formatDate(campaign.start_date)} –{" "}
                {formatDate(campaign.end_date)}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500 dark:text-white/40">
                Created
              </p>

              <p className="mt-1 text-sm font-medium text-gray-800 dark:text-white/80">
                {formatDate(campaign.created_at)}
              </p>
            </div>
          </div>
        </section>

        {/* Performance overview */}
        <section className="mt-6">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-gray-800 dark:text-white">
              Performance overview
            </h2>

            <p className="mt-1 text-xs text-gray-500 dark:text-white/40">
              Delivery metrics recorded by Tribe.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard
              label="Impressions"
              value={formatNumber(
                summary.impressions,
              )}
              icon={<Eye size={18} />}
              description="Recorded ad deliveries"
            />

            <MetricCard
              label="Unique reach"
              value={formatNumber(
                summary.unique_reach,
              )}
              icon={<Users size={18} />}
              description="Distinct reached users"
            />

            <MetricCard
              label="Qualified views"
              value={formatNumber(
                summary.qualified_views,
              )}
              icon={<Video size={18} />}
              description="Qualified viewing events"
            />

            <MetricCard
              label="Engagements"
              value={formatNumber(
                summary.engagements,
              )}
              icon={<Activity size={18} />}
              description="Recorded interactions"
            />

            <MetricCard
              label="Engagement rate"
              value={`${formatNumber(
                summary.engagement_rate,
              )}%`}
              icon={<TrendingUp size={18} />}
              description="Engagements ÷ impressions"
            />

            <MetricCard
              label="Total budget"
              value={formatAmount(
                campaign.budget_trbc,
                campaign.currency,
              )}
              icon={<Wallet size={18} />}
              description="Allocated campaign budget"
            />

            <MetricCard
              label="Total spent"
              value={formatAmount(
                campaign.spent_trbc,
                campaign.currency,
              )}
              icon={<Target size={18} />}
              description="Authoritative campaign spend"
            />

            <MetricCard
              label="Budget remaining"
              value={formatAmount(
                remainingBudget,
                campaign.currency,
              )}
              icon={<Wallet size={18} />}
              description="Budget minus campaign spend"
            />
          </div>
        </section>

        {/* Budget usage */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#111111]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-gray-800 dark:text-white">
                Budget usage
              </h2>

              <p className="mt-1 text-xs text-gray-500 dark:text-white/40">
                How much of your allocated budget has been spent.
              </p>
            </div>

            <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
              {formatNumber(spentPercentage)}%
            </span>
          </div>

          <div
            className="mt-4 h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-white/[0.07]"
            role="progressbar"
            aria-label="Budget spent"
            aria-valuenow={Math.round(
              spentPercentage,
            )}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-500"
              style={{
                width: `${spentPercentage}%`,
              }}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-white/40">
            <span>
              Spent:{" "}
              {formatAmount(
                spent,
                campaign.currency,
              )}
            </span>

            <span>
              Remaining:{" "}
              {formatAmount(
                remainingBudget,
                campaign.currency,
              )}
            </span>

            <span>
              Budget:{" "}
              {formatAmount(
                budget,
                campaign.currency,
              )}
            </span>
          </div>
        </section>

        {/* Daily delivery */}
        <section className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]">
          <div className="border-b border-gray-100 p-5 dark:border-white/[0.06]">
            <h2 className="text-sm font-semibold text-gray-800 dark:text-white">
              Daily delivery
            </h2>

            <p className="mt-1 text-xs text-gray-500 dark:text-white/40">
              Recorded impressions, engagement, and spend by day.
            </p>
          </div>

          {daily.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <BarChart3
                size={28}
                className="mx-auto text-gray-400 dark:text-white/20"
              />

              <p className="mt-3 text-sm font-medium text-gray-700 dark:text-white/70">
                No daily delivery data yet
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-white/40">
                Statistics will appear when delivery records are created.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-5 p-5">
                {daily.map((item) => {
                  const impressions =
                    Number(item.impressions) || 0;

                  const width = Math.max(
                    impressions > 0 ? 2 : 0,
                    (impressions /
                      maxDailyImpressions) *
                      100,
                  );

                  return (
                    <div
                      key={item.delivery_date}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-gray-700 dark:text-white/70">
                          {formatDate(
                            item.delivery_date,
                          )}
                        </p>

                        <p className="text-xs font-semibold text-gray-800 dark:text-white">
                          {formatNumber(
                            impressions,
                          )}{" "}
                          impressions
                        </p>
                      </div>

                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{
                            width: `${width}%`,
                          }}
                        />
                      </div>

                      <div className="mt-2 grid grid-cols-3 gap-2">
                        <MiniStat
                          label="Qualified views"
                          value={
                            item.qualified_views
                          }
                        />

                        <MiniStat
                          label="Engagements"
                          value={item.engagements}
                        />

                        <MiniStat
                          label="Daily spend"
                          value={formatAmount(
                            item.spend_trbc,
                            campaign.currency,
                          )}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="overflow-x-auto border-t border-gray-100 dark:border-white/[0.06]">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead className="bg-gray-50 text-gray-500 dark:bg-white/[0.025] dark:text-white/40">
                    <tr>
                      <th className="px-5 py-3 font-medium">
                        Date
                      </th>
                      <th className="px-4 py-3 font-medium">
                        Impressions
                      </th>
                      <th className="px-4 py-3 font-medium">
                        Qualified views
                      </th>
                      <th className="px-4 py-3 font-medium">
                        Engagements
                      </th>
                      <th className="px-5 py-3 text-right font-medium">
                        Spend
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                    {daily.map((item) => (
                      <tr
                        key={`table-${item.delivery_date}`}
                      >
                        <td className="whitespace-nowrap px-5 py-3 text-gray-700 dark:text-white/70">
                          {formatDate(
                            item.delivery_date,
                          )}
                        </td>

                        <td className="px-4 py-3 text-gray-700 dark:text-white/70">
                          {formatNumber(
                            item.impressions,
                          )}
                        </td>

                        <td className="px-4 py-3 text-gray-700 dark:text-white/70">
                          {formatNumber(
                            item.qualified_views,
                          )}
                        </td>

                        <td className="px-4 py-3 text-gray-700 dark:text-white/70">
                          {formatNumber(
                            item.engagements,
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-3 text-right font-medium text-gray-800 dark:text-white/80">
                          {formatAmount(
                            item.spend_trbc,
                            campaign.currency,
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="px-5 pb-4 pt-3 text-[10px] text-gray-500 dark:text-white/35">
                Qualified views count viewing events, not distinct users.
                Unique reach is reported separately.
              </p>
            </>
          )}
        </section>

        {/* Tracking event audit */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#111111]">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
              <MousePointerClick size={19} />
            </div>

            <div>
              <h2 className="text-sm font-semibold text-gray-800 dark:text-white">
                Tracking event audit
              </h2>

              <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
                Events stored in Tribe's Boost tracking system.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <AuditRow
              label="Impression events"
              value={tracking.impression_events}
              description="Recorded impression events"
              icon={<Eye size={16} />}
            />

            <AuditRow
              label="Qualified-view events"
              value={
                tracking.qualified_view_events
              }
              description="Recorded qualified views"
              icon={<Video size={16} />}
            />

            <AuditRow
              label="Engagement events"
              value={tracking.engagement_events}
              description="Recorded interactions"
              icon={<Activity size={16} />}
            />
          </div>

          <div className="mt-4 rounded-xl bg-gray-50 p-3 dark:bg-white/[0.025]">
            <p className="text-xs leading-5 text-gray-500 dark:text-white/40">
              Event totals are separate from daily counters.
              Duplicate event IDs should not create additional
              billable impressions.
            </p>
          </div>
        </section>

        {/* Reservation statistics */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#111111]">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
              <Clock3 size={19} />
            </div>

            <div>
              <h2 className="text-sm font-semibold text-gray-800 dark:text-white">
                Delivery reservations
              </h2>

              <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
                Delivery reservations recorded for this campaign.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <AuditRow
              label="Reserved"
              value={reservations.reserved}
              description="Awaiting impression recording"
              icon={<Clock3 size={16} />}
            />

            <AuditRow
              label="Impression recorded"
              value={reservations.impression}
              description="Reservations with an impression"
              icon={<CheckCircle2 size={16} />}
            />

            <AuditRow
              label="Expired"
              value={reservations.expired}
              description="Expired delivery reservations"
              icon={<AlertCircle size={16} />}
            />
          </div>
        </section>
      </div>
    </main>
  );
}

function MetricCard({
  label,
  value,
  icon,
  description,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  description: string;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#111111]">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
        {icon}
      </div>

      <p className="mt-4 break-words text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">
        {value}
      </p>

      <p className="mt-1 text-xs font-semibold text-gray-700 dark:text-white/70">
        {label}
      </p>

      <p className="mt-1 text-[10px] leading-4 text-gray-500 dark:text-white/35">
        {description}
      </p>
    </div>
  );
}

function MiniStat({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[9px] text-gray-500 dark:text-white/35">
        {label}
      </p>

      <p className="mt-1 break-words text-[11px] font-semibold text-gray-700 dark:text-white/70">
        {formatNumber(value)}
      </p>
    </div>
  );
}

function AuditRow({
  label,
  value,
  description,
  icon,
}: {
  label: string;
  value: number;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-gray-100 p-4 dark:border-white/[0.06]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-gray-600 dark:text-white/50">
          {label}
        </p>

        <span className="text-indigo-500 dark:text-indigo-400">
          {icon}
        </span>
      </div>

      <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
        {formatNumber(value)}
      </p>

      <p className="mt-1 text-[10px] leading-4 text-gray-500 dark:text-white/35">
        {description}
      </p>
    </div>
  );
}