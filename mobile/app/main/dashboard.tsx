import { useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import AnalyticsHeader from "@/components/analytics/AnalyticsHeader";
import AnalyticsTabs from "@/components/analytics/AnalyticsTabs";
import DateRangeSelector from "@/components/analytics/DateRangeSelector";
import AnalyticsFilters from "@/components/analytics/AnalyticsFilters";
import AnalyticsChart from "@/components/analytics/AnalyticsChart";
import MetricGrid from "@/components/analytics/MetricGrid";
import MediaActivity from "@/components/analytics/MediaActivity";
import AudienceSection from "@/components/analytics/AudienceSection";
import TopPosts from "@/components/analytics/TopPosts";
import ReelsAnalytics from "@/components/analytics/ReelsAnalytics";
import CommunityAnalytics from "@/components/analytics/CommunityAnalytics";
import Loading from "@/components/analytics/loading";

import { AnalyticsTab } from "@/hooks/analytics/types";

import useAnalytics from "@/hooks/analytics/useAnalytics";
import useChart from "@/hooks/analytics/useChart";
import useDateRange from "@/hooks/analytics/useDateRange";

export default function AnalyticsPage() {
  const [tab, setTab] =
    useState<AnalyticsTab>(
      "overview",
    );

  const dateRange =
    useDateRange();

  const chart =
    useChart();

  const {
    analytics,
    isLoading,
    isFetching,
    isError,
    refresh,
  } = useAnalytics({
    range: dateRange.range,
    tab,
    metric: chart.metric,
    chartType: chart.chartType,
    interval: chart.interval,
  });

  console.log(
    "ANALYTICS RESPONSE:",
    analytics,
  );

  if (isLoading) {
    return <Loading />;
  }

  if (isError || !analytics) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-200 px-6 dark:bg-gray-900">
        <View className="items-center">
          <Text className="text-center text-xl font-semibold text-gray-800 dark:text-gray-200">
            Unable to load analytics
          </Text>

          <Text className="mt-2 text-center text-sm text-gray-500">
            Please try again.
          </Text>

          <Pressable
            onPress={refresh}
            disabled={isFetching}
            className={`mt-4 rounded-lg bg-gray-300 px-4 py-3 dark:bg-gray-950 ${
              isFetching
                ? "opacity-50"
                : "active:opacity-70"
            }`}
          >
            {isFetching ? (
              <View className="flex-row items-center">
                <ActivityIndicator
                  size="small"
                  color="#6b7280"
                />

                <Text className="ml-2 text-gray-700 dark:text-gray-200">
                  Retrying...
                </Text>
              </View>
            ) : (
              <Text className="text-gray-700 dark:text-gray-200">
                Retry
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    );
  }

  if (
    !analytics.summary ||
    !analytics.chart
  ) {
    console.error(
      "❌ Invalid analytics response:",
      analytics,
    );

    return (
      <View className="flex-1 items-center justify-center bg-gray-200 px-6 dark:bg-gray-900">
        <Text className="text-center text-gray-500">
          Analytics response is incomplete.
        </Text>
      </View>
    );
  }

  const summary =
    analytics.summary;

  return (
    <View className="flex-1 bg-gray-200 dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 8,
          paddingTop: 56,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={
          false
        }
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full">
          {/* HEADER */}

          <AnalyticsHeader
            loading={isFetching}
            onRefresh={refresh}
          />

          {/* TABS */}

          <AnalyticsTabs
            value={tab}
            onChange={setTab}
          />

          {/* DATE RANGE */}

          <DateRangeSelector
            value={
              dateRange.range
            }
            onChange={
              dateRange.setRange
            }
          />

          {/* FILTERS */}

          <AnalyticsFilters
            metric={chart.metric}
            chartType={
              chart.chartType
            }
            interval={
              chart.interval
            }
            onMetricChange={
              chart.setMetric
            }
            onChartTypeChange={
              chart.setChartType
            }
            onIntervalChange={
              chart.setInterval
            }
          />

          {/* CHART */}

          <AnalyticsChart
            data={
              analytics.chart.data
            }
            type={
              chart.chartType
            }
          />

          {/* OVERVIEW */}

          {tab === "overview" && (
            <>
              <MetricGrid
                metrics={[
                  summary.impressions,
                  summary.engagement,
                  summary.stars,
                  summary.profileViews,
                  summary.likes,
                  summary.comments,
                  summary.shares,
                  summary.bookmarks,
                ].filter(Boolean)}
              />

              {analytics.content
                ?.mediaActivity && (
                <MediaActivity
                  posts={
                    analytics.content
                      .mediaActivity
                      .posts
                  }
                  reels={
                    analytics.content
                      .mediaActivity
                      .reels
                  }
                  photos={
                    analytics.content
                      .mediaActivity
                      .photos
                  }
                  videos={
                    analytics.content
                      .mediaActivity
                      .videos
                  }
                  postGrowth={
                    analytics.content
                      .mediaActivity
                      .postGrowth
                  }
                  reelGrowth={
                    analytics.content
                      .mediaActivity
                      .reelGrowth
                  }
                  photoGrowth={
                    analytics.content
                      .mediaActivity
                      .photoGrowth
                  }
                  videoGrowth={
                    analytics.content
                      .mediaActivity
                      .videoGrowth
                  }
                />
              )}

              {analytics.audience && (
                <AudienceSection
                  stars={
                    analytics
                      .audience.stars
                  }
                  newStars={
                    analytics
                      .audience
                      .newStars
                  }
                  lostStars={
                    analytics
                      .audience
                      .lostStars
                  }
                  activeStars={
                    analytics
                      .audience
                      .activeStars
                  }
                  growth={
                    analytics
                      .audience.growth
                  }
                />
              )}

              {analytics.topPosts && (
                <TopPosts
                  posts={
                    analytics.topPosts
                  }
                />
              )}

              {analytics.reels && (
                <ReelsAnalytics
                  totalReels={
                    analytics.reels
                      .totalReels
                  }
                  totalViews={
                    analytics.reels
                      .totalViews
                  }
                  totalWatchTime={
                    analytics.reels
                      .totalWatchTime
                  }
                  averageWatchTime={
                    analytics.reels
                      .averageWatchTime
                  }
                  completionRate={
                    analytics.reels
                      .completionRate
                  }
                  growth={
                    analytics.reels
                      .growth
                  }
                />
              )}

              {analytics.communities && (
                <CommunityAnalytics
                  communities={
                    analytics
                      .communities
                  }
                />
              )}
            </>
          )}

          {/* CONTENT */}

          {tab === "content" && (
            <>
              {analytics.content
                ?.mediaActivity && (
                <MediaActivity
                  posts={
                    analytics.content
                      .mediaActivity
                      .posts
                  }
                  reels={
                    analytics.content
                      .mediaActivity
                      .reels
                  }
                  photos={
                    analytics.content
                      .mediaActivity
                      .photos
                  }
                  videos={
                    analytics.content
                      .mediaActivity
                      .videos
                  }
                  postGrowth={
                    analytics.content
                      .mediaActivity
                      .postGrowth
                  }
                  reelGrowth={
                    analytics.content
                      .mediaActivity
                      .reelGrowth
                  }
                  photoGrowth={
                    analytics.content
                      .mediaActivity
                      .photoGrowth
                  }
                  videoGrowth={
                    analytics.content
                      .mediaActivity
                      .videoGrowth
                  }
                />
              )}

              {analytics.topPosts && (
                <TopPosts
                  posts={
                    analytics.topPosts
                  }
                />
              )}

              {analytics.reels && (
                <ReelsAnalytics
                  totalReels={
                    analytics.reels
                      .totalReels
                  }
                  totalViews={
                    analytics.reels
                      .totalViews
                  }
                  totalWatchTime={
                    analytics.reels
                      .totalWatchTime
                  }
                  averageWatchTime={
                    analytics.reels
                      .averageWatchTime
                  }
                  completionRate={
                    analytics.reels
                      .completionRate
                  }
                  growth={
                    analytics.reels
                      .growth
                  }
                />
              )}
            </>
          )}

          {/* COMMUNITIES */}

          {tab ===
            "communities" && (
            <>
              {analytics.communities && (
                <CommunityAnalytics
                  communities={
                    analytics
                      .communities
                  }
                />
              )}
            </>
          )}

          {/* AUDIENCE */}

          {tab === "audience" && (
            <>
              {analytics.audience && (
                <AudienceSection
                  stars={
                    analytics
                      .audience.stars
                  }
                  newStars={
                    analytics
                      .audience
                      .newStars
                  }
                  lostStars={
                    analytics
                      .audience
                      .lostStars
                  }
                  activeStars={
                    analytics
                      .audience
                      .activeStars
                  }
                  growth={
                    analytics
                      .audience.growth
                  }
                />
              )}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}