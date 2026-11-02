"use client";

import {
  useMemo,
} from "react";

import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";

import {
  useNavigation,
} from "@/utils/useNavigation";

import { useApplyForMonetization } from "@/hooks/monetization/useApplyForMonetization";

import {
  useMonetizationProgress,
} from "@/hooks/monetization/useMonetizationProgress";

import type {
  MonetizationProgressResponse,
} from "@/utils/monetization/types/monetization";

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getStatusLabel(status: string) {
  switch (status) {
    case "active":
      return "Monetization active";

    case "eligible":
      return "Eligible for monetization";

    case "suspended":
      return "Monetization suspended";

    default:
      return "Building eligibility";
  }
}

function getStatusDescription(
  status: string,
  isEligible: boolean
) {
  if (status === "active") {
    return "Your creator monetization status is active.";
  }

  if (status === "suspended") {
    return "Monetization is suspended. Contact support or review your account status.";
  }

  if (isEligible) {
    return "You have met the eligibility requirements. Activation is handled by the backend.";
  }

  return "Continue publishing approved content and building genuine audience engagement.";
}

function ProgressBar({
  current,
  required,
  percentage,
}: {
  current: number;
  required: number;
  percentage: number;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-xs">
        <span className="text-gray-500 dark:text-white/40">
          {formatNumber(current)} of {formatNumber(required)}
        </span>

        <span className="font-semibold text-indigo-600 dark:text-indigo-300">
          {percentage.toFixed(1)}%
        </span>
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-gray-300 dark:bg-white/[0.07]"
        role="progressbar"
        aria-valuenow={Math.min(100, percentage)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-indigo-500 transition-all duration-500"
          style={{
            width: `${Math.min(100, Math.max(0, percentage))}%`,
          }}
        />
      </div>
    </div>
  );
}

function MetricCard({
  icon,
  title,
  description,
  current,
  required,
  percentage,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  current: number;
  required: number;
  percentage: number;
}) {
  return (
    <section className="rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/[0.06] dark:bg-white/[0.025]">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
          {icon}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">
            {title}
          </h2>

          <p className="mt-1 text-[11px] leading-5 text-gray-500 dark:text-white/35">
            {description}
          </p>
        </div>
      </div>

      <p className="mt-5 text-2xl font-semibold">
        {formatNumber(current)}
      </p>

      <p className="mb-4 mt-1 text-[10px] text-gray-500 dark:text-white/30">
        Target: {formatNumber(required)}
      </p>

      <ProgressBar
        current={current}
        required={required}
        percentage={percentage}
      />
    </section>
  );
}

function getCriteriaLabel(key: string) {
  const labels: Record<string, string> = {
    accountVerified: "Account verification",
    accountAgeMet: "Minimum account age",
    minimumViewsMet: "Monthly view target",
    minimumPostsMet: "Monthly post target",
    minimumEngagementMet: "Engagement requirements",
    originalContentMet: "Published content",
    policyRequirementsMet: "Policy compliance",
    fraudRequirementsMet: "Fraud checks",
    accountActive: "Active account",
  };

  return labels[key] ?? key;
}

function CriteriaList({
  criteria,
}: {
  criteria: Record<string, boolean>;
}) {
  return (
    <section className="rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/[0.06] dark:bg-white/[0.025]">
      <div className="mb-4">
        <h2 className="text-sm font-semibold">
          Eligibility checklist
        </h2>

        <p className="mt-1 text-[11px] leading-5 text-gray-500 dark:text-white/35">
          These checks determine whether your account meets
          the current monetization requirements.
        </p>
      </div>

      <div className="space-y-3">
        {Object.entries(criteria).map(
          ([key, met]) => (
            <div
              key={key}
              className="flex items-center justify-between gap-3 rounded-xl bg-gray-100 px-3 py-3 dark:bg-white/[0.025]"
            >
              <span className="text-xs">
                {getCriteriaLabel(key)}
              </span>

              <span
                className={[
                  "flex shrink-0 items-center gap-1.5 text-[10px] font-semibold",
                  met
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-gray-500 dark:text-white/35",
                ].join(" ")}
              >
                {met ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}

                {met ? "Met" : "Not met"}
              </span>
            </div>
          )
        )}
      </div>
    </section>
  );
}

function getLevelDescription(level: number) {
  switch (level) {
    case 4:
      return "You have reached the monthly view milestone for monetization readiness.";

    case 3:
      return "Your content is gaining traction. Keep building toward the next milestone.";

    case 2:
      return "You are building your audience. Keep publishing consistently.";

    default:
      return "Start building your monthly audience through approved content.";
  }
}

export default function MonetizationProgressPage() {
  const { back } = useNavigation();

  const {
    progress,
    loading,
    refreshing,
    error,
    refresh,
  } = useMonetizationProgress();
  
  const {
    submitting,
    error: applicationError,
    message: applicationMessage,
    submitApplication,
  } = useApplyForMonetization();

  const engagementPercentage = useMemo(() => {
    if (!progress) {
      return 0;
    }

    return Math.min(
      100,
      progress.progress.engagement.required > 0
        ? (
            progress.progress.engagement.current /
            progress.progress.engagement.required
          ) * 100
        : 100
    );
  }, [progress]);

  return (
    <main className="min-h-screen bg-gray-200 px-4 py-6 text-gray-800 dark:bg-[#090909] dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">

        <header className="mb-6">
          <button
            type="button"
            onClick={back}
            className="mb-5 flex items-center gap-1.5 text-xs font-medium text-gray-600 transition hover:text-gray-900 dark:text-white/45 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-500 dark:text-indigo-300">
                Creator monetization
              </p>

              <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
                Your progress
              </h1>

              <p className="mt-2 max-w-xl text-xs leading-5 text-gray-600 dark:text-white/35">
                Track your monthly performance, creator
                level, and eligibility requirements.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void refresh()}
              disabled={loading || refreshing}
              aria-label="Refresh monetization progress"
              className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 text-xs font-medium transition hover:bg-gray-100 disabled:opacity-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:bg-white/[0.07]"
            >
              <RefreshCw
                className={[
                  "h-4 w-4",
                  refreshing ? "animate-spin" : "",
                ].join(" ")}
              />

              <span className="hidden sm:inline">
                Refresh
              </span>
            </button>
          </div>
        </header>

        {loading && !progress && (
          <div className="space-y-4">
            <div className="h-48 animate-pulse rounded-2xl bg-white/60 dark:bg-white/[0.04]" />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-44 animate-pulse rounded-2xl bg-white/60 dark:bg-white/[0.04]"
                />
              ))}
            </div>
          </div>
        )}

        {error && (
          <section className="mb-5 rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-4">
            <p className="text-sm font-semibold text-red-600 dark:text-red-300">
              Unable to load progress
            </p>

            <p className="mt-1 text-xs leading-5 text-gray-600 dark:text-white/45">
              {error}
            </p>

            <button
              type="button"
              onClick={() => void refresh()}
              className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-300"
            >
              Try again
            </button>
          </section>
        )}

        {progress && (
          <>
            {/* Current level */}
            <section className="relative overflow-hidden rounded-2xl border border-[#FFD84D]/15 bg-gradient-to-br from-[#FFD84D]/15 via-white to-indigo-500/[0.06] p-5 dark:from-[#FFD84D]/[0.12] dark:via-[#121212] dark:to-indigo-500/[0.08] sm:p-7">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-[#FFD84D]/30 bg-[#FFD84D]/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-yellow-700 dark:text-[#FFD84D]">
                      Level {progress.level.number}
                    </span>

                    <span className="text-[10px] text-gray-500 dark:text-white/35">
                      Monthly creator level
                    </span>
                  </div>

                  <h2 className="mt-4 text-2xl font-semibold sm:text-3xl">
                    {progress.level.name}
                  </h2>

                  <p className="mt-2 max-w-lg text-xs leading-5 text-gray-600 dark:text-white/40">
                    {getLevelDescription(
                      progress.level.number
                    )}
                  </p>

                  <p className="mt-4 text-[11px] text-gray-600 dark:text-white/35">
                    {progress.level.nextViewsTarget !== null
                      ? `${formatNumber(
                          Math.max(
                            0,
                            progress.level.nextViewsTarget -
                              progress.progress.views.current
                          )
                        )} more views to the next level`
                      : "You have reached the highest view milestone."}
                  </p>
                </div>

                <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center self-start rounded-2xl border border-[#FFD84D]/20 bg-[#FFD84D]/10 sm:self-center">
                  <TrendingUp className="h-6 w-6 text-yellow-600 dark:text-[#FFD84D]" />

                  <span className="mt-1 text-2xl font-bold">
                    {progress.level.number}/4
                  </span>

                  <span className="text-[9px] text-gray-500 dark:text-white/35">
                    Level
                  </span>
                </div>
              </div>
            </section>

            {/* Reputation and monetization application */}
            <section className="mt-4 rounded-2xl border border-indigo-500/20 bg-white p-5 dark:bg-white/[0.025] sm:p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                  <ShieldCheck className="h-6 w-6" />
                </div>
            
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                    General reputation
                  </p>
            
                  <p className="mt-1 text-3xl font-bold">
                    {formatNumber(progress.reputation.current)} RP
                  </p>
            
                  <p className="mt-2 text-xs leading-5 text-gray-600 dark:text-white/40">
                    Your reputation contributes to monetization eligibility.
                    Challenge ratings and TRBC balances are calculated separately.
                  </p>
                </div>
              </div>
            
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-gray-100 p-4 dark:bg-white/[0.035]">
                  <p className="text-[10px] text-gray-500 dark:text-white/40">
                    Reputation required to apply
                  </p>
            
                  <p className="mt-2 text-lg font-semibold">
                    {formatNumber(progress.reputation.applicationRequired)} RP
                  </p>
            
                  <p className="mt-1 text-[10px] text-gray-500 dark:text-white/35">
                    {progress.reputation.applicationMet
                      ? "Reputation requirement met"
                      : `${formatNumber(
                          Math.max(
                            0,
                            progress.reputation.applicationRequired -
                              progress.reputation.current
                          )
                        )} RP remaining`}
                  </p>
                </div>
            
                <div className="rounded-xl bg-gray-100 p-4 dark:bg-white/[0.035]">
                  <p className="text-[10px] text-gray-500 dark:text-white/40">
                    Reputation required for activation
                  </p>
            
                  <p className="mt-2 text-lg font-semibold">
                    {formatNumber(progress.reputation.activationRequired)} RP
                  </p>
            
                  <p className="mt-1 text-[10px] text-gray-500 dark:text-white/35">
                    {progress.reputation.activationMet
                      ? "Reputation requirement met"
                      : `${formatNumber(
                          Math.max(
                            0,
                            progress.reputation.activationRequired -
                              progress.reputation.current
                          )
                        )} RP remaining`}
                  </p>
                </div>
              </div>
            
              {progress.status === "pending_review" ? (
                <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-4">
                  <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                    Application under review
                  </p>
            
                  <p className="mt-1 text-xs leading-5 text-gray-600 dark:text-white/45">
                    Your application has been submitted. Wait for an authorized
                    reviewer to make a decision.
                  </p>
                </div>
              ) : progress.status === "approved" ? (
                <div className="mt-5 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.06] p-4">
                  <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                    Application approved
                  </p>
            
                  <p className="mt-1 text-xs leading-5 text-gray-600 dark:text-white/45">
                    Your application has been approved. Monetization will begin
                    only after activation requirements are satisfied and the
                    backend activates your account.
                  </p>
                </div>
              ) : progress.status === "active" ? (
                <div className="mt-5 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4">
                  <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                    Monetization active
                  </p>
            
                  <p className="mt-1 text-xs text-gray-600 dark:text-white/45">
                    Your account is currently monetized.
                  </p>
                </div>
              ) : progress.status === "suspended" ? (
                <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/[0.06] p-4">
                  <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                    Monetization suspended
                  </p>
            
                  <p className="mt-1 text-xs text-gray-600 dark:text-white/45">
                    Resolve the suspension before applying again.
                  </p>
                </div>
              ) : (
                <div className="mt-5">
                  <button
                    type="button"
                    disabled={!progress.canApply || submitting}
                    onClick={async () => {
                      const success = await submitApplication();
            
                      if (success) {
                        await refresh();
                      }
                    }}
                    className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {submitting
                      ? "Submitting application..."
                      : "Apply for Monetization"}
                  </button>
            
                  <p className="mt-2 text-center text-[10px] leading-5 text-gray-500 dark:text-white/35">
                    You must meet the reputation, account, content, verification,
                    and engagement requirements before applying.
                  </p>
                </div>
              )}
            
              {applicationMessage && (
                <p className="mt-3 text-xs text-emerald-600 dark:text-emerald-400">
                  {applicationMessage}
                </p>
              )}
            
              {applicationError && (
                <p className="mt-3 text-xs text-red-600 dark:text-red-400">
                  {applicationError}
                </p>
              )}
            </section>

            {/* Monetization status */}
            <section className="mt-4 rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/[0.06] dark:bg-white/[0.025]">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                  <Wallet className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold">
                      {getStatusLabel(progress.status)}
                    </h2>

                    <span
                      className={[
                        "rounded-full px-2.5 py-1 text-[9px] font-semibold",
                        progress.status === "active"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : progress.status === "suspended"
                            ? "bg-red-500/10 text-red-600 dark:text-red-300"
                            : progress.isEligible
                              ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300"
                              : "bg-gray-200 text-gray-600 dark:bg-white/[0.06] dark:text-white/45",
                      ].join(" ")}
                    >
                      {progress.status.replace("_", " ")}
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-5 text-gray-600 dark:text-white/40">
                    {getStatusDescription(
                      progress.status,
                      progress.isEligible
                    )}
                  </p>
                </div>
              </div>
            </section>

            {/* Monthly period */}
            <section className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-gray-300 bg-white p-4 dark:border-white/[0.06] dark:bg-white/[0.025]">
                <div className="flex items-center gap-2 text-gray-500 dark:text-white/35">
                  <CalendarDays className="h-4 w-4" />

                  <span className="text-[10px] font-semibold uppercase tracking-wider">
                    Current period
                  </span>
                </div>

                <p className="mt-3 text-sm font-semibold">
                  {formatDate(progress.period.startsAt)}
                  {" — "}
                  {formatDate(progress.period.endsAt)}
                </p>

                <p className="mt-1 text-[10px] text-gray-500 dark:text-white/30">
                  Calendar-month progress
                </p>
              </div>

              <div className="rounded-2xl border border-gray-300 bg-white p-4 dark:border-white/[0.06] dark:bg-white/[0.025]">
                <div className="flex items-center gap-2 text-gray-500 dark:text-white/35">
                  <Clock3 className="h-4 w-4" />

                  <span className="text-[10px] font-semibold uppercase tracking-wider">
                    Time remaining
                  </span>
                </div>

                <p className="mt-3 text-sm font-semibold">
                  {progress.period.daysRemaining}{" "}
                  {progress.period.daysRemaining === 1
                    ? "day"
                    : "days"}
                </p>

                <p className="mt-1 text-[10px] text-gray-500 dark:text-white/30">
                  Monthly counters restart next month.
                </p>
              </div>
            </section>

            {/* Performance metrics */}
            <div className="mb-3 mt-7">
              <h2 className="text-base font-semibold">
                Monthly performance
              </h2>

              <p className="mt-1 text-[11px] text-gray-500 dark:text-white/35">
                Progress towards your creator requirements.
              </p>
            </div>

            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <MetricCard
                icon={<Eye className="h-5 w-5" />}
                title="Monthly views"
                description="Views recorded during the current calendar month."
                current={progress.progress.views.current}
                required={progress.progress.views.required}
                percentage={progress.progress.views.percentage ?? 0}
              />

              <MetricCard
                icon={<FileText className="h-5 w-5" />}
                title="Published posts"
                description="Approved posts published this month."
                current={progress.progress.posts.current}
                required={progress.progress.posts.required}
                percentage={progress.progress.posts.percentage ?? 0}
              />

              <MetricCard
                icon={<Users className="h-5 w-5" />}
                title="Engagements"
                description="Likes, comments, and approved shares."
                current={progress.progress.engagement.current}
                required={progress.progress.engagement.required}
                percentage={engagementPercentage}
              />
            </section>

            {/* Engagement details */}
            <section className="mt-4 rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/[0.06] dark:bg-white/[0.025]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold">
                    Engagement breakdown
                  </h2>

                  <p className="mt-1 text-[11px] text-gray-500 dark:text-white/35">
                    Interaction activity on your content.
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-lg font-semibold">
                    {progress.progress.engagement.rate.toFixed(2)}%
                  </p>

                  <p className="text-[9px] text-gray-500 dark:text-white/35">
                    Engagement rate
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  {
                    label: "Likes",
                    value: progress.progress.engagement.likes,
                  },
                  {
                    label: "Comments",
                    value: progress.progress.engagement.comments,
                  },
                  {
                    label: "Shares",
                    value: progress.progress.engagement.shares,
                  },
                  {
                    label: "Engagement views",
                    value: progress.progress.engagement.views,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl bg-gray-100 p-3 dark:bg-white/[0.03]"
                  >
                    <p className="text-[10px] text-gray-500 dark:text-white/35">
                      {item.label}
                    </p>

                    <p className="mt-2 text-base font-semibold">
                      {formatNumber(item.value)}
                    </p>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-[10px] leading-5 text-gray-500 dark:text-white/30">
                Required engagement rate:{" "}
                {progress.progress.engagement.requiredRate.toFixed(2)}%
              </p>
            </section>

            {/* Eligibility checklist */}
            <div className="mb-3 mt-7 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-indigo-500 dark:text-indigo-300" />

              <h2 className="text-base font-semibold">
                Eligibility requirements
              </h2>
            </div>

            <CriteriaList
              criteria={progress.criteria}
            />

            {/* Account age */}
            <section className="mt-4 rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/[0.06] dark:bg-white/[0.025]">
              <h2 className="text-sm font-semibold">
                Account age
              </h2>

              <p className="mt-2 text-xs text-gray-600 dark:text-white/40">
                Your account must be at least{" "}
                {progress.requirements.minimumAccountAgeDays} days old.
                This requirement does not reset each month.
              </p>

              <div className="mt-4">
                <ProgressBar
                  current={
                    progress.eligibilityProgress.accountAge.current
                  }
                  required={
                    progress.eligibilityProgress.accountAge.required
                  }
                  percentage={
                    Math.min(
                      100,
                      progress.eligibilityProgress.accountAge.required > 0
                        ? (
                            progress.eligibilityProgress.accountAge.current /
                            progress.eligibilityProgress.accountAge.required
                          ) * 100
                        : 100
                    )
                  }
                />
              </div>
            </section>

            {/* Information */}
            <section className="mt-4 rounded-2xl border border-[#FFD84D]/10 bg-[#FFD84D]/[0.04] p-5">
              <h2 className="text-sm font-semibold">
                How monthly progress works
              </h2>

              <p className="mt-2 text-xs leading-5 text-gray-600 dark:text-white/40">
                Your monthly views, approved posts, and engagement
                are calculated for the current calendar month.
                The monthly period changes automatically on the
                first day of the next month. Account age does not
                reset, and active monetization is not automatically
                removed just because monthly performance decreases.
              </p>
            </section>
          </>
        )}

        <div className="h-8" />
      </div>
    </main>
  );
}