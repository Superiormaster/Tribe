"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  Radio,
  Trophy,
} from "lucide-react";

import AppLink from "@/components/AppLink";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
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
  Match,
  SportsNews,
  FeaturedMatch as FeaturedMatchType,
} from "@/utils/sports/types/sports";

export default function SportsPage() {

  const {
    matches: todayMatches,
    loading: todayLoading,
    error: todayError,
    refetch: refetchToday,
  } = useTodayMatches();

  const {
    matches: liveMatches,
    loading: liveLoading,
    error: liveError,
    refetch: refetchLive,
  } = useLiveMatches({
    enabled: true,
    autoRefresh: true,
  });
  const now = useLiveClock();

  const {
    matches: upcomingMatches,
    loading: upcomingLoading,
    error: upcomingError,
    refetch: refetchUpcoming,
  } = useMatches({
    status: "upcoming",
  });

  const {
    competitions,
    loading: competitionsLoading,
    error: competitionsError,
    refetch: refetchCompetitions,
  } = useCompetitions();

  const newestLiveMatches = useMemo(() => {
    return [...(liveMatches ?? [])].sort((a, b) => {
      const timeA = new Date(
        a.kickoff_at || a.date
      ).getTime();
  
      const timeB = new Date(
        b.kickoff_at || b.date
      ).getTime();
  
      return timeB - timeA;
    });
  }, [liveMatches]);
  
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

  const {
    news,
    loading: newsLoading,
    error: newsError,
    refetch: refetchNews,
  } = useSportsNews({
    limit: 6,
  });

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

  const featuredMatches = useMemo<
    FeaturedMatchType[]
  >(() => {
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
  
    // Live matches first, newest kickoff first.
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
    
      const timeA = new Date(
        a.kickoff_at || a.date
      ).getTime();
    
      const timeB = new Date(
        b.kickoff_at || b.date
      ).getTime();
    
      return timeB - timeA;
    });
  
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

  const hasSportsError =
    Boolean(todayError) ||
    Boolean(liveError) ||
    Boolean(upcomingError) ||
    Boolean(competitionsError) ||
    Boolean(newsError);
  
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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Sports"
        subtitle="Live scores, fixtures, results and football news"
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex gap-8">

          {/* Main content */}
          <section className="min-w-0 flex-1">
            {/* Optional page-level error notice */}
            {hasSportsError && (
              <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-900/40 dark:bg-amber-950/20 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                    Some sports data could not be loaded.
                  </p>

                  <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                    Other sections are still available.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={refreshAll}
                  className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-700"
                >
                  Retry
                </button>
              </div>
            )}

            <section>
              <FeaturedMatch
                featured={featuredMatches}
                loading={featuredLoading}
              />
            </section>

            {/* ------------------------------------------------
                Live matches
            ------------------------------------------------ */}
            <section>
              <SectionHeader
                title="Live Matches"
                icon={<Radio className="h-4 w-4" />}
                href="/sports/live"
                live
              />

              <LiveMatches
                matches={newestLiveMatches}
                loading={liveLoading}
                now={now}
              />
            </section>

            {/* Ad */}
            <div className="my-6">
              <SportsAd />
            </div>
  
            {/* ------------------------------------------------
                Today's fixtures
            ------------------------------------------------ */}
            <section className="mt-8">
              <SectionHeader
                title="Today's Fixtures"
                icon={
                  <CalendarDays className="h-4 w-4" />
                }
                href="/sports/fixtures"
              />

              <TodayFixtures
                matches={scheduledTodayMatches}
                loading={todayLoading}
              />
            </section>

            {/* Ad */}
            <div className="my-8">
              <SportsAd />
            </div>

            {/* ------------------------------------------------
                Upcoming matches
            ------------------------------------------------ */}
            <section>
              <SectionHeader
                title="Upcoming Matches"
                icon={
                  <CalendarDays className="h-4 w-4" />
                }
                href="/sports/fixtures"
              />

              <UpcomingMatches
                matches={filteredUpcomingMatches}
                loading={upcomingLoading}
              />
            </section>

            {/* Ad */}
            <div className="my-6">
              <SportsAd />
            </div>
  
            {/* ------------------------------------------------
                Competitions
            ------------------------------------------------ */}
            <section className="mt-8">
              <SectionHeader
                title="Popular Competitions"
                icon={
                  <Trophy className="h-4 w-4" />
                }
                href="/sports/competitions"
              />

              <PopularCompetitions
                competitions={competitions}
                loading={competitionsLoading}
              />
            </section>

            {/* ------------------------------------------------
                News + sidebar
            ------------------------------------------------ */}
            <div className="mt-8 grid gap-8 xl:grid-cols-[1fr_320px]">
              <section>
                <SectionHeader
                  title="Sports News"
                  href="/sports/news"
                />

                <SportsNewsList
                  news={news}
                  loading={newsLoading}
                />
              </section>

              <aside className="space-y-6">
                <JoinTribeCTA />

                <SportsAd />
              </aside>
            </div>

            {/* Bottom CTA */}
            <div className="mt-8">
              <JoinTribeCTA />
            </div>
          </section>
        </div>
      </main>
    </div>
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
  icon?: React.ReactNode;
  live?: boolean;
}) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <div className="flex items-center gap-2">
        {live ? (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-red-500 dark:bg-red-950/30 dark:text-red-400">
            <span className="relative">
              {icon}

              <span className="absolute -right-1 -top-1 h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
            </span>
          </span>
        ) : icon ? (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400">
            {icon}
          </span>
        ) : null}

        <h2 className="text-base font-extrabold text-gray-900 dark:text-white">
          {title}
        </h2>
      </div>

      {href && (
        <AppLink
          href={href}
          className="group inline-flex items-center gap-1 text-xs font-bold text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
        >
          View all

          <ChevronRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
        </AppLink>
      )}
    </div>
  );
}

/* ============================================================
   NEWS REFRESH HELPER
============================================================ */

async function loadSportsNews(
  setNews: React.Dispatch<
    React.SetStateAction<SportsNews[]>
  >,
  setError: React.Dispatch<
    React.SetStateAction<string | null>
  >
) {
  try {
    setError(null);

    const result = await getSportsNews({
      limit: 6,
    });

    setNews(result);
  } catch (error) {
    setNews([]);

    setError(
      error instanceof Error
        ? error.message
        : "Failed to load sports news."
    );
  }
}