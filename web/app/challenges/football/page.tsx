"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import AppLink from "@/components/AppLink";
import ChallengeAd from "@/components/challenges/ChallengeAd";
import FootballInstructionsModal from "@/components/challenges/football/FootballInstructionsModal";

import {
  getFootballMatches,
  type FootballMatch,
} from "@/lib/challenges";


function formatKickoff(date: string) {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "Time unavailable";
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}


function getTeamName(team: unknown): string {
  if (typeof team === "string") {
    return team;
  }

  if (
    team &&
    typeof team === "object" &&
    "name" in team &&
    typeof team.name === "string"
  ) {
    return team.name;
  }

  return "Unknown team";
}

function getCompetitionName(
  competition: unknown
): string {
  if (
    competition &&
    typeof competition === "object" &&
    "name" in competition &&
    typeof competition.name === "string"
  ) {
    return competition.name;
  }

  return "Football";
}


function getLocalDateKey(date: string): string {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "unknown";
  }

  const year = value.getFullYear();
  const month = String(
    value.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    value.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}


function getDateGroupLabel(dateKey: string): string {
  if (dateKey === "unknown") {
    return "DATE UNAVAILABLE";
  }

  const today = new Date();

  const tomorrow = new Date();
  tomorrow.setDate(
    tomorrow.getDate() + 1
  );

  const todayKey = getLocalDateKey(
    today.toISOString()
  );

  const tomorrowKey = getLocalDateKey(
    tomorrow.toISOString()
  );

  if (dateKey === todayKey) {
    return "TODAY";
  }

  if (dateKey === tomorrowKey) {
    return "TOMORROW";
  }

  const [year, month, day] =
    dateKey.split("-").map(Number);

  const date = new Date(
    year,
    month - 1,
    day
  );

  return new Intl.DateTimeFormat(
    undefined,
    {
      weekday: "long",
      month: "long",
      day: "numeric",
    }
  ).format(date).toUpperCase();
}


