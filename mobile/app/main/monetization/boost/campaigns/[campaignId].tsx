import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useColorScheme } from "nativewind";

import {
  Activity,
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  MousePointerClick,
  RefreshCw,
  Target,
  TrendingUp,
  Users,
  Video,
  Wallet,
} from "lucide-react-native";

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

type IconComponent = React.ComponentType<{
  size?: number;
  color?: string;
}>;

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

function statusColor(status: string) {
  switch (status) {
    case "active":
      return {
        background: "bg-emerald-500/10",
        text: "text-emerald-400",
      };

    case "scheduled":
      return {
        background: "bg-blue-500/10",
        text: "text-blue-400",
      };

    case "completed":
      return {
        background: "bg-gray-500/10",
        text: "text-gray-300",
      };

    case "paused":
      return {
        background: "bg-orange-500/10",
        text: "text-orange-400",
      };

    case "rejected":
    case "cancelled":
    case "failed":
      return {
        background: "bg-red-500/10",
        text: "text-red-400",
      };

    default:
      return {
        background: "bg-amber-500/10",
        text: "text-amber-400",
      };
  }
}

function SectionTitle({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <View className="mb-3">
      <Text className="text-sm font-semibold text-gray-900 dark:text-white">
        {title}
      </Text>

      <Text className="mt-1 text-xs text-gray-500 dark:text-white/40">
        {description}
      </Text>
    </View>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  description,
}: {
  label: string;
  value: string;
  icon: IconComponent;
  description: string;
}) {
  return (
    <View className="min-w-0 flex-1 rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#111111]">
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-500/10">
        <Icon size={18} color="#818CF8" />
      </View>

      <Text
        className="mt-4 text-xl font-bold text-gray-900 dark:text-white"
        numberOfLines={2}
      >
        {value}
      </Text>

      <Text className="mt-1 text-xs font-semibold text-gray-700 dark:text-white/70">
        {label}
      </Text>

      <Text className="mt-1 text-[10px] leading-4 text-gray-500 dark:text-white/35">
        {description}
      </Text>
    </View>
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
    <View className="min-w-0 flex-1">
      <Text className="text-[9px] text-gray-500 dark:text-white/35">
        {label}
      </Text>

      <Text className="mt-1 text-[11px] font-semibold text-gray-800 dark:text-white/70">
        {formatNumber(value)}
      </Text>
    </View>
  );
}

function AuditRow({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: number;
  description: string;
  icon: IconComponent;
}) {
  return (
    <View className="flex-1 rounded-xl border border-gray-200 p-4 dark:border-white/[0.06]">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="flex-1 text-xs font-medium text-gray-600 dark:text-white/50">
          {label}
        </Text>

        <Icon size={16} color="#818CF8" />
      </View>

      <Text className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
        {formatNumber(value)}
      </Text>

      <Text className="mt-1 text-[10px] leading-4 text-gray-500 dark:text-white/35">
        {description}
      </Text>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="flex-1 bg-gray-50 px-4 py-6 dark:bg-[#090909]">
      <View className="h-8 w-56 rounded-lg bg-gray-200 dark:bg-white/[0.06]" />

      <View className="mt-5 flex-row flex-wrap gap-3">
        {Array.from({ length: 8 }).map((_, index) => (
          <View
            key={index}
            className="h-28 w-[48%] rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]"
          />
        ))}
      </View>

      <View className="mt-5 h-64 rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]" />

      <View className="mt-6 items-center">
        <ActivityIndicator size="small" color="#6366F1" />

        <Text className="mt-3 text-xs text-gray-500 dark:text-white/40">
          Loading campaign analytics...
        </Text>
      </View>
    </View>
  );
}

