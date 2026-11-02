"use client";

import { useEffect, useMemo, useState } from "react";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";
import LeagueTable from "@/components/sports/LeagueTable";

import { useCompetitions } from "@/hooks/sports/useCompetitions";
import { useStandings } from "@/hooks/sports/useStandings";
import { useCompetitionSeasons } from "@/hooks/sports/useCompetitionSeasons";

export default function SportsStandingsPage() {
const {
competitions,
loading: competitionsLoading,
error: competitionsError,
refetch: refetchCompetitions,
} = useCompetitions();

const [competitionId, setCompetitionId] =
useState<string>("");

const [selectedSeason, setSelectedSeason] =
  useState<string>("");

/*

* Select the first available competition
* when competitions finish loading.
  */
  useEffect(() => {
  if (
  !competitionId &&
  competitions.length > 0
  ) {
  setCompetitionId(
  String(competitions[0].id)
  );
  }
  }, [competitions, competitionId]);

const {
  seasons,
  loading: seasonsLoading,
  error: seasonsError,
  refetch: refetchSeasons,
} = useCompetitionSeasons(competitionId);

useEffect(() => {
  if (seasons.length === 0) {
    setSelectedSeason("");
    return;
  }

  const currentSeason = seasons.find(
    (item) => item.is_current
  );

  setSelectedSeason(
    String(
      currentSeason?.season ?? seasons[0].season
    )
  );
}, [seasons]);

const {
  standings,
  competition,
  season,
  loading: standingsLoading,
  error: standingsError,
  refetch: refetchStandings,
} = useStandings({
  competitionId,
  season: selectedSeason,
  enabled: Boolean(competitionId && selectedSeason),
});

const selectedCompetition = useMemo(
() =>
competitions.find(
(item) =>
String(item.id) === competitionId
) ?? null,
[competitions, competitionId]
);

const handleCompetitionChange = (
value: string
) => {
setCompetitionId(value);
};

const handleRetry = async () => {
if (competitions.length === 0) {
await refetchCompetitions();
return;
}

await refetchStandings();

};

const loading =
competitionsLoading || standingsLoading;

return (
<div className="min-h-screen bg-gray-50 dark:bg-gray-950">
<SportsHeader />
<SportsMobileNav />

  <div className="mx-auto flex w-full max-w-7xl">
    <SportsSidebar />

    <main className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Standings
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Check league tables and competition rankings.
          </p>
        </div>

        <SportsAd />

        {competitionsLoading && (
          <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="h-5 w-40 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
            <div className="mt-3 h-10 w-full animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800" />
          </div>
        )}

        {!competitionsLoading &&
          competitionsError && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
              <p className="text-sm font-medium text-red-700 dark:text-red-400">
                {competitionsError}
              </p>

              <button
                type="button"
                onClick={handleRetry}
                className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Try again
              </button>
            </div>
          )}

        {!competitionsLoading &&
          !competitionsError &&
          competitions.length === 0 && (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                No competitions available
              </h2>

              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                There are currently no competitions
                available for standings.
              </p>

              <button
                type="button"
                onClick={refetchCompetitions}
                className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Refresh
              </button>
            </div>
          )}

        {competitions.length > 0 && (
          <>
            <section className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <label
                htmlFor="competition"
                className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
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
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              >
                {competitions.map((item) => (
                  <option
                    key={String(item.id)}
                    value={String(item.id)}
                  >
                    {item.name}
                  </option>
                ))}
              </select>
            </section>
    
            <section className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <label
                htmlFor="season"
                className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Season
              </label>
            
              <select
                id="season"
                value={selectedSeason}
                onChange={(event) =>
                  setSelectedSeason(event.target.value)
                }
                disabled={seasonsLoading || seasons.length === 0}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              >
                {seasonsLoading && (
                  <option value="">Loading seasons...</option>
                )}
            
                {!seasonsLoading && seasons.length === 0 && (
                  <option value="">No seasons available</option>
                )}
            
                {seasons.map((item) => (
                  <option
                    key={item.season}
                    value={String(item.season)}
                  >
                    {item.season}
                    {item.is_current ? " (Current)" : ""}
                  </option>
                ))}
              </select>
            
              {seasonsError && (
                <div className="mt-2 flex items-center justify-between gap-3">
                  <p className="text-xs text-red-600 dark:text-red-400">
                    {seasonsError}
                  </p>
            
                  <button
                    type="button"
                    onClick={refetchSeasons}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                  >
                    Retry
                  </button>
                </div>
              )}
            </section>

            {standingsError && (
              <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
                <p className="text-sm font-medium text-red-700 dark:text-red-400">
                  {standingsError}
                </p>

                <button
                  type="button"
                  onClick={refetchStandings}
                  className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                >
                  Try again
                </button>
              </div>
            )}

            {selectedCompetition && (
              <section className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <div className="flex items-center gap-3">
                  {"logo" in selectedCompetition &&
                    selectedCompetition.logo && (
                      <img
                        src={selectedCompetition.logo}
                        alt=""
                        className="h-12 w-12 object-contain"
                      />
                    )}

                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {competition?.name ??
                        selectedCompetition.name}
                    </h2>

                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {season
                        ? `Season ${season}`
                        : "Current standings"}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {standingsLoading ? (
              <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
                <div className="h-6 w-48 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

                <div className="mt-5 space-y-3">
                  {Array.from({ length: 8 }).map(
                    (_, index) => (
                      <div
                        key={index}
                        className="h-12 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800"
                      />
                    )
                  )}
                </div>
              </div>
            ) : standings.length > 0 ? (
              <LeagueTable standings={standings} limit={0} showViewAll={false} />
            ) : (
              !standingsError && (
                <div className="rounded-xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    No standings available
                  </h2>

                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    No table data is currently available
                    for this competition.
                  </p>
                </div>
              )
            )}
          </>
        )}

        <div className="mt-8">
          <SportsAd />
        </div>
      </div>
    </main>
  </div>
</div>

);
}