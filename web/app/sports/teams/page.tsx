"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import AppLink from '@/components/AppLink';
import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Shield,
  Trophy,
  Users,
} from "lucide-react";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsSidebar from "@/components/sports/SportsSidebar";

import { useTeams } from "@/hooks/sports/useTeams";

type Team = {
  id: string | number;
  provider_id?: string | number;
  name?: string;
  short_name?: string;
  shortName?: string;
  logo_url?: string;
  image?: string;
  crest?: string;
  competition?: {
    id?: string | number;
    name?: string;
  };
  league?: {
    id?: string | number;
    name?: string;
  };
};

export default function TeamsPage() {
  const [search, setSearch] = useState("");

  const {
    teams,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    refetch,
  } = useTeams({
    search,
  });

  const teamList = teams ?? [];

  const filteredTeams = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return teamList;
    }

    return teamList.filter((team) => {
      const name =
        team.name ??
        team.short_name ??
        team.shortName ??
        "";

      const competition =
        team.competition?.name ??
        team.league?.name ??
        "";

      return (
        name.toLowerCase().includes(query) ||
        competition.toLowerCase().includes(query)
      );
    });
  }, [teamList, search]);
  
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const loadingMoreRef = useRef(false);
  
  useEffect(() => {
    loadingMoreRef.current = loadingMore;
  }, [loadingMore]);
  
  useEffect(() => {
    const element = loadMoreRef.current;
  
    if (
      !element ||
      !hasMore ||
      loading ||
      loadingMore
    ) {
      return;
    }
  
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          !loadingMoreRef.current
        ) {
          loadingMoreRef.current = true;
          void loadMore();
        }
      },
      {
        root: null,
        rootMargin: "400px",
        threshold: 0,
      }
    );
  
    observer.observe(element);
  
    return () => {
      observer.disconnect();
    };
  }, [
    hasMore,
    loading,
    loadingMore,
    loadMore,
    teams.length,
  ]);
  
  const teamsWithAds = useMemo(() => {
    const items: React.ReactNode[] = [];
  
    filteredTeams.forEach((team, index) => {
      items.push(
        <TeamCard
          key={`team-${team.id}`}
          team={team}
        />
      );
  
      const isEveryFourthTeam =
        (index + 1) % 4 === 0;
  
      const hasMoreTeams =
        index + 1 < filteredTeams.length;
  
      if (isEveryFourthTeam && hasMoreTeams) {
        items.push(
          <div
            key={`team-ad-${index + 1}`}
            className="col-span-full"
          >
            <SportsAd />
          </div>
        );
      }
    });
  
    return items;
  }, [filteredTeams]);

  const handleRefresh = () => {
    refetch?.();
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Teams"
        subtitle="Explore teams, fixtures, results and standings"
      />
  
      <SportsMobileNav />

      <div className="mx-auto w-full max-w-7xl px-4">
        <div className="mb-6">
          <SportsSidebar />
        </div>

        <main className="min-w-0">
          {/* Top navigation */}
          <div className="mb-5 flex items-center justify-between gap-3">
            <AppLink
              href="/sports"
              className="flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
            >
              <ArrowLeft size={15} />

              <span>
                Sports
              </span>
            </AppLink>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="flex h-9 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-500 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800"
            >
              <RefreshCw
                size={14}
                className={
                  loading
                    ? "animate-spin"
                    : ""
                }
              />

              Refresh
            </button>
          </div>

          {/* Page heading */}
          <div className="mb-6 rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/30">
                  <Users
                    size={21}
                    className="text-indigo-600 dark:text-indigo-400"
                  />
                </div>

                <h1 className="text-2xl font-black text-gray-900 dark:text-white">
                  Teams
                </h1>

                <p className="mt-1 max-w-xl text-sm text-gray-500 dark:text-gray-400">
                  Browse teams and explore their matches,
                  recent results, players and league standings.
                </p>
              </div>

              <div className="text-left md:text-right">
                <p className="text-2xl font-black text-gray-900 dark:text-white">
                  {teamList.length}
                </p>

                <p className="text-xs font-semibold text-gray-400">
                  Teams available
                </p>
              </div>
            </div>
          </div>

          {/* Ad */}
          <div className="mb-6">
            <SportsAd />
          </div>

          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search teams..."
                className="h-12 w-full rounded-2xl border border-gray-200 bg-white pl-11 pr-4 text-sm font-medium text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              />
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <TeamsLoading />
          )}

          {/* Error */}
          {!loading && error && (
            <TeamsError
              onRetry={handleRefresh}
            />
          )}

          {/* Empty */}
          {!loading &&
            !error &&
            filteredTeams.length === 0 && (
              <TeamsEmpty
                searched={Boolean(search.trim())}
              />
            )}

          {/* Teams */}
          {!loading &&
            !error &&
            filteredTeams.length > 0 && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {teamsWithAds}
                </div>
          
                {/* Infinite scroll trigger */}
                {hasMore && (
                  <div
                    ref={loadMoreRef}
                    className="flex min-h-16 items-center justify-center py-6"
                  >
                    {loadingMore && (
                      <div className="flex items-center gap-2 text-sm font-medium text-gray-500 dark:text-gray-400">
                        <RefreshCw className="h-5 w-5 animate-spin" />
                        Loading more teams...
                      </div>
                    )}
                  </div>
                )}
          
                {/* Additional page error */}
                {error && (
                  <div className="mt-6 text-center">
                    <p className="mb-3 text-sm text-red-500">
                      Unable to load more teams.
                    </p>
          
                    <button
                      type="button"
                      onClick={() => loadMore()}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                    >
                      Try again
                    </button>
                  </div>
                )}
          
                {!hasMore && (
                  <p className="py-8 text-center text-xs text-gray-400 dark:text-gray-500">
                    You've reached the end of the teams.
                  </p>
                )}
              </>
            )}

          {/* Bottom ad */}
          <div className="mt-8">
            <SportsAd />
          </div>
        </main>
      </div>
    </div>
  );
}

