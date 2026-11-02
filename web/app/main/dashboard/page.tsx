"use client";

import { useState } from "react";

import AnalyticsHeader from "@/components/analytics/AnalyticsHeader";
import AnalyticsTabs from "@/components/analytics/AnalyticsTabs";
import DateRangeSelector from "@/components/analytics/DateRangeSelector";
import AnalyticsFilters from "@/components/analytics/AnalyticsFilters";
import AnalyticsChart from "@/components/analytics/AnalyticsChart";
import MetricGrid from "@/components/analytics/MetricGrid";
import MediaActivity from "@/components/analytics/MediaActivity";
import AudienceSection from "@/components/analytics/AudienceSection";
import UserRatingCard from "@/components/analytics/UserRatingCard";
import useUserRatings from "@/hooks/analytics/useUserRatings";
import TopPosts from "@/components/analytics/TopPosts";
import ReelsAnalytics from "@/components/analytics/ReelsAnalytics";
import CommunityAnalytics from "@/components/analytics/CommunityAnalytics";
import Loading from "@/components/analytics/loading";

import { AnalyticsTab } from "@/hooks/analytics/types";

import useAnalytics from "@/hooks/analytics/useAnalytics";
import useChart from "@/hooks/analytics/useChart";
import useDateRange from "@/hooks/analytics/useDateRange";

