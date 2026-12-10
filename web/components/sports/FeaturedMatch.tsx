"use client";

import AppLink from "@/components/AppLink";

import {
  ArrowRight,
  CalendarDays,
  Clock,
  Trophy,
} from "lucide-react";

import type {
  FeaturedMatch as FeaturedMatchType,
} from "@/utils/sports/types/sports";

interface FeaturedMatchProps {
  featured?: FeaturedMatchType[];
  loading?: boolean;
  className?: string;
}

type MatchCategory = "live" | "upcoming" | "finished" | "unavailable";

function getMatchCategory(match: FeaturedMatchType["match"]): MatchCategory {
  const statuses = [
    match.status,
    match.status_short,
    match.status_long,
  ]
    .filter(Boolean)
    .map((status) =>
      String(status).trim().toLowerCase().replace(/[-\s]+/g, "_")
    );

  const unavailableStatuses = [
    "pst", "postp", "postponed",
    "susp", "suspended",
    "canc", "cancelled", "canceled",
    "abd", "abandoned",
  ];

  const finishedStatuses = [
    "ft", "aet", "pen",
    "finished", "full_time",
    "match_finished", "awarded", "walkover",
  ];

  const liveStatuses = [
    "1h", "ht", "2h", "et", "bt", "p",
    "live", "in_play", "playing",
    "first_half", "half_time",
    "second_half", "extra_time",
    "break", "penalty",
  ];

  if (
    match.is_postponed ||
    statuses.some((status) => unavailableStatuses.includes(status))
  ) {
    return "unavailable";
  }

  if (
    match.is_finished ||
    statuses.some((status) => finishedStatuses.includes(status))
  ) {
    return "finished";
  }

  if (
    match.is_live ||
    statuses.some((status) => liveStatuses.includes(status))
  ) {
    return "live";
  }

  const kickoff = new Date(match.kickoff_at || "").getTime();

  if (Number.isFinite(kickoff) && kickoff > Date.now()) {
    return "upcoming";
  }

  return "unavailable";
}

function formatDate(kickoffAt?: string, fallbackDate?: string) {
  const value = new Date(kickoffAt || fallbackDate || "");

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  });
}

function formatTime(kickoffAt?: string, fallbackDate?: string) {
  const value = new Date(kickoffAt || fallbackDate || "");

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Lagos",
  });
}

export default function FeaturedMatch({
  featured = [],
  loading = false,
  className = "",
}: FeaturedMatchProps) {
  if (loading) {
    return <LoadingState />;
  }

  const filteredFeatured = featured.filter((item) => {
    const category = getMatchCategory(item.match);
  
    return (
      category === "live" ||
      category === "upcoming" ||
      category === "finished"
    );
  });
  
  if (!filteredFeatured.length) {
    return null;
  }

  return (
    <section className={className}>

      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">
            Featured Matches
          </h2>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Popular football matches to follow
          </p>
        </div>

        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
          {filteredFeatured.length} Matches
        </span>
      </div>

      <div
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 scrollbar-hide"
        style={{
          WebkitOverflowScrolling: "touch",
        }}
      >
        {filteredFeatured.map((item) => (
          <MatchCard
            key={item.match.id}
            item={item}
          />
        ))}
      </div>

    </section>
  );
}

function MatchCard({
  item,
}: {
  item: FeaturedMatchType;
}) {
  const { match } = item;

  const category = getMatchCategory(match);

  const isLive = category === "live";
  const isFinished = category === "finished";
  const isUpcoming = category === "upcoming";

  return (
    <article className="relative flex w-[290px] min-w-[290px] snap-start flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:border-indigo-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 sm:w-[330px] sm:min-w-[330px]">

      {/* Competition */}
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">

        <div className="flex min-w-0 items-center gap-2">

          {match.competition.logo_url && (
            <img
              src={match.competition.logo_url}
              alt=""
              className="h-6 w-6 object-contain"
            />
          )}

          <span className="truncate text-xs font-bold text-gray-600 dark:text-gray-300">
            {match.competition.short_name ||
              match.competition.name}
          </span>

        </div>

        {isLive ? (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold uppercase text-red-600 dark:bg-red-950/30 dark:text-red-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
            LIVE
          </span>
        ) : isFinished ? (
          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-bold text-gray-500 dark:bg-gray-800">
            FT
          </span>
        ) : (
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
            UPCOMING
          </span>
        )}

      </div>

      {/* Teams */}
      <div className="px-4 py-5">

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">

          <Team
            name={match.homeTeam.name}
            logo={match.homeTeam.logo_url ?? undefined}
          />

          <div className="flex min-w-[65px] flex-col items-center">

            {match.score ? (
              <span className="text-2xl font-black text-gray-900 dark:text-white">
                {match.score.home}
                <span className="mx-1 text-gray-300">-</span>
                {match.score.away}
              </span>
            ) : (
              <span className="text-lg font-black text-gray-400">
                VS
              </span>
            )}

            {isLive && (
              <span className="mt-1 text-[10px] font-bold text-red-500">
                {(match.live_clock?.minute ?? match.elapsed_minutes) != null
                  ? `${match.live_clock?.minute ?? match.elapsed_minutes}'`
                  : "LIVE"}
              </span>
            )}

            {isFinished && (
              <span className="mt-1 text-[10px] font-bold text-gray-400">
                FULL TIME
              </span>
            )}

            {!isLive && !isFinished && (
              <span className="mt-1 text-[10px] font-semibold text-gray-400">
                VS
              </span>
            )}

          </div>

          <Team
            name={match.awayTeam.name}
            logo={match.awayTeam.logo_url ?? undefined}
          />

        </div>

        {/* Match details */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-[11px] text-gray-500 dark:text-gray-400">

          <span className="flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5 text-indigo-500" />
            {formatDate(match.kickoff_at)}
          </span>

          {!isLive && !isFinished && (
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-indigo-500" />

              {formatTime(match.kickoff_at)}
            </span>
          )}

        </div>

      </div>

      {/* Action */}
      <div className="mt-auto border-t border-gray-100 p-3 dark:border-gray-800">

        <AppLink
          href={`/sports/matches/${match.id}`}
          className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700"
        >
          {isLive
            ? "Follow Live Match"
            : isFinished
              ? "View Result"
              : "Match Preview"}

          <ArrowRight className="h-3.5 w-3.5" />
        </AppLink>

      </div>

    </article>
  );
}

function Team({
  name,
  logo,
}: {
  name: string;
  logo?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2">

      <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-gray-100 bg-gray-50 p-2 dark:border-gray-800 dark:bg-gray-950">

        {logo ? (
          <img
            src={logo}
            alt={name}
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="text-xl font-black text-indigo-600">
            {name.charAt(0)}
          </span>
        )}

      </div>

      <span className="w-full truncate text-center text-xs font-bold text-gray-900 dark:text-white">
        {name}
      </span>

    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex gap-4 overflow-hidden">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-64 w-[290px] min-w-[290px] animate-pulse rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
        />
      ))}
    </div>
  );
}