function TeamCard({
  team,
}: {
  team: Team;
}) {
  const logo =
    team.logo_url ??
    team.image ??
    team.crest;

  const name =
    team.name ??
    team.short_name ??
    team.shortName ??
    "Team";

  const competition =
    team.competition?.name ??
    team.league?.name;

  return (
    <AppLink
      href={`/sports/teams/${team.provider_id}`}
      className="group rounded-2xl border border-gray-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900"
    >
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gray-50 dark:bg-gray-800">
          {logo ? (
            <img
              src={logo}
              alt={name}
              className="h-10 w-10 object-contain"
            />
          ) : (
            <Shield
              size={25}
              className="text-gray-400"
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-black text-gray-900 dark:text-white">
            {name}
          </h2>

          {competition && (
            <div className="mt-1 flex items-center gap-1.5">
              <Trophy
                size={12}
                className="shrink-0 text-gray-400"
              />

              <p className="truncate text-xs font-semibold text-gray-500 dark:text-gray-400">
                {competition}
              </p>
            </div>
          )}
        </div>

        <ChevronRight
          size={17}
          className="shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500"
        />
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
        <span className="text-[10px] font-black uppercase tracking-wide text-gray-400">
          Team profile
        </span>

        <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400">
          View team
        </span>
      </div>
    </AppLink>
  );
}

function TeamsLoading() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 9 }).map(
        (_, index) => (
          <div
            key={index}
            className="h-36 animate-pulse rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
          />
        )
      )}
    </div>
  );
}

function TeamsError({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-gray-200 bg-white px-6 py-14 text-center dark:border-gray-800 dark:bg-gray-900">
      <AlertCircle
        size={36}
        className="text-gray-400"
      />

      <h2 className="mt-4 text-lg font-black text-gray-900 dark:text-white">
        Unable to load teams
      </h2>

      <p className="mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
        We couldn't retrieve the team list right now.
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-5 flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white"
      >
        <RefreshCw size={14} />
        Try again
      </button>
    </div>
  );
}

function TeamsEmpty({
  searched,
}: {
  searched: boolean;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-gray-200 bg-white px-6 py-14 text-center dark:border-gray-800 dark:bg-gray-900">
      <Users
        size={36}
        className="text-gray-300 dark:text-gray-600"
      />

      <h2 className="mt-4 text-lg font-black text-gray-900 dark:text-white">
        {searched
          ? "No teams found"
          : "No teams available"}
      </h2>

      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        {searched
          ? "Try searching for another team."
          : "There are no teams available right now."}
      </p>
    </div>
  );
}