function ErrorState({
  error,
  onRetry,
  onBack,
}: {
  error: string;
  onRetry: () => void;
  onBack: () => void;
}) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-[#090909]"
      contentContainerStyle={{
        padding: 20,
        flexGrow: 1,
      }}
    >
      <Pressable
        onPress={onBack}
        className="mb-6 flex-row items-center gap-2"
      >
        <ArrowLeft
          size={16}
          color={isDark ? "#FFFFFF99" : "#6B7280"}
        />
      
        <Text className="text-sm text-gray-600 dark:text-white/60">
          Back to campaigns
        </Text>
      </Pressable>

      <View className="rounded-2xl border border-red-200 bg-white p-6 dark:border-red-900/40 dark:bg-[#111111]">
        <AlertCircle size={28} color="#EF4444" />

        <Text className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">
          Unable to load analytics
        </Text>
        
        <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-white/50">
          {error || "Campaign analytics are unavailable."}
        </Text>

        <Pressable
          onPress={onRetry}
          className="mt-5 items-center rounded-xl bg-indigo-600 px-4 py-3"
        >
          <Text className="text-sm font-semibold text-white">
            Try again
          </Text>
        </Pressable>

        <Pressable
          onPress={onBack}
          className="mt-3 items-center rounded-xl border border-white/10 px-4 py-3"
        >
          <Text className="text-sm font-semibold text-white/70">
            Back to campaigns
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

export default function BoostCampaignAnalyticsPage() {
  const { push } = useNavigation();

  const { campaignId: routeCampaignId } = useLocalSearchParams<{
    campaignId: string | string[];
  }>();

  const routeId = Array.isArray(routeCampaignId) ? routeCampaignId[0] : routeCampaignId;

  const numericCampaignId = Number(routeId);

  const validCampaignId =
    typeof routeId === "string" &&
    /^\d+$/.test(routeId) &&
    Number.isSafeInteger(numericCampaignId) &&
    numericCampaignId > 0;

  const campaignId = validCampaignId
    ? numericCampaignId
    : null;

  const { colorScheme } = useColorScheme();

  const isDark = colorScheme === "dark";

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
      if (campaignId === null) {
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

  const analytics = useMemo(() => {
    if (!data) return null;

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

    return {
      campaign,
      summary,
      daily,
      tracking,
      reservations,
      budget,
      spent,
      remainingBudget,
      spentPercentage,
      maxDailyImpressions,
    };
  }, [data]);

  if (loading) {
    return <LoadingState />;
  }

  if (error || !analytics) {
    return (
      <ErrorState
        error={error || "Campaign analytics are unavailable."}
        onRetry={() => void loadAnalytics()}
        onBack={() => push(campaignsUrl)}
      />
    );
  }

  const {
    campaign,
    summary,
    daily,
    tracking,
    reservations,
    budget,
    spent,
    remainingBudget,
    spentPercentage,
    maxDailyImpressions,
  } = analytics;

  const status = statusColor(campaign.status);

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-[#090909]"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 100,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Navigation */}
      <View className="flex-row items-center justify-between gap-3">
        <Pressable
          onPress={() => push(campaignsUrl)}
          className="flex-row items-center gap-2 rounded-xl border border-gray-200 dark:border-white/[0.08] bg-white dark:bg-[#111111] px-3 py-3"
        >
          <ArrowLeft size={15} color={isDark ? "#FFFFFFB3" : "#9CA3AF"} />

          <Text className="text-xs font-semibold text-gray-700 dark:text-white/70">
            My campaigns
          </Text>
        </Pressable>

        <Pressable
          onPress={() => void loadAnalytics(true)}
          disabled={refreshing}
          accessibilityLabel="Refresh analytics"
          className="h-10 w-10 items-center justify-center rounded-xl border border-gray-200 dark:border-white/[0.08] bg-white dark:bg-[#111111]"
        >
          {refreshing ? (
            <ActivityIndicator
              size="small"
              color="#818CF8"
            />
          ) : (
            <RefreshCw size={16} color={isDark ? "#FFFFFF99" : "#9CA3AF"} />
          )}
        </Pressable>
      </View>

      {/* Campaign heading */}
      <View className="mt-6 rounded-2xl border border-gray-200 dark:border-white/[0.08] bg-white dark:bg-[#111111] p-5">
        <View className="flex-row flex-wrap items-start justify-between gap-4">
          <View className="flex-1 flex-row items-start gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10">
              <BarChart3 size={21} color="#818CF8" />
            </View>

            <View className="flex-1">
              <Text className="text-[10px] font-semibold uppercase tracking-widest text-indigo-400">
                Tribe Boost Analytics
              </Text>

              <Text className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                Campaign #{campaign.id}
              </Text>

              <Text className="mt-1 text-sm capitalize text-gray-500 dark:text-white/40">
                {campaign.objective.replaceAll("_", " ")} objective
              </Text>
            </View>
          </View>

          <View
            className={`rounded-full px-3 py-1.5 ${status.background}`}
          >
            <Text className={`text-xs font-semibold ${status.text}`}>
              {statusLabel(campaign.status)}
            </Text>
          </View>
        </View>

        <View className="mt-5 border-t border-gray-100 dark:border-white/[0.06] pt-4">
          <View>
            <Text className="text-xs text-gray-500 dark:text-white/40">
              Campaign period
            </Text>

            <View className="mt-2 flex-row items-center gap-2">
              <CalendarDays size={15} color="#818CF8" />

              <Text className="flex-1 text-sm font-medium text-gray-800 dark:text-white/80">
                {formatDate(campaign.start_date)} –{" "}
                {formatDate(campaign.end_date)}
              </Text>
            </View>
          </View>

          <View className="mt-4">
            <Text className="text-xs text-gray-500 dark:text-white/40">
              Created
            </Text>

            <Text className="mt-2 text-sm font-medium text-gray-800 dark:text-white/80">
              {formatDate(campaign.created_at)}
            </Text>
          </View>
        </View>
      </View>

      {/* Performance overview */}
      <View className="mt-6">
        <SectionTitle
          title="Performance overview"
          description="Delivery metrics recorded by Tribe."
        />

        <View className="flex-row flex-wrap gap-3">
          <View className="w-[48%]">
            <MetricCard
              label="Impressions"
              value={formatNumber(summary.impressions)}
              icon={Eye}
              description="Recorded ad deliveries"
            />
          </View>

          <View className="w-[48%]">
            <MetricCard
              label="Unique reach"
              value={formatNumber(summary.unique_reach)}
              icon={Users}
              description="Distinct reached users"
            />
          </View>

          <View className="w-[48%]">
            <MetricCard
              label="Qualified views"
              value={formatNumber(summary.qualified_views)}
              icon={Video}
              description="Qualified viewing events"
            />
          </View>

          <View className="w-[48%]">
            <MetricCard
              label="Engagements"
              value={formatNumber(summary.engagements)}
              icon={Activity}
              description="Recorded interactions"
            />
          </View>

          <View className="w-[48%]">
            <MetricCard
              label="Engagement rate"
              value={`${formatNumber(summary.engagement_rate)}%`}
              icon={TrendingUp}
              description="Engagements ÷ impressions"
            />
          </View>

          <View className="w-[48%]">
            <MetricCard
              label="Total budget"
              value={formatAmount(
                campaign.budget_trbc,
                campaign.currency,
              )}
              icon={Wallet}
              description="Allocated campaign budget"
            />
          </View>

          <View className="w-[48%]">
            <MetricCard
              label="Total spent"
              value={formatAmount(
                campaign.spent_trbc,
                campaign.currency,
              )}
              icon={Target}
              description="Authoritative campaign spend"
            />
          </View>

          <View className="w-[48%]">
            <MetricCard
              label="Budget remaining"
              value={formatAmount(
                remainingBudget,
                campaign.currency,
              )}
              icon={Wallet}
              description="Budget minus campaign spend"
            />
          </View>
        </View>
      </View>

      {/* Budget usage */}
      <View className="mt-6 rounded-2xl border border-gray-200 dark:border-white/[0.07] bg-white dark:bg-[#111111] p-5">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <Text className="text-sm font-semibold text-gray-900 dark:text-white">
              Budget usage
            </Text>

            <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
              How much of your allocated budget has been spent.
            </Text>
          </View>

          <Text className="text-sm font-bold text-indigo-400">
            {formatNumber(spentPercentage)}%
          </Text>
        </View>

        <View
          className="mt-4 h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-white/[0.07]"
          accessibilityRole="progressbar"
          accessibilityLabel="Budget spent"
          accessibilityValue={{
            min: 0,
            max: 100,
            now: Math.round(spentPercentage),
          }}
        >
          <View
            className="h-full rounded-full bg-indigo-600"
            style={{
              width: `${spentPercentage}%`,
            }}
          />
        </View>

        <View className="mt-3 flex-row flex-wrap justify-between gap-2">
          <Text className="text-xs text-gray-500 dark:text-white/40">
            Spent: {formatAmount(spent, campaign.currency)}
          </Text>

          <Text className="text-xs text-gray-500 dark:text-white/40">
            Remaining: {formatAmount(remainingBudget, campaign.currency)}
          </Text>

          <Text className="text-xs text-gray-500 dark:text-white/40">
            Budget: {formatAmount(budget, campaign.currency)}
          </Text>
        </View>
      </View>

      {/* Daily delivery */}
      <View className="mt-6 overflow-hidden rounded-2xl border border-gray-200 dark:border-white/[0.07] bg-white dark:bg-[#111111]">
        <View className="border-b border-gray-100 dark:border-white/[0.06] p-5">
          <Text className="text-sm font-semibold text-gray-900 dark:text-white">
            Daily delivery
          </Text>

          <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
            Recorded impressions, engagement, and spend by day.
          </Text>
        </View>

        {daily.length === 0 ? (
          <View className="items-center px-5 py-10">
            <BarChart3
              size={28}
              color={isDark ? "#FFFFFF33" : "#9CA3AF"}
            />
  
            <Text className="mt-3 text-sm font-medium text-gray-700 dark:text-white/70">
              No daily delivery data yet
            </Text>
  
            <Text className="mt-1 text-center text-xs leading-5 text-gray-500 dark:text-white/40">
              Statistics will appear when delivery records are created.
            </Text>
          </View>
        ) : (
          <>
            <View className="p-5">
              {daily.map((item) => {
                const impressions =
                  Number(item.impressions) || 0;

                const width = Math.max(
                  impressions > 0 ? 2 : 0,
                  (impressions / maxDailyImpressions) * 100,
                );

                return (
                  <View
                    key={item.delivery_date}
                    className="mb-6"
                  >
                    <View className="flex-row flex-wrap items-center justify-between gap-2">
                      <Text className="text-xs font-semibold text-gray-700 dark:text-white/70">
                        {formatDate(item.delivery_date)}
                      </Text>

                      <Text className="text-xs font-semibold text-gray-900 dark:text-white">
                        {formatNumber(impressions)} impressions
                      </Text>
                    </View>

                    <View className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-white/[0.06]">
                      <View
                        className="h-full rounded-full bg-indigo-500"
                        style={{
                          width: `${width}%`,
                        }}
                      />
                    </View>

                    <View className="mt-3 flex-row gap-2">
                      <MiniStat
                        label="Qualified views"
                        value={item.qualified_views}
                      />

                      <MiniStat
                        label="Engagements"
                        value={item.engagements}
                      />

                      <View className="flex-1">
                        <Text className="text-[9px] text-gray-500 dark:text-white/35">
                          Daily spend
                        </Text>

                        <Text className="mt-1 text-[11px] font-semibold text-gray-700 dark:text-white/70">
                          {formatAmount(
                            item.spend_trbc,
                            campaign.currency,
                          )}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Native daily delivery rows */}
            <View className="border-t border-gray-100 dark:border-white/[0.06]">
              <View className="flex-row bg-gray-50 px-4 py-3 dark:bg-white/[0.025]">
                <Text className="flex-[1.2] text-[10px] font-semibold text-gray-500 dark:text-white/40">
                  Date
                </Text>

                <Text className="flex-1 text-center text-[10px] font-semibold text-gray-500 dark:text-white/40">
                  Impressions
                </Text>

                <Text className="flex-1 text-center text-[10px] font-semibold text-gray-500 dark:text-white/40">
                  Views
                </Text>

                <Text className="flex-1 text-center text-[10px] font-semibold text-gray-500 dark:text-white/40">
                  Engagements
                </Text>
              </View>

              {daily.map((item) => (
                <View
                  key={`table-${item.delivery_date}`}
                  className="flex-row items-center border-t border-gray-100 px-4 py-3 dark:border-white/[0.05]"
                >
                  <Text className="flex-[1.2] text-[10px] text-gray-600 dark:text-white/70">
                    {formatDate(item.delivery_date)}
                  </Text>

                  <Text className="flex-1 text-center text-[10px] text-gray-700 dark:text-white/70">
                    {formatNumber(item.impressions)}
                  </Text>

                  <Text className="flex-1 text-center text-[10px] text-gray-700 dark:text-white/70">
                    {formatNumber(item.qualified_views)}
                  </Text>

                  <Text className="flex-1 text-center text-[10px] text-gray-700 dark:text-white/70">
                    {formatNumber(item.engagements)}
                  </Text>
                </View>
              ))}
            </View>

            <View className="px-5 pb-4 pt-3">
              <Text className="text-[10px] leading-5 text-gray-500 dark:text-white/35">
                Qualified views count viewing events, not distinct users.
                Unique reach is reported separately.
              </Text>
            </View>
          </>
        )}
      </View>

      {/* Tracking event audit */}
      <View className="mt-6 rounded-2xl border border-gray-200 dark:border-white/[0.07] bg-white dark:bg-[#111111] p-5">
        <View className="flex-row items-start gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10">
            <MousePointerClick size={19} color="#818CF8" />
          </View>

          <View className="flex-1">
            <Text className="text-sm font-semibold text-gray-900 dark:text-white">
              Tracking event audit
            </Text>

            <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
              Events stored in Tribe's Boost tracking system.
            </Text>
          </View>
        </View>

        <View className="mt-5 gap-3">
          <AuditRow
            label="Impression events"
            value={tracking.impression_events}
            description="Recorded impression events"
            icon={Eye}
          />

          <AuditRow
            label="Qualified-view events"
            value={tracking.qualified_view_events}
            description="Recorded qualified views"
            icon={Video}
          />

          <AuditRow
            label="Engagement events"
            value={tracking.engagement_events}
            description="Recorded interactions"
            icon={Activity}
          />
        </View>

        <View className="mt-4 rounded-xl bg-gray-50 dark:bg-white/[0.025] p-3">
          <Text className="text-xs leading-5 text-gray-500 dark:text-white/40">
            Event totals are separate from daily counters.
            Duplicate event IDs should not create additional
            billable impressions.
          </Text>
        </View>
      </View>

      {/* Reservation statistics */}
      <View className="mt-6 rounded-2xl border border-gray-200 dark:border-white/[0.07] bg-white dark:bg-[#111111] p-5">
        <View className="flex-row items-start gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10">
            <Clock3 size={19} color="#818CF8" />
          </View>

          <View className="flex-1">
            <Text className="text-sm font-semibold text-gray-900 dark:text-white">
              Delivery reservations
            </Text>

            <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
              Delivery reservations recorded for this campaign.
            </Text>
          </View>
        </View>

        <View className="mt-5 gap-3">
          <AuditRow
            label="Reserved"
            value={reservations.reserved}
            description="Awaiting impression recording"
            icon={Clock3}
          />

          <AuditRow
            label="Impression recorded"
            value={reservations.impression}
            description="Reservations with an impression"
            icon={CheckCircle2}
          />

          <AuditRow
            label="Expired"
            value={reservations.expired}
            description="Expired delivery reservations"
            icon={AlertCircle}
          />
        </View>
      </View>
    </ScrollView>
  );
}