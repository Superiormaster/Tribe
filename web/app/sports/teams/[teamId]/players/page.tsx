"use client";

import AppLink from "@/components/AppLink";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Shield,
  Users,
  UserRound,
} from "lucide-react";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";

import TeamHeader from "@/components/sports/TeamHeader";

import { useTeam } from "@/hooks/sports/useTeam";
import { useTeamMatches } from "@/hooks/sports/useTeamMatches";

interface TeamPlayersPageProps {
  params: {
    teamId: string;
  };
}

interface TeamPlayer {
  id: number;
  player_id: number;
  name: string;
  photo_url: string | null;
  nationality: string | null;
  age: number | null;
  injured: boolean;
  player_position: string | null;
  position: string | null;
  shirt_number: number | null;
  is_current: boolean;
  season_name: number | null;
}

interface PaginatedPlayers {
  count: number;
  next: string | null;
  previous: string | null;
  results: TeamPlayer[];
}

type PositionFilter =
  | "All"
  | "Goalkeepers"
  | "Defenders"
  | "Midfielders"
  | "Forwards";

const PAGE_SIZE = 20;

const POSITIONS: PositionFilter[] = [
  "All",
  "Goalkeepers",
  "Defenders",
  "Midfielders",
  "Forwards",
];

export default function TeamPlayersPage({
  params,
}: TeamPlayersPageProps) {
  const {
    team,
    loading: teamLoading,
    error: teamError,
    refetch: refetchTeam,
  } = useTeam({
    teamId: params.teamId,
  });
  
  const {
    matches,
  } = useTeamMatches({
    teamId: params.teamId,
  });

  const [players, setPlayers] = useState<TeamPlayer[]>([]);

  const [count, setCount] = useState(0);

  const [page, setPage] = useState(1);

  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState("");

  const [search, setSearch] = useState("");

  const [position, setPosition] =
    useState<PositionFilter>("All");

  const [playersLoading, setPlayersLoading] =
    useState(true);

  const [playersError, setPlayersError] =
    useState("");

  const [refreshing, setRefreshing] =
    useState(false);

  const normalizePosition = useCallback(
    (value: string | null | undefined): PositionFilter => {
      const normalized = String(value ?? "")
        .trim()
        .toLowerCase();

      if (
        normalized.includes("goalkeeper") ||
        normalized === "gk"
      ) {
        return "Goalkeepers";
      }

      if (
        normalized.includes("defender") ||
        normalized === "def"
      ) {
        return "Defenders";
      }

      if (
        normalized.includes("midfielder") ||
        normalized === "mid"
      ) {
        return "Midfielders";
      }

      if (
        normalized.includes("forward") ||
        normalized.includes("attacker") ||
        normalized === "fw" ||
        normalized === "att"
      ) {
        return "Forwards";
      }

      return "All";
    },
    []
  );
  
  const matchCountry = useMemo(() => {
    for (const match of matches) {
      const country =
        match.competition?.country ??
        match.competition_country ??
        match.competition?.country_data;
  
      if (country?.name || country?.flag_url) {
        return country;
      }
    }
  
    return null;
  }, [matches]);
  
  const teamCountry = useMemo(() => {
    const country = team?.country;
  
    return {
      name: country?.name ?? matchCountry?.name ?? null,
      flag_url:
        country?.flag_url ??
        matchCountry?.flag_url ??
        null,
    };
  }, [team, matchCountry]);

  const fetchPlayers = useCallback(
    async (signal?: AbortSignal) => {
      if (!params.teamId) return;

      setPlayersLoading(true);
      setPlayersError("");

      try {
        const query = new URLSearchParams({
          page: String(page),
          page_size: String(PAGE_SIZE),
        });

        if (search) {
          query.set("search", search);
        }

        if (position !== "All") {
          query.set(
            "position",
            position === "Goalkeepers"
              ? "Goalkeeper"
              : position.slice(0, -1)
          );
        }

        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL;

        if (!apiUrl) {
          throw new Error(
            "API URL is not configured."
          );
        }

        const response = await fetch(
          `${apiUrl}/api/sports/teams/${params.teamId}/players/?${query.toString()}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            credentials: "include",
            signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "Team not found."
              : "Unable to retrieve team players."
          );
        }

        const result: PaginatedPlayers =
          await response.json();

        setPlayers(result.results ?? []);

        setCount(result.count ?? 0);

        setTotalPages(
          Math.max(
            1,
            Math.ceil(
              (result.count ?? 0) / PAGE_SIZE
            )
          )
        );
      } catch (error) {
        if (
          error instanceof DOMException &&
          error.name === "AbortError"
        ) {
          return;
        }

        setPlayersError(
          error instanceof Error
            ? error.message
            : "Something went wrong."
        );
      } finally {
        setPlayersLoading(false);
        setRefreshing(false);
      }
    },
    [
      params.teamId,
      page,
      search,
      position,
    ]
  );

  useEffect(() => {
    const controller = new AbortController();

    fetchPlayers(controller.signal);

    return () => controller.abort();
  }, [fetchPlayers]);

  const handleSearch = (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setPage(1);

    setSearch(searchInput.trim());
  };

  const handlePositionChange = (
    value: PositionFilter
  ) => {
    setPosition(value);
    setPage(1);
  };

  const handleRefresh = async () => {
    setRefreshing(true);

    await Promise.all([
      refetchTeam?.(),
      fetchPlayers(),
    ]);
  };

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];

    const start = Math.max(1, page - 2);

    const end = Math.min(
      totalPages,
      page + 2
    );

    for (let index = start; index <= end; index++) {
      pages.push(index);
    }

    return pages;
  }, [page, totalPages]);

  if (teamLoading && !team) {
    return <LoadingState />;
  }

  if (teamError) {
    return (
      <MessageState
        title="Unable to load team"
        message="We couldn't retrieve the team information."
        onRetry={() => refetchTeam?.()}
      />
    );
  }

  if (!team) {
    return (
      <MessageState
        title="Team not found"
        message="We couldn't find the requested team."
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title={`${team.name ?? "Team"} Squad`}
        subtitle="Players, positions and squad information"
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex gap-8">
          <SportsSidebar />

          <section className="min-w-0 flex-1">
            {/* Navigation */}
            <div className="mb-5 flex items-center justify-between">
              <AppLink
                href={`/sports/teams/${params.teamId}`}
                className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 transition hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to team
              </AppLink>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing || playersLoading}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-500 transition hover:border-indigo-600 hover:text-indigo-600 disabled:opacity-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    refreshing
                      ? "animate-spin"
                      : ""
                  }`}
                />
                Refresh
              </button>
            </div>

            {/* Team information */}
            <TeamHeader
              team={team}
              teamId={params.teamId}
              country={teamCountry}
            />

            <div className="my-6">
              <SportsAd />
            </div>

            {/* Squad heading */}
            <div className="mb-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400">
                  <Users className="h-5 w-5" />
                </div>

                <div>
                  <h1 className="text-xl font-extrabold text-gray-900 dark:text-white">
                    First team squad
                  </h1>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {count} registered players
                  </p>
                </div>
              </div>
            </div>

            {/* Squad summary */}
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <SquadSummary
                label="Total players"
                value={count}
              />

              <SquadSummary
                label="Goalkeepers"
                value={0}
              />

              <SquadSummary
                label="Defenders"
                value={0}
              />

              <SquadSummary
                label="Midfielders"
                value={0}
              />
            </div>

            {/* Search */}
            <form
              onSubmit={handleSearch}
              className="mb-5"
            >
              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                  <input
                    type="search"
                    value={searchInput}
                    onChange={(event) =>
                      setSearchInput(event.target.value)
                    }
                    placeholder="Search players or nationality..."
                    className="h-12 w-full rounded-xl border border-gray-200 bg-white pl-11 pr-4 text-sm font-medium text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-700"
                >
                  <Search className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    Search
                  </span>
                </button>
              </div>
            </form>

            {/* Position filters */}
            <div className="mb-6 overflow-x-auto">
              <div className="flex min-w-max gap-2">
                {POSITIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      handlePositionChange(item)
                    }
                    className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      position === item
                        ? "bg-indigo-600 text-white"
                        : "border border-gray-200 bg-white text-gray-500 hover:border-indigo-600 hover:text-indigo-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Players */}
            {playersLoading ? (
              <PlayersLoading />
            ) : playersError ? (
              <MessageState
                title="Unable to load squad"
                message={playersError}
                onRetry={() => fetchPlayers()}
              />
            ) : players.length === 0 ? (
              <EmptyState
                filtered={Boolean(search || position !== "All")}
              />
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Showing {players.length} of {count} players
                  </p>

                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    Page {page} of {totalPages}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {players.map((player, index) => {
                    const isEveryFourthPlayer = (index + 1) % 4 === 0;
                    const isNotLastPlayer = index + 1 < players.length;
                
                    return (
                      <React.Fragment key={`player-item-${player.id}`}>
                        <PlayerCard player={player} />
                
                        {isEveryFourthPlayer && isNotLastPlayer && (
                          <div className="col-span-full">
                            <SportsAd />
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() =>
                        setPage((current) =>
                          Math.max(1, current - 1)
                        )
                      }
                      className="inline-flex h-10 items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </button>

                    {pageNumbers.map((number) => (
                      <button
                        key={number}
                        type="button"
                        onClick={() => setPage(number)}
                        className={`h-10 min-w-10 rounded-xl px-3 text-xs font-bold transition ${
                          page === number
                            ? "bg-indigo-600 text-white"
                            : "border border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                        }`}
                      >
                        {number}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() =>
                        setPage((current) =>
                          Math.min(
                            totalPages,
                            current + 1
                          )
                        )
                      }
                      className="inline-flex h-10 items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </>
            )}

            <div className="mt-8">
              <SportsAd />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function PlayerCard({
  player,
}: {
  player: TeamPlayer;
}) {
  const position =
    player.position ||
    player.player_position ||
    "Position unavailable";

  return (
    <AppLink
      href={`/sports/players/${player.player_id}`}
      className="group flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-800"
    >
      <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gray-100 dark:bg-gray-800">
        {player.photo_url ? (
          <img
            src={player.photo_url}
            alt={player.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <UserRound className="h-8 w-8 text-gray-400" />
        )}

        {player.shirt_number !== null && (
          <span className="absolute bottom-0 right-0 rounded-tl-lg bg-indigo-600 px-2 py-0.5 text-[10px] font-black text-white">
            {player.shirt_number}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-extrabold text-gray-900 transition group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
          {player.name}
        </h3>

        <p className="mt-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
          {position}
        </p>

        <p className="mt-1 truncate text-[11px] text-gray-500 dark:text-gray-400">
          {player.nationality || "Nationality unavailable"}
        </p>
      </div>
    </AppLink>
  );
}

function SquadSummary({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
        {label}
      </p>

      <p className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
        {value}
      </p>
    </div>
  );
}

function PlayersLoading() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-gray-200 dark:bg-gray-800" />

            <div className="flex-1 space-y-3">
              <div className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-3 w-20 rounded bg-gray-100 dark:bg-gray-800" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({
  filtered,
}: {
  filtered: boolean;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white px-5 py-14 text-center dark:border-gray-800 dark:bg-gray-900">
      <Shield className="mx-auto h-9 w-9 text-gray-300 dark:text-gray-700" />

      <h2 className="mt-4 text-base font-extrabold text-gray-900 dark:text-white">
        {filtered
          ? "No players found"
          : "No squad available"}
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
        {filtered
          ? "Try another search or position filter."
          : "Player information is not available for this team yet."}
      </p>
    </div>
  );
}

function MessageState({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Team squad"
        subtitle="Player information"
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
          <Users className="mx-auto h-9 w-9 text-gray-400" />

          <h1 className="mt-4 text-lg font-extrabold text-gray-900 dark:text-white">
            {title}
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            {message}
          </p>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </button>
          )}

          <AppLink
            href="/sports"
            className="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white"
          >
            Back to sports
          </AppLink>
        </div>
      </main>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Team squad"
        subtitle="Loading players..."
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex gap-8">
          <SportsSidebar />

          <section className="min-w-0 flex-1 animate-pulse space-y-5">
            <div className="h-32 rounded-3xl bg-gray-200 dark:bg-gray-800" />

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-20 rounded-2xl bg-gray-200 dark:bg-gray-800"
                />
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="h-24 rounded-2xl bg-gray-200 dark:bg-gray-800"
                />
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}