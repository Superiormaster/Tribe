"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  Goal,
  RefreshCw,
  Trophy,
  Users,
} from "lucide-react";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";
import PlayerCard from "@/components/sports/PlayerCard";

import { useCompetitionLeaderboards } from "@/hooks/sports/useCompetitionLeaderboards";

import type {
  LeaderboardCompetition,
  TopAssist,
  TopScorer,
} from "@/utils/sports/types/sports";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

type LeaderboardTab = "scorers" | "assists";

export default function TopScorersPage() {
  const [competitions, setCompetitions] =
    useState<LeaderboardCompetition[]>([]);

  const [competitionId, setCompetitionId] =
    useState("");

  const [season, setSeason] =
    useState("");

  const [activeTab, setActiveTab] =
    useState<LeaderboardTab>("scorers");

  const [competitionsLoading, setCompetitionsLoading] =
    useState(true);

  const [competitionsError, setCompetitionsError] =
    useState<string | null>(null);

  const {
    competition,
    availableSeasons,
    selectedSeason,
    scorers,
    assists,
    loading,
    error,
    refetch,
  } = useCompetitionLeaderboards({
    competitionId,
    season: season || undefined,
    enabled: Boolean(competitionId),
  });

  // --------------------------------------------------
  // LOAD COMPETITIONS
  // --------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function fetchCompetitions() {
      setCompetitionsLoading(true);
      setCompetitionsError(null);

      try {
        const response = await fetch(
          `${API_URL}/api/sports/competitions/`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch competitions (${response.status}).`
          );
        }

        const data = await response.json();

        const rows = Array.isArray(data)
          ? data
          : data.results ??
            data.competitions ??
            [];

        if (!Array.isArray(rows)) {
          throw new Error(
            "Invalid competitions response."
          );
        }

        const activeCompetitions =
          rows.filter(
            (item: LeaderboardCompetition & {
              is_active?: boolean;
            }) =>
              item.provider_id &&
              item.name &&
              item.is_active !== false
          );

        if (cancelled) return;

        setCompetitions(activeCompetitions);

        if (activeCompetitions.length > 0) {
          setCompetitionId(
            String(activeCompetitions[0].provider_id)
          );
        }

      } catch (err) {
        if (cancelled) return;

        setCompetitionsError(
          err instanceof Error
            ? err.message
            : "Failed to load competitions."
        );

      } finally {
        if (!cancelled) {
          setCompetitionsLoading(false);
        }
      }
    }

    fetchCompetitions();

    return () => {
      cancelled = true;
    };
  }, []);

  // --------------------------------------------------
  // COMPETITION CHANGE
  // --------------------------------------------------

  function handleCompetitionChange(
    value: string
  ) {
    setCompetitionId(value);
    setSeason("");
    setActiveTab("scorers");
  }

  // --------------------------------------------------
  // SEASON CHANGE
  // --------------------------------------------------

  function handleSeasonChange(
    value: string
  ) {
    setSeason(value);
    setActiveTab("scorers");
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">

      <SportsHeader
        title="Top Scorers"
        subtitle="Leading goalscorers and assist providers across competitions"
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">

        <div className="flex gap-8">

          <SportsSidebar />

          <section className="min-w-0 flex-1">

            <div className="mx-auto max-w-5xl">

              {/* PAGE HEADING */}

              <div className="mb-6 flex items-center gap-3">

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400">
                  <Trophy className="h-5 w-5" />
                </div>

                <div>
                  <h1 className="text-xl font-extrabold text-gray-900 dark:text-white sm:text-2xl">
                    Player Leaderboards
                  </h1>

                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Discover the leading scorers and assist providers.
                  </p>
                </div>

              </div>

              <div className="mb-6">
                <SportsAd />
              </div>

              {/* FILTERS */}

              <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">

                <div className="grid gap-4 sm:grid-cols-2">

                  {/* COMPETITION */}

                  <div>
                    <label
                      htmlFor="competition"
                      className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300"
                    >
                      Competition
                    </label>

                    <select
                      id="competition"
                      value={competitionId}
                      onChange={(event) =>
                        handleCompetitionChange(
                          event.target.value
                        )
                      }
                      disabled={
                        competitionsLoading ||
                        competitions.length === 0
                      }
                      className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 text-sm font-medium text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    >
                      <option value="">
                        Select competition
                      </option>

                      {competitions.map((item) => (
                        <option
                          key={item.id}
                          value={item.provider_id}
                        >
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* SEASON */}

                  <div>
                    <label
                      htmlFor="season"
                      className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300"
                    >
                      Season
                    </label>

                    <select
                      id="season"
                      value={season}
                      onChange={(event) =>
                        handleSeasonChange(
                          event.target.value
                        )
                      }
                      disabled={
                        loading ||
                        availableSeasons.length === 0
                      }
                      className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 text-sm font-medium text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    >
                      <option value="">
                        Select season
                      </option>

                      {availableSeasons.map((item) => (
                        <option
                          key={item.id}
                          value={item.season}
                        >
                          {item.name}
                          {item.is_current
                            ? " (Current)"
                            : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                </div>

                {competition && (
                  <div className="mt-4 flex items-center gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">

                    {competition.logo_url && (
                      <img
                        src={competition.logo_url}
                        alt={competition.name}
                        className="h-8 w-8 object-contain"
                      />
                    )}

                    <div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">
                        {competition.name}
                      </p>

                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {selectedSeason?.name ??
                          "Choose a season"}
                      </p>
                    </div>

                  </div>
                )}

              </div>

              {/* COMPETITION ERRORS */}

              {competitionsError && (
                <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
                  <p className="text-sm text-red-700 dark:text-red-400">
                    {competitionsError}
                  </p>
                </div>
              )}

              {/* LOADING */}

              {(competitionsLoading || loading) && (
                <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
                  <div className="space-y-3">
                    {Array.from({ length: 6 }).map(
                      (_, index) => (
                        <div
                          key={index}
                          className="h-20 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800"
                        />
                      )
                    )}
                  </div>
                </div>
              )}

              {/* LEADERBOARD ERROR */}

              {!loading && error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-6 dark:border-red-900/50 dark:bg-red-950/30">

                  <p className="text-sm font-medium text-red-700 dark:text-red-400">
                    {error}
                  </p>

                  <button
                    type="button"
                    onClick={refetch}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Try again
                  </button>

                </div>
              )}

              {/* NO SEASONS */}

              {!loading &&
                !error &&
                competitionId &&
                availableSeasons.length === 0 && (
                  <div className="rounded-xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">

                    <Trophy className="mx-auto h-8 w-8 text-gray-400" />

                    <h2 className="mt-3 text-lg font-bold text-gray-900 dark:text-white">
                      No leaderboard seasons available
                    </h2>

                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                      There are currently no synchronized leaderboard records for this competition.
                    </p>

                  </div>
                )}

              {/* SELECT SEASON */}

              {!loading &&
                !error &&
                availableSeasons.length > 0 &&
                !season && (
                  <div className="rounded-xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">

                    <Goal className="mx-auto h-8 w-8 text-indigo-500" />

                    <h2 className="mt-3 text-lg font-bold text-gray-900 dark:text-white">
                      Select a season
                    </h2>

                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                      Choose a season above to view its top scorers and assist providers.
                    </p>

                  </div>
                )}

              {/* LEADERBOARD TABS */}

              {!loading && !error && season && (
                <div className="space-y-6">
              
                  {/* TAB SELECTOR */}
              
                  <div className="grid grid-cols-2 gap-3">
              
                    <button
                      type="button"
                      onClick={() => setActiveTab("scorers")}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-4 text-sm font-bold transition ${
                        activeTab === "scorers"
                          ? "border-indigo-600 bg-indigo-600 text-white shadow-md"
                          : "border-gray-200 bg-white text-gray-600 hover:border-indigo-300 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                      }`}
                    >
                      <Goal className="h-5 w-5" />
              
                      Top Scorers
              
                      <span className={`rounded-full px-2 py-0.5 text-xs ${
                        activeTab === "scorers"
                          ? "bg-white/20 text-white"
                          : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                      }`}>
                        {scorers.length}
                      </span>
                    </button>
              
                    <button
                      type="button"
                      onClick={() => setActiveTab("assists")}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-4 text-sm font-bold transition ${
                        activeTab === "assists"
                          ? "border-indigo-600 bg-indigo-600 text-white shadow-md"
                          : "border-gray-200 bg-white text-gray-600 hover:border-indigo-300 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                      }`}
                    >
                      <Users className="h-5 w-5" />
              
                      Top Assists
              
                      <span className={`rounded-full px-2 py-0.5 text-xs ${
                        activeTab === "assists"
                          ? "bg-white/20 text-white"
                          : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                      }`}>
                        {assists.length}
                      </span>
                    </button>
              
                  </div>
              
                  {/* TOP SCORERS TAB */}
              
                  {activeTab === "scorers" && (
                    <LeaderboardSection
                      title="Leading Goalscorers"
                      icon="goals"
                      emptyMessage="No scoring statistics are available for this season."
                    >
                      {scorers.map((item, index) => (
                        <div
                          key={item.id}
                          className="relative"
                        >
                          <div className="absolute left-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                            {item.rank || index + 1}
                          </div>
              
                          <PlayerCard
                            player={item.player}
                            stats={{
                              goals: item.goals,
                              assists: item.assists,
                              appearances: item.appearances,
                              rating: item.rating,
                            }}
                          />
              
                          <div className="absolute bottom-3 left-12 right-4 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                            {item.team.logo_url && (
                              <img
                                src={item.team.logo_url}
                                alt=""
                                className="h-4 w-4 object-contain"
                              />
                            )}
              
                            <span>{item.team.name}</span>
                            <span>· {item.assists} assists</span>
                          </div>
                        </div>
                      ))}
                    </LeaderboardSection>
                  )}
              
                  {/* TOP ASSISTS TAB */}
              
                  {activeTab === "assists" && (
                    <LeaderboardSection
                      title="Leading Assist Providers"
                      icon="assists"
                      emptyMessage="No assist statistics are available for this season."
                    >
                      {assists.map((item, index) => (
                        <div
                          key={item.id}
                          className="relative"
                        >
                          <div className="absolute left-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                            {index + 1}
                          </div>
              
                          <PlayerCard
                            player={item.player}
                            stats={{
                              goals: item.goals,
                              assists: item.assists,
                              appearances: item.appearances,
                              rating: item.rating,
                            }}
                          />
              
                          <div className="absolute bottom-3 left-12 right-4 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                            {item.team.logo_url && (
                              <img
                                src={item.team.logo_url}
                                alt=""
                                className="h-4 w-4 object-contain"
                              />
                            )}
              
                            <span>{item.team.name}</span>
                            <span>· {item.goals} goals</span>
                          </div>
                        </div>
                      ))}
                    </LeaderboardSection>
                  )}
              
                  <SportsAd />
              
                </div>
              )}

              <div className="my-8">
                <SportsAd />
              </div>

            </div>

          </section>

        </div>

      </main>

    </div>
  );
}

// --------------------------------------------------
// REUSABLE LEADERBOARD SECTION
// --------------------------------------------------

function LeaderboardSection({
  title,
  icon,
  emptyMessage,
  children,
}: {
  title: string;
  icon: "goals" | "assists";
  emptyMessage: string;
  children: React.ReactNode;
}) {
  const hasChildren =
    Array.isArray(children)
      ? children.length > 0
      : Boolean(children);

  return (
    <section className="mb-8">

      <div className="mb-4 flex items-center gap-2">

        {icon === "goals" ? (
          <Goal className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
        ) : (
          <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
        )}

        <h2 className="text-base font-extrabold text-gray-900 dark:text-white">
          {title}
        </h2>

      </div>

      {hasChildren ? (
        <div className="space-y-3">
          {children}
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white p-6 text-center dark:border-gray-800 dark:bg-gray-900">

          <p className="text-sm text-gray-500 dark:text-gray-400">
            {emptyMessage}
          </p>

        </div>
      )}

    </section>
  );
}