export default function AnalyticsPage() {
  const [tab, setTab] = useState<AnalyticsTab>("overview");

  const dateRange = useDateRange();

  const chart = useChart();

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
  console.log("ANALYTICS RESPONSE:", analytics);
  
  const {
    ratings,
    isLoading: ratingsLoading,
    isFetching: ratingsFetching,
    isError: ratingsError,
    error: ratingsErrorMessage,
    refresh: refreshRatings,
  } = useUserRatings(tab === "overview");

  if (isLoading || (!analytics && isFetching)) {
    return <Loading />;
  }
  
  if (isError || (!analytics && !isFetching && !isLoading)) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
            Unable to load analytics
          </h2>
  
          <p className="mt-2 text-sm text-gray-500">
            Please check your connection and try again.
          </p>
  
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={isFetching}
            className="mt-4 rounded-lg bg-gray-300 px-4 py-2 text-gray-700 disabled:opacity-50 dark:bg-gray-950 dark:text-gray-200"
          >
            {isFetching ? "Retrying..." : "Retry"}
          </button>
        </div>
      </main>
    );
  }
  
  if (!analytics.summary || !analytics.chart) {
    console.error(
      "❌ Invalid analytics response:",
      analytics
    );
  
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">
          Analytics response is incomplete.
        </p>
      </main>
    );
  }
  
  const summary = analytics.summary;

  return (
    <main
      className="
        relative
        min-h-screen
        py-3
        px-2
        mt-14
        space-y-2
        dark:bg-gray-900
        bg-gray-200
        dark:text-gray-300
        text-gray-700
      "
    >
      <AnalyticsHeader
        loading={isFetching}
        onRefresh={refresh}
      />

      <AnalyticsTabs
        value={tab}
        onChange={setTab}
      />

      <DateRangeSelector
        value={dateRange.range}
        onChange={dateRange.setRange}
      />

      <AnalyticsFilters
        metric={chart.metric}
        chartType={chart.chartType}
        interval={chart.interval}
        onMetricChange={chart.setMetric}
        onChartTypeChange={chart.setChartType}
        onIntervalChange={chart.setInterval}
      />

      {/* Chart */}

      <AnalyticsChart
        data={analytics.chart.data}
        type={chart.chartType}
      />

      {/* Summary Metrics */}
      {tab === "overview" && (
        <>
          {ratings && (
            <UserRatingCard
              reputationPoints={ratings.reputation.score}
              reputationLevel={ratings.reputation.level}
              reputationLevelName={ratings.reputation.level_name}
              nextLevelName={ratings.reputation.next_level_name}
              pointsToNextLevel={
                ratings.reputation.points_to_next_level
              }
              challengeRatings={ratings.challengeRatings}
              loading={ratingsFetching}
            />
          )}
      
          {ratingsLoading && !ratings && (
            <UserRatingCard
              reputationPoints={0}
              reputationLevel="new_member"
              reputationLevelName="New Member"
              nextLevelName="Contributor"
              pointsToNextLevel={500}
              challengeRatings={[]}
              loading
            />
          )}
      
          {ratingsError && (
            <div className="rounded-xl border border-red-200 bg-white p-4 dark:border-red-900 dark:bg-gray-900">
              <p className="text-sm text-red-600 dark:text-red-400">
                Unable to load reputation ratings.
              </p>
      
              <button
                type="button"
                onClick={() => void refreshRatings()}
                className="mt-2 text-sm font-medium text-indigo-600 dark:text-indigo-400"
              >
                Retry
              </button>
            </div>
          )}
      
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
      
          {analytics.content?.mediaActivity && (
            <MediaActivity
              posts={analytics.content.mediaActivity.posts}
              reels={analytics.content.mediaActivity.reels}
              photos={analytics.content.mediaActivity.photos}
              videos={analytics.content.mediaActivity.videos}
              postGrowth={analytics.content.mediaActivity.postGrowth}
              reelGrowth={analytics.content.mediaActivity.reelGrowth}
              photoGrowth={analytics.content.mediaActivity.photoGrowth}
              videoGrowth={analytics.content.mediaActivity.videoGrowth}
            />
          )}
      
          {analytics.audience && (
            <AudienceSection
              stars={analytics.audience.stars}
              newStars={analytics.audience.newStars}
              lostStars={analytics.audience.lostStars}
              activeStars={analytics.audience.activeStars}
              growth={analytics.audience.growth}
            />
          )}
      
          {analytics.topPosts && (
            <TopPosts posts={analytics.topPosts} />
          )}
      
          {analytics.reels && (
            <ReelsAnalytics
              totalReels={analytics.reels.totalReels}
              totalViews={analytics.reels.totalViews}
              totalWatchTime={analytics.reels.totalWatchTime}
              averageWatchTime={analytics.reels.averageWatchTime}
              completionRate={analytics.reels.completionRate}
              growth={analytics.reels.growth}
            />
          )}
      
          {analytics.communities && (
            <CommunityAnalytics
              communities={analytics.communities}
            />
          )}
        </>
      )}
      
      {tab === "content" && (
        <>
          {analytics.content?.mediaActivity && (
            <MediaActivity
              posts={analytics.content.mediaActivity.posts}
              reels={analytics.content.mediaActivity.reels}
              photos={analytics.content.mediaActivity.photos}
              videos={analytics.content.mediaActivity.videos}
              postGrowth={analytics.content.mediaActivity.postGrowth}
              reelGrowth={analytics.content.mediaActivity.reelGrowth}
              photoGrowth={analytics.content.mediaActivity.photoGrowth}
              videoGrowth={analytics.content.mediaActivity.videoGrowth}
            />
          )}
      
          {analytics.topPosts && (
            <TopPosts posts={analytics.topPosts} />
          )}
      
          {analytics.reels && (
            <ReelsAnalytics
              totalReels={analytics.reels.totalReels}
              totalViews={analytics.reels.totalViews}
              totalWatchTime={analytics.reels.totalWatchTime}
              averageWatchTime={analytics.reels.averageWatchTime}
              completionRate={analytics.reels.completionRate}
              growth={analytics.reels.growth}
            />
          )}
        </>
      )}
  
      {tab === "communities" && (
        <>
          {analytics.communities && (
            <CommunityAnalytics
              communities={analytics.communities}
            />
          )}
        </>
      )}
  
      {tab === "audience" && (
        <>
          {analytics.audience && (
            <AudienceSection
              stars={analytics.audience.stars}
              newStars={analytics.audience.newStars}
              lostStars={analytics.audience.lostStars}
              activeStars={analytics.audience.activeStars}
              growth={analytics.audience.growth}
            />
          )}
        </>
      )}
    </main>
  );
}