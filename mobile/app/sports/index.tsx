// SportsPage.tsx

import React, {
  useEffect,
  useMemo,
} from "react";

import {
  CalendarDays,
  ChevronRight,
  Radio,
  Trophy,
} from "lucide-react-native";

import {
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import FeaturedMatch from "@/components/sports/FeaturedMatch";
import LiveMatches from "@/components/sports/LiveMatches";
import TodayFixtures from "@/components/sports/TodayFixtures";
import UpcomingMatches from "@/components/sports/UpcomingMatches";
import PopularCompetitions from "@/components/sports/PopularCompetitions";
import SportsNewsList from "@/components/sports/SportsNewsList";
import JoinTribeCTA from "@/components/sports/JoinTribeCTA";

import { useTodayMatches } from "@/hooks/sports/useTodayMatches";
import { useLiveMatches } from "@/hooks/sports/useLiveMatches";
import { useLiveClock } from "@/hooks/sports/useLiveClock";
import { useMatches } from "@/hooks/sports/useMatches";
import { useCompetitions } from "@/hooks/sports/useCompetitions";
import { useSportsNews } from "@/hooks/sports/useSportsNews";

import type {
  FeaturedMatch as FeaturedMatchType,
} from "@/utils/sports/types/sports";

import type { ReactNode } from "react";

export default function SportsPage() {
  // Today's fixtures
  const {
    matches: todayMatches,
    loading: todayLoading,
    error: todayError,
    refetch: refetchToday,
  } = useTodayMatches();

  // Live matches
  const {
    matches: liveMatches,
    loading: liveLoading,
    error: liveError,
    refetch: refetchLive,
  } = useLiveMatches({
    enabled: true,
    autoRefresh: true,
  });

  // Live match clock
  const now = useLiveClock();

  // Upcoming matches
  const {
    matches: upcomingMatches,
    loading: upcomingLoading,
    loadingMore: upcomingLoadingMore,
    hasMore: upcomingHasMore,
    loadMore: loadMoreUpcoming,
    error: upcomingError,
    refetch: refetchUpcoming,
  } = useMatches({
    status: "upcoming",
  });

  // Automatically load the next upcoming-match page
  useEffect(() => {
    if (
      !upcomingHasMore ||
      upcomingLoading ||
      upcomingLoadingMore
    ) {
      return;
    }

    void loadMoreUpcoming();
  }, [
    upcomingHasMore,
    upcomingLoading,
    upcomingLoadingMore,
    loadMoreUpcoming,
  ]);

  // Competitions
  const {
    competitions,
    loading: competitionsLoading,
    error: competitionsError,
    refetch: refetchCompetitions,
  } = useCompetitions();

  // Newest live matches first
  const newestLiveMatches = useMemo(() => {
    return [...(liveMatches ?? [])].sort((a, b) => {
      const timeA = new Date(a.kickoff_at).getTime();
      const timeB = new Date(b.kickoff_at).getTime();

      return timeB - timeA;
    });
  }, [liveMatches]);

  // Remove finished and unavailable fixtures from today's list
  const scheduledTodayMatches = useMemo(() => {
    return (todayMatches ?? []).filter((match) => {
      const status = match.status?.toLowerCase();

      return ![
        "finished",
        "ft",
        "cancelled",
        "postponed",
        "abandoned",
      ].includes(status);
    });
  }, [todayMatches]);

  // Sports news
  const {
    news,
    loading: newsLoading,
    error: newsError,
    refetch: refetchNews,
  } = useSportsNews({
    limit: 6,
  });

  // Filter upcoming popular matches
  const filteredUpcomingMatches = useMemo(() => {
    return (upcomingMatches ?? []).filter((match) => {
      const status = match.status?.toLowerCase();

      return (
        match.competition.is_popular === true &&
        match.is_live !== true &&
        match.is_finished !== true &&
        ![
          "live",
          "halftime",
          "penalty",
          "finished",
          "ft",
          "full_time",
          "cancelled",
          "postponed",
          "abandoned",
        ].includes(status)
      );
    });
  }, [upcomingMatches]);

  // Build featured matches
  const featuredMatches = useMemo<FeaturedMatchType[]>(() => {
    const allMatches = [
      ...(liveMatches ?? []),
      ...(scheduledTodayMatches ?? []),
      ...(filteredUpcomingMatches ?? []),
    ];

    const seen = new Set<number>();

    const popularMatches = allMatches.filter((match) => {
      const status = match.status?.toLowerCase();

      if (match.competition.is_popular !== true) {
        return false;
      }

      if (
        [
          "finished",
          "ft",
          "cancelled",
          "postponed",
          "abandoned",
        ].includes(status)
      ) {
        return false;
      }

      if (seen.has(match.id)) {
        return false;
      }

      seen.add(match.id);

      return true;
    });

    // Live matches first, newest kickoff first
    popularMatches.sort((a, b) => {
      const aLive = [
        "live",
        "halftime",
      ].includes(a.status?.toLowerCase());

      const bLive = [
        "live",
        "halftime",
      ].includes(b.status?.toLowerCase());

      if (aLive !== bLive) {
        return Number(bLive) - Number(aLive);
      }

      const timeA = new Date(a.kickoff_at).getTime();
      const timeB = new Date(b.kickoff_at).getTime();

      return timeB - timeA;
    });

    // Keep a maximum of five featured matches
    return popularMatches.slice(0, 5).map((match) => {
      const isLive = [
        "live",
        "halftime",
      ].includes(match.status?.toLowerCase());

      return {
        match,
        title: isLive ? "Live Football" : "Featured Match",
        description: isLive
          ? "Follow the action as it happens."
          : "Explore this upcoming popular match.",
      };
    });
  }, [
    liveMatches,
    scheduledTodayMatches,
    filteredUpcomingMatches,
  ]);

  const featuredLoading =
    liveLoading &&
    todayLoading &&
    upcomingLoading;

  // Check whether any section encountered an error
  const hasSportsError =
    Boolean(todayError) ||
    Boolean(liveError) ||
    Boolean(upcomingError) ||
    Boolean(competitionsError) ||
    Boolean(newsError);

  // Refresh all sports sections
  const refreshAll = async () => {
    await Promise.allSettled([
      refetchToday(),
      refetchLive(),
      refetchUpcoming(),
      refetchCompetitions(),
      refetchNews(),
    ]);
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-8"
      >
        {/* Header */}
        <SportsHeader
          title="Sports"
          subtitle="Live scores, fixtures, results and football news"
        />

        <View className="mx-auto w-full max-w-7xl px-4 py-5">
          <View className="min-w-0 flex-1">

            {/* Page-level error notice */}
            {hasSportsError && (
              <View className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
                <Text className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                  Some sports data could not be loaded.
                </Text>

                <Text className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                  Other sections are still available.
                </Text>

                <TouchableOpacity
                  onPress={() => void refreshAll()}
                  activeOpacity={0.8}
                  className="mt-3 self-start rounded-xl bg-amber-600 px-4 py-2"
                >
                  <Text className="text-xs font-bold text-white">
                    Retry
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Featured matches */}
            <View>
              <FeaturedMatch
                featured={featuredMatches}
                loading={featuredLoading}
              />
            </View>

            {/* Live matches */}
            <View className="mt-6">
              <SectionHeader
                title="Live Matches"
                icon={
                  <Radio
                    size={16}
                    color="#ef4444"
                  />
                }
                href="/sports/live"
                live
              />

              <LiveMatches
                matches={newestLiveMatches}
                loading={liveLoading}
                now={now}
              />
            </View>

            {/* Advertisement */}
            <View className="my-6">
              <SportsAd />
            </View>

            {/* Today's fixtures */}
            <View className="mt-2">
              <SectionHeader
                title="Today's Fixtures"
                icon={
                  <CalendarDays
                    size={16}
                    color="#4f46e5"
                  />
                }
                href="/sports/fixtures"
              />

              <TodayFixtures
                matches={scheduledTodayMatches}
                loading={todayLoading}
              />
            </View>

            {/* Advertisement */}
            <View className="my-8">
              <SportsAd />
            </View>

            {/* Upcoming matches */}
            <View>
              <SectionHeader
                title="Upcoming Matches"
                icon={
                  <CalendarDays
                    size={16}
                    color="#4f46e5"
                  />
                }
                href="/sports/fixtures"
              />

              <UpcomingMatches
                matches={filteredUpcomingMatches}
                loading={upcomingLoading}
              />

              {upcomingLoadingMore && (
                <View className="items-center py-4">
                  <Text className="text-xs text-gray-500 dark:text-gray-400">
                    Loading more matches...
                  </Text>
                </View>
              )}
            </View>

            {/* Advertisement */}
            <View className="my-6">
              <SportsAd />
            </View>

            {/* Popular competitions */}
            <View className="mt-2">
              <SectionHeader
                title="Popular Competitions"
                icon={
                  <Trophy
                    size={16}
                    color="#4f46e5"
                  />
                }
                href="/sports/competitions"
              />

              <PopularCompetitions
                competitions={competitions}
                loading={competitionsLoading}
              />
            </View>

            {/* Sports news */}
            <View className="mt-8">
              <SectionHeader
                title="Sports News"
                href="/sports/news"
              />

              <SportsNewsList
                news={news}
                loading={newsLoading}
              />
            </View>

            {/* Community CTA and advertisement */}
            <View className="mt-6 gap-6">
              <JoinTribeCTA />

              <SportsAd />
            </View>

            {/* Bottom CTA */}
            <View className="mt-8">
              <JoinTribeCTA />
            </View>

          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/* ============================================================
   SECTION HEADER
============================================================ */

function SectionHeader({
  title,
  href,
  icon,
  live = false,
}: {
  title: string;
  href?: string;
  icon?: ReactNode;
  live?: boolean;
}) {
  return (
    <View className="mb-4 flex-row items-center justify-between">
      <View className="flex-row items-center gap-2">
        {live ? (
          <View className="h-8 w-8 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/30">
            <View className="relative">
              {icon}

              <View className="absolute -right-1 -top-1 h-1.5 w-1.5 rounded-full bg-red-500" />
            </View>
          </View>
        ) : icon ? (
          <View className="h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
            {icon}
          </View>
        ) : null}

        <Text className="text-base font-extrabold text-gray-900 dark:text-white">
          {title}
        </Text>
      </View>

      {href ? (
        <AppLink
          href={href}
          className="flex-row items-center gap-1"
        >
          <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
            View all
          </Text>

          <ChevronRight
            size={14}
            color="#4f46e5"
          />
        </AppLink>
      ) : null}
    </View>
  );
}