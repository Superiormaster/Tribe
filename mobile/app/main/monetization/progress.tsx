import React, { useMemo } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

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
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import { useApplyForMonetization } from "@/hooks/monetization/useApplyForMonetization";

import { useMonetizationProgress } from "@/hooks/monetization/useMonetizationProgress";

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
  const safePercentage = Math.min(
    100,
    Math.max(0, percentage)
  );

  return (
    <View>
      <View className="mb-2 flex-row items-center justify-between gap-3">
        <Text className="text-xs text-gray-500 dark:text-white/40">
          {formatNumber(current)} of {formatNumber(required)}
        </Text>

        <Text className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">
          {percentage.toFixed(1)}%
        </Text>
      </View>

      <View
        className="h-2 overflow-hidden rounded-full bg-gray-300 dark:bg-white/[0.07]"
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 0,
          max: 100,
          now: safePercentage,
        }}
      >
        <View
          className="h-full rounded-full bg-indigo-500"
          style={{
            width: `${safePercentage}%`,
          }}
        />
      </View>
    </View>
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
    <View className="rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/[0.06] dark:bg-white/[0.025]">
      <View className="flex-row items-start gap-3">
        <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10">
          {icon}
        </View>

        <View className="min-w-0 flex-1">
          <Text className="text-sm font-semibold text-gray-900 dark:text-white">
            {title}
          </Text>

          <Text className="mt-1 text-[11px] leading-5 text-gray-500 dark:text-white/35">
            {description}
          </Text>
        </View>
      </View>

      <Text className="mt-5 text-2xl font-semibold text-gray-900 dark:text-white">
        {formatNumber(current)}
      </Text>

      <Text className="mb-4 mt-1 text-[10px] text-gray-500 dark:text-white/30">
        Target: {formatNumber(required)}
      </Text>

      <ProgressBar
        current={current}
        required={required}
        percentage={percentage}
      />
    </View>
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
    <View className="rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/[0.06] dark:bg-white/[0.025]">
      <View className="mb-4">
        <Text className="text-sm font-semibold text-gray-900 dark:text-white">
          Eligibility checklist
        </Text>

        <Text className="mt-1 text-[11px] leading-5 text-gray-500 dark:text-white/35">
          These checks determine whether your account meets
          the current monetization requirements.
        </Text>
      </View>

      <View className="gap-3">
        {Object.entries(criteria).map(([key, met]) => (
          <View
            key={key}
            className="flex-row items-center justify-between gap-3 rounded-xl bg-gray-100 px-3 py-3 dark:bg-white/[0.025]"
          >
            <Text className="flex-1 text-xs text-gray-800 dark:text-white">
              {getCriteriaLabel(key)}
            </Text>

            <View className="flex-row shrink-0 items-center gap-1.5">
              {met ? (
                <CheckCircle2
                  size={16}
                  color="#34D399"
                />
              ) : (
                <XCircle
                  size={16}
                  color="#9CA3AF"
                />
              )}

              <Text
                className={`text-[10px] font-semibold ${
                  met
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-gray-500 dark:text-white/35"
                }`}
              >
                {met ? "Met" : "Not met"}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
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

export default function MonetizationProgressScreen() {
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
    <View className="flex-1 bg-gray-200 dark:bg-[#090909]">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: 32,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View className="mb-6">
          <Pressable
            onPress={back}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            className="mb-5 flex-row items-center gap-1.5 self-start"
          >
            <ArrowLeft
              size={16}
              color="#9CA3AF"
            />

            <Text className="text-xs font-medium text-gray-600 dark:text-white/45">
              Back
            </Text>
          </Pressable>

          <View className="flex-row items-start justify-between gap-4">
            <View className="flex-1">
              <Text className="text-[10px] font-semibold uppercase tracking-[2px] text-indigo-500 dark:text-indigo-300">
                Creator monetization
              </Text>

              <Text className="mt-1 text-2xl font-semibold text-gray-900 dark:text-white">
                Your progress
              </Text>

              <Text className="mt-2 text-xs leading-5 text-gray-600 dark:text-white/35">
                Track your monthly performance, creator
                level, and eligibility requirements.
              </Text>
            </View>

            <Pressable
              onPress={() => void refresh()}
              disabled={loading || refreshing}
              accessibilityRole="button"
              accessibilityLabel="Refresh monetization progress"
              className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-300 bg-white active:bg-gray-100 disabled:opacity-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:active:bg-white/[0.07]"
            >
              {refreshing ? (
                <ActivityIndicator
                  size="small"
                  color="#6366F1"
                />
              ) : (
                <RefreshCw
                  size={16}
                  color="#9CA3AF"
                />
              )}
            </Pressable>
          </View>
        </View>

        {/* Initial loading */}
        {loading && !progress && (
          <View className="gap-4">
            <View className="h-48 rounded-2xl bg-white/60 dark:bg-white/[0.04]" />

            <View className="gap-4">
              {[1, 2, 3].map((item) => (
                <View
                  key={item}
                  className="h-44 rounded-2xl bg-white/60 dark:bg-white/[0.04]"
                />
              ))}
            </View>

            <View className="flex-row items-center justify-center gap-2 py-3">
              <ActivityIndicator color="#6366F1" />

              <Text className="text-xs text-gray-500 dark:text-white/40">
                Loading monetization progress...
              </Text>
            </View>
          </View>
        )}

        {/* Loading error */}
        {error && (
          <View className="mb-5 rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-4">
            <Text className="text-sm font-semibold text-red-600 dark:text-red-300">
              Unable to load progress
            </Text>

            <Text className="mt-1 text-xs leading-5 text-gray-600 dark:text-white/45">
              {error}
            </Text>

            <Pressable
              onPress={() => void refresh()}
              accessibilityRole="button"
              className="mt-3 self-start rounded-lg bg-red-500/10 px-3 py-2"
            >
              <Text className="text-xs font-semibold text-red-600 dark:text-red-300">
                Try again
              </Text>
            </Pressable>
          </View>
        )}

        {progress && (
          <>
            {/* Current level */}
            <View className="overflow-hidden rounded-2xl border border-[#FFD84D]/15 bg-white p-5 dark:bg-[#121212] sm:p-7">
              <View className="flex-col justify-between gap-6">
                <View>
                  <View className="flex-row flex-wrap items-center gap-2">
                    <View className="rounded-full border border-[#FFD84D]/30 bg-[#FFD84D]/15 px-3 py-1">
                      <Text className="text-[10px] font-semibold uppercase tracking-wider text-yellow-700 dark:text-[#FFD84D]">
                        Level {progress.level.number}
                      </Text>
                    </View>

                    <Text className="text-[10px] text-gray-500 dark:text-white/35">
                      Monthly creator level
                    </Text>
                  </View>

                  <Text className="mt-4 text-2xl font-semibold text-gray-900 dark:text-white">
                    {progress.level.name}
                  </Text>

                  <Text className="mt-2 text-xs leading-5 text-gray-600 dark:text-white/40">
                    {getLevelDescription(
                      progress.level.number
                    )}
                  </Text>

                  <Text className="mt-4 text-[11px] text-gray-600 dark:text-white/35">
                    {progress.level.nextViewsTarget !== null
                      ? `${formatNumber(
                          Math.max(
                            0,
                            progress.level.nextViewsTarget -
                              progress.progress.views.current
                          )
                        )} more views to the next level`
                      : "You have reached the highest view milestone."}
                  </Text>
                </View>

                <View className="h-24 w-24 flex-col items-center justify-center self-start rounded-2xl border border-[#FFD84D]/20 bg-[#FFD84D]/10">
                  <TrendingUp
                    size={24}
                    color="#D4A900"
                  />

                  <Text className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                    {progress.level.number}/4
                  </Text>

                  <Text className="text-[9px] text-gray-500 dark:text-white/35">
                    Level
                  </Text>
                </View>
              </View>
            </View>

            {/* Reputation and application */}
            <View className="mt-4 rounded-2xl border border-indigo-500/20 bg-white p-5 dark:bg-white/[0.025]">
              <View className="flex-row items-start gap-4">
                <View className="h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10">
                  <ShieldCheck
                    size={24}
                    color="#818CF8"
                  />
                </View>

                <View className="min-w-0 flex-1">
                  <Text className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                    General reputation
                  </Text>

                  <Text className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
                    {formatNumber(progress.reputation.current)} RP
                  </Text>

                  <Text className="mt-2 text-xs leading-5 text-gray-600 dark:text-white/40">
                    Your reputation contributes to monetization eligibility.
                    Challenge ratings and TRBC balances are calculated separately.
                  </Text>
                </View>
              </View>

              <View className="mt-5 gap-3">
                <View className="rounded-xl bg-gray-100 p-4 dark:bg-white/[0.035]">
                  <Text className="text-[10px] text-gray-500 dark:text-white/40">
                    Reputation required to apply
                  </Text>

                  <Text className="mt-2 text-lg font-semibold text-gray-900 dark:text-white">
                    {formatNumber(
                      progress.reputation.applicationRequired
                    )} RP
                  </Text>

                  <Text className="mt-1 text-[10px] text-gray-500 dark:text-white/35">
                    {progress.reputation.applicationMet
                      ? "Reputation requirement met"
                      : `${formatNumber(
                          Math.max(
                            0,
                            progress.reputation.applicationRequired -
                              progress.reputation.current
                          )
                        )} RP remaining`}
                  </Text>
                </View>

                <View className="rounded-xl bg-gray-100 p-4 dark:bg-white/[0.035]">
                  <Text className="text-[10px] text-gray-500 dark:text-white/40">
                    Reputation required for activation
                  </Text>

                  <Text className="mt-2 text-lg font-semibold text-gray-900 dark:text-white">
                    {formatNumber(
                      progress.reputation.activationRequired
                    )} RP
                  </Text>

                  <Text className="mt-1 text-[10px] text-gray-500 dark:text-white/35">
                    {progress.reputation.activationMet
                      ? "Reputation requirement met"
                      : `${formatNumber(
                          Math.max(
                            0,
                            progress.reputation.activationRequired -
                              progress.reputation.current
                          )
                        )} RP remaining`}
                  </Text>
                </View>
              </View>

              {/* Application status */}
              {progress.status === "pending_review" ? (
                <View className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-4">
                  <Text className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                    Application under review
                  </Text>

                  <Text className="mt-1 text-xs leading-5 text-gray-600 dark:text-white/45">
                    Your application has been submitted. Wait for an authorized
                    reviewer to make a decision.
                  </Text>
                </View>
              ) : progress.status === "approved" ? (
                <View className="mt-5 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.06] p-4">
                  <Text className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                    Application approved
                  </Text>

                  <Text className="mt-1 text-xs leading-5 text-gray-600 dark:text-white/45">
                    Your application has been approved. Monetization will begin
                    only after activation requirements are satisfied and the
                    backend activates your account.
                  </Text>
                </View>
              ) : progress.status === "active" ? (
                <View className="mt-5 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4">
                  <Text className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                    Monetization active
                  </Text>

                  <Text className="mt-1 text-xs text-gray-600 dark:text-white/45">
                    Your account is currently monetized.
                  </Text>
                </View>
              ) : progress.status === "suspended" ? (
                <View className="mt-5 rounded-xl border border-red-500/20 bg-red-500/[0.06] p-4">
                  <Text className="text-sm font-semibold text-red-700 dark:text-red-300">
                    Monetization suspended
                  </Text>

                  <Text className="mt-1 text-xs text-gray-600 dark:text-white/45">
                    Resolve the suspension before applying again.
                  </Text>
                </View>
              ) : (
                <View className="mt-5">
                  <Pressable
                    disabled={!progress.canApply || submitting}
                    onPress={async () => {
                      const success = await submitApplication();

                      if (success) {
                        await refresh();
                      }
                    }}
                    accessibilityRole="button"
                    className="w-full flex-row items-center justify-center rounded-xl bg-indigo-600 px-4 py-4 active:bg-indigo-500 disabled:opacity-40"
                  >
                    {submitting && (
                      <ActivityIndicator
                        size="small"
                        color="#FFFFFF"
                        style={{ marginRight: 8 }}
                      />
                    )}

                    <Text className="text-sm font-semibold text-white">
                      {submitting
                        ? "Submitting application..."
                        : "Apply for Monetization"}
                    </Text>
                  </Pressable>

                  <Text className="mt-2 text-center text-[10px] leading-5 text-gray-500 dark:text-white/35">
                    You must meet the reputation, account, content, verification,
                    and engagement requirements before applying.
                  </Text>
                </View>
              )}

              {applicationMessage && (
                <Text className="mt-3 text-xs text-emerald-600 dark:text-emerald-400">
                  {applicationMessage}
                </Text>
              )}

              {applicationError && (
                <Text className="mt-3 text-xs text-red-600 dark:text-red-400">
                  {applicationError}
                </Text>
              )}
            </View>

            {/* Monetization status */}
            <View className="mt-4 rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/[0.06] dark:bg-white/[0.025]">
              <View className="flex-row items-start gap-3">
                <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10">
                  <Wallet
                    size={20}
                    color="#818CF8"
                  />
                </View>

                <View className="min-w-0 flex-1">
                  <View className="flex-row flex-wrap items-center gap-2">
                    <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                      {getStatusLabel(progress.status)}
                    </Text>

                    <View
                      className={`rounded-full px-2.5 py-1 ${
                        progress.status === "active"
                          ? "bg-emerald-500/10"
                          : progress.status === "suspended"
                            ? "bg-red-500/10"
                            : progress.isEligible
                              ? "bg-indigo-500/10"
                              : "bg-gray-200 dark:bg-white/[0.06]"
                      }`}
                    >
                      <Text
                        className={`text-[9px] font-semibold ${
                          progress.status === "active"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : progress.status === "suspended"
                              ? "text-red-600 dark:text-red-300"
                              : progress.isEligible
                                ? "text-indigo-600 dark:text-indigo-300"
                                : "text-gray-600 dark:text-white/45"
                        }`}
                      >
                        {progress.status.replace("_", " ")}
                      </Text>
                    </View>
                  </View>

                  <Text className="mt-2 text-xs leading-5 text-gray-600 dark:text-white/40">
                    {getStatusDescription(
                      progress.status,
                      progress.isEligible
                    )}
                  </Text>
                </View>
              </View>
            </View>

            {/* Monthly period */}
            <View className="mt-4 gap-3">
              <View className="rounded-2xl border border-gray-300 bg-white p-4 dark:border-white/[0.06] dark:bg-white/[0.025]">
                <View className="flex-row items-center gap-2">
                  <CalendarDays
                    size={16}
                    color="#9CA3AF"
                  />

                  <Text className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-white/35">
                    Current period
                  </Text>
                </View>

                <Text className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">
                  {formatDate(progress.period.startsAt)}
                  {" — "}
                  {formatDate(progress.period.endsAt)}
                </Text>

                <Text className="mt-1 text-[10px] text-gray-500 dark:text-white/30">
                  Calendar-month progress
                </Text>
              </View>

              <View className="rounded-2xl border border-gray-300 bg-white p-4 dark:border-white/[0.06] dark:bg-white/[0.025]">
                <View className="flex-row items-center gap-2">
                  <Clock3
                    size={16}
                    color="#9CA3AF"
                  />

                  <Text className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-white/35">
                    Time remaining
                  </Text>
                </View>

                <Text className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">
                  {progress.period.daysRemaining}{" "}
                  {progress.period.daysRemaining === 1
                    ? "day"
                    : "days"}
                </Text>

                <Text className="mt-1 text-[10px] text-gray-500 dark:text-white/30">
                  Monthly counters restart next month.
                </Text>
              </View>
            </View>

            {/* Performance metrics */}
            <View className="mb-3 mt-7">
              <Text className="text-base font-semibold text-gray-900 dark:text-white">
                Monthly performance
              </Text>

              <Text className="mt-1 text-[11px] text-gray-500 dark:text-white/35">
                Progress towards your creator requirements.
              </Text>
            </View>

            <View className="gap-3">
              <MetricCard
                icon={
                  <Eye
                    size={20}
                    color="#818CF8"
                  />
                }
                title="Monthly views"
                description="Views recorded during the current calendar month."
                current={progress.progress.views.current}
                required={progress.progress.views.required}
                percentage={
                  progress.progress.views.percentage ?? 0
                }
              />

              <MetricCard
                icon={
                  <FileText
                    size={20}
                    color="#818CF8"
                  />
                }
                title="Published posts"
                description="Approved posts published this month."
                current={progress.progress.posts.current}
                required={progress.progress.posts.required}
                percentage={
                  progress.progress.posts.percentage ?? 0
                }
              />

              <MetricCard
                icon={
                  <Users
                    size={20}
                    color="#818CF8"
                  />
                }
                title="Engagements"
                description="Likes, comments, and approved shares."
                current={progress.progress.engagement.current}
                required={progress.progress.engagement.required}
                percentage={engagementPercentage}
              />
            </View>

            {/* Engagement details */}
            <View className="mt-4 rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/[0.06] dark:bg-white/[0.025]">
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                    Engagement breakdown
                  </Text>

                  <Text className="mt-1 text-[11px] text-gray-500 dark:text-white/35">
                    Interaction activity on your content.
                  </Text>
                </View>

                <View className="items-end">
                  <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                    {progress.progress.engagement.rate.toFixed(2)}%
                  </Text>

                  <Text className="text-[9px] text-gray-500 dark:text-white/35">
                    Engagement rate
                  </Text>
                </View>
              </View>

              <View className="mt-5 flex-row flex-wrap gap-3">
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
                  <View
                    key={item.label}
                    className="min-w-[45%] flex-1 rounded-xl bg-gray-100 p-3 dark:bg-white/[0.03]"
                  >
                    <Text className="text-[10px] text-gray-500 dark:text-white/35">
                      {item.label}
                    </Text>

                    <Text className="mt-2 text-base font-semibold text-gray-900 dark:text-white">
                      {formatNumber(item.value)}
                    </Text>
                  </View>
                ))}
              </View>

              <Text className="mt-4 text-[10px] leading-5 text-gray-500 dark:text-white/30">
                Required engagement rate:{" "}
                {progress.progress.engagement.requiredRate.toFixed(2)}%
              </Text>
            </View>

            {/* Eligibility checklist */}
            <View className="mb-3 mt-7 flex-row items-center gap-2">
              <ShieldCheck
                size={20}
                color="#818CF8"
              />

              <Text className="text-base font-semibold text-gray-900 dark:text-white">
                Eligibility requirements
              </Text>
            </View>

            <CriteriaList criteria={progress.criteria} />

            {/* Account age */}
            <View className="mt-4 rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/[0.06] dark:bg-white/[0.025]">
              <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                Account age
              </Text>

              <Text className="mt-2 text-xs text-gray-600 dark:text-white/40">
                Your account must be at least{" "}
                {progress.requirements.minimumAccountAgeDays} days old.
                This requirement does not reset each month.
              </Text>

              <View className="mt-4">
                <ProgressBar
                  current={
                    progress.eligibilityProgress.accountAge.current
                  }
                  required={
                    progress.eligibilityProgress.accountAge.required
                  }
                  percentage={Math.min(
                    100,
                    progress.eligibilityProgress.accountAge.required > 0
                      ? (
                          progress.eligibilityProgress.accountAge.current /
                          progress.eligibilityProgress.accountAge.required
                        ) * 100
                      : 100
                  )}
                />
              </View>
            </View>

            {/* Information */}
            <View className="mt-4 rounded-2xl border border-[#FFD84D]/10 bg-[#FFD84D]/[0.04] p-5">
              <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                How monthly progress works
              </Text>

              <Text className="mt-2 text-xs leading-5 text-gray-600 dark:text-white/40">
                Your monthly views, approved posts, and engagement
                are calculated for the current calendar month.
                The monthly period changes automatically on the
                first day of the next month. Account age does not
                reset, and active monetization is not automatically
                removed just because monthly performance decreases.
              </Text>
            </View>
          </>
        )}

        <View className="h-8" />
      </ScrollView>
    </View>
  );
}