export default function FootballChallengesPage() {
  const [matches, setMatches] =
    useState<FootballMatch[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [loadingMore, setLoadingMore] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [page, setPage] =
    useState(1);

  const loadingMoreRef = useRef(false);

  const [hasMore, setHasMore] =
    useState(true);

  const observerRef =
    useRef<IntersectionObserver | null>(null);
  
  const [instructionsOpen, setInstructionsOpen] =
    useState(false);
  
  const groupedMatches = matches.reduce<
    Record<string, FootballMatch[]>
  >((groups, match) => {
    const dateKey = getLocalDateKey(
      match.kickoff_at
    );
  
    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }
  
    groups[dateKey].push(match);
  
    return groups;
  }, {});

  const loadMatches = useCallback(
    async (
      pageToLoad: number,
      initial = false
    ) => {

      try {
        if (initial) {
          setLoading(true);
        } else {
          setLoadingMore(true);
        }

        setError(null);

        const response =
          await getFootballMatches(
            undefined,
            pageToLoad
          );

        setMatches((current) => {
          if (initial) {
            return response.matches;
          }

          const existingIds =
            new Set(
              current.map(
                (match) => match.id
              )
            );

          const newMatches =
            response.matches.filter(
              (match) =>
                !existingIds.has(match.id)
            );

          return [
            ...current,
            ...newMatches,
          ];
        });

        setPage(pageToLoad);

        setHasMore(
          Boolean(response.next)
        );

      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load football matches."
        );
      } finally {
        if (initial) {
          setLoading(false);
        } else {
          setLoadingMore(false);
        }
      }
    },
    []
  );


  useEffect(() => {
    void loadMatches(1, true);
  }, [loadMatches]);


  const loadMoreRef = useCallback(
    (node: HTMLDivElement | null) => {
      observerRef.current?.disconnect();
  
      if (!node || !hasMore || loading) {
        return;
      }
  
      observerRef.current =
        new IntersectionObserver(
          (entries) => {
            if (
              !entries[0]?.isIntersecting ||
              loadingMoreRef.current ||
              !hasMore
            ) {
              return;
            }
  
            loadingMoreRef.current = true;
  
            void loadMatches(page + 1).finally(() => {
              loadingMoreRef.current = false;
            });
          },
          {
            rootMargin: "500px",
          }
        );
  
      observerRef.current.observe(node);
    },
    [
      loading,
      hasMore,
      page,
      loadMatches,
    ]
  );


  useEffect(() => {
    return () => {
      observerRef.current?.disconnect();
    };
  }, []);


  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900">

      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">

        <div className="flex justify-between">
          <AppLink
            href="/challenges"
            className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-indigo-600 dark:text-gray-400"
          >
            ← All Challenges
          </AppLink>
  
          <AppLink
            href="/challenges/football/bets"
            className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-indigo-600 dark:text-gray-400"
          >
            Stake List
          </AppLink>
        </div>

        <div className="mb-6">

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        
            <div className="flex items-center gap-3">
        
              <span className="text-3xl">
                ⚽
              </span>
        
              <div>
        
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Football Challenges
                </h1>
        
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Choose a match and create your prediction challenge.
                </p>
        
              </div>
        
            </div>
        
        
            <button
              type="button"
              onClick={() => setInstructionsOpen(true)}
              className="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-950"
            >
              <span aria-hidden="true">
                ⓘ
              </span>
        
              How it works
            </button>
        
          </div>
        
        </div>


        <div className="mb-6">
          <ChallengeAd />
        </div>


        {loading && (
          <div className="space-y-3">

            {Array.from({
              length: 10,
            }).map((_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse rounded-2xl bg-white dark:bg-gray-900"
              />
            ))}

          </div>
        )}


        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
            {error}
          </div>
        )}


        {!loading &&
          !error &&
          matches.length === 0 && (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center dark:border-gray-700 dark:bg-gray-900">

              <div className="text-4xl">
                ⚽
              </div>

              <h2 className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
                No matches available
              </h2>

              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                There are currently no football matches available for challenges.
              </p>

            </div>
          )}


        {!loading &&
          matches.length > 0 && (

            <div className="space-y-3">

              {Object.entries(groupedMatches).map(
                ([dateKey, dateMatches]) => (
                  <section
                    key={dateKey}
                    className="space-y-3"
                  >
                    {/* Date heading */}
                    <div className="sticky top-0 z-10 -mx-1 bg-gray-50 px-1 py-3 dark:bg-gray-900">
                      <h2 className="text-sm font-bold tracking-wide text-indigo-600 dark:text-indigo-400">
                        {getDateGroupLabel(dateKey)}
                      </h2>
              
                      {dateKey !== "unknown" && (
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          {dateKey}
                        </p>
                      )}
                    </div>
              
                    {dateMatches.map((match) => {
                      const homeTeam = getTeamName(
                        match.home_team
                      );
              
                      const awayTeam = getTeamName(
                        match.away_team
                      );
              
                      const competitionName =
                        getCompetitionName(
                          match.competition
                        );
              
                      return (
                        <AppLink
                          key={match.id}
                          href={`/challenges/football/create?match=${match.id}`}
                          className="block rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-700"
                        >
                          <div className="flex items-center justify-between gap-4">
                            <div className="min-w-0 flex-1">
                              {/* Competition */}
                              <p className="mb-3 truncate text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                                {competitionName}
                              </p>
              
                              <p className="truncate text-base font-bold text-gray-900 dark:text-white">
                                {homeTeam}
                              </p>
              
                              <p className="my-1 text-xs font-medium text-gray-400">
                                VS
                              </p>
              
                              <p className="truncate text-base font-bold text-gray-900 dark:text-white">
                                {awayTeam}
                              </p>
                            </div>
              
                            <div className="shrink-0 text-right">
                              <p className="text-lg font-bold text-gray-900 dark:text-white">
                                {formatKickoff(
                                  match.kickoff_at
                                )}
                              </p>
              
                              <span className="mt-1 inline-flex text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                                Predict & Stake →
                              </span>
                            </div>
                          </div>
                        </AppLink>
                      );
                    })}
                  </section>
                )
              )}


              {/* Infinite-scroll trigger */}

              {hasMore && (
                <div
                  ref={loadMoreRef}
                  className="flex min-h-20 items-center justify-center"
                >
                  {loadingMore && (
                    <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">

                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-indigo-600" />

                      Loading more matches...

                    </div>
                  )}
                </div>
              )}


              {!hasMore && (
                <div className="py-6 text-center text-xs text-gray-400">
                  You have reached the end of the available matches.
                </div>
              )}

            </div>
          )}

      </div>
  
      <FootballInstructionsModal
        open={instructionsOpen}
        onClose={() => setInstructionsOpen(false)}
      />

    </main>
  );
}