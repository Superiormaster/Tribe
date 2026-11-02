"use client";

import AppLink from "@/components/AppLink";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  RefreshCw,
  Search,
  Users,
  X,
  Trophy,
  CalendarDays,
} from "lucide-react";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";
import PlayerCard from "@/components/sports/PlayerCard";

import PlayerSearchModal from "@/components/sports/PlayerSearchModal";

import type {
  TeamSuggestion,
  CompetitionSuggestion,
} from "@/utils/sports/types/playerSearch";
import { usePlayers } from "@/hooks/sports/usePlayers";
import type { Player } from "@/utils/sports/types/sports";

export default function SportsPlayersPage() {
  const [search, setSearch] = useState("");
  const [draftSearch, setDraftSearch] = useState("");
  const [position, setPosition] = useState("all");

  const [searchModalOpen, setSearchModalOpen] =
    useState(false);

  const [selectedTeam, setSelectedTeam] =
    useState<TeamSuggestion | null>(null);

  const [selectedCompetition, setSelectedCompetition] =
    useState<CompetitionSuggestion | null>(null);

  const [selectedYear, setSelectedYear] =
    useState<number | null>(null);

  const {
    players,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    refetch,
  } = usePlayers({
    search,
    team: selectedTeam?.id ?? "",
    competition: selectedCompetition?.id ?? "",
    year: selectedYear ?? "",
  });

  const positions = useMemo(() => {
    const values = new Set<string>();

    players.forEach((player: any) => {
      const value =
        player.position ??
        player.position_name;

      if (value) {
        values.add(String(value));
      }
    });

    return Array.from(values).sort();
  }, [players]);

  const filteredPlayers = useMemo(() => {
    if (position === "all") {
      return players;
    }
  
    return players.filter((player) => {
      const playerPosition =
        player.position ??
        (player as any).position_name ??
        "";
  
      return (
        String(playerPosition).toLowerCase() ===
        position.toLowerCase()
      );
    });
  }, [players, position]);
  
  const playersWithAds = useMemo(() => {
    const items: ReactNode[] = [];
  
    filteredPlayers.forEach((player, index) => {
      items.push(
        <PlayerCard
          key={`player-${player.id}`}
          player={player}
        />
      );
  
      const isEveryFourthPlayer = (index + 1) % 4 === 0;
      const isNotLastPlayer = index + 1 < filteredPlayers.length;
  
      if (isEveryFourthPlayer && isNotLastPlayer) {
        items.push(
          <div
            key={`player-ad-${index + 1}`}
            className="col-span-full"
          >
            <SportsAd />
          </div>
        );
      }
    });
  
    return items;
  }, [filteredPlayers]);

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <ErrorState
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Players"
        subtitle="Explore players and player information"
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex gap-8">
          <SportsSidebar />

          <section className="min-w-0 flex-1">
            {/* Back / Refresh */}
            <div className="mb-5 flex items-center justify-between gap-3">
              <AppLink
                href="/sports"
                className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 transition hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to sports
              </AppLink>

              <button
                type="button"
                onClick={() => refetch()}
                disabled={loading}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-500 transition hover:border-indigo-600 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:border-indigo-500 dark:hover:text-indigo-400"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </button>
            </div>

            {/* Header */}
            <div className="mb-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400">
                  <Users className="h-5 w-5" />
                </div>

                <div>
                  <h1 className="text-xl font-extrabold text-gray-900 dark:text-white">
                    Players
                  </h1>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {players.length}{" "}
                    {players.length === 1
                      ? "player"
                      : "players"}{" "}
                    available
                  </p>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <SportsAd />
            </div>

            {/* Search */}
            <div className="mb-4">
              <button
                type="button"
                onClick={() => setSearchModalOpen(true)}
                className="flex h-12 w-full items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 text-left transition hover:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-600/10 dark:border-gray-800 dark:bg-gray-900"
              >
                <Search className="h-4 w-4 shrink-0 text-indigo-500" />
            
                <span
                  className={`min-w-0 flex-1 truncate text-sm ${
                    search
                      ? "text-gray-900 dark:text-white"
                      : "text-gray-400"
                  }`}
                >
                  {search ||
                    "Search players, teams, competitions..."}
                </span>
            
                <span className="rounded-lg bg-gray-100 px-2 py-1 text-[10px] font-bold text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                  Search
                </span>
              </button>
            </div>

            {/* Selected filters */}
            {(selectedTeam ||
              selectedCompetition ||
              selectedYear !== null) && (
              <div className="mb-5 flex flex-wrap gap-2">
                {selectedTeam && (
                  <FilterChip
                    label={`Team: ${selectedTeam.name}`}
                    onRemove={() => setSelectedTeam(null)}
                  />
                )}
            
                {selectedCompetition && (
                  <FilterChip
                    label={`Competition: ${
                      selectedCompetition.short_name ||
                      selectedCompetition.name
                    }`}
                    onRemove={() =>
                      setSelectedCompetition(null)
                    }
                  />
                )}
            
                {selectedYear !== null && (
                  <FilterChip
                    label={`Season: ${selectedYear}`}
                    onRemove={() => setSelectedYear(null)}
                  />
                )}
            
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTeam(null);
                    setSelectedCompetition(null);
                    setSelectedYear(null);
                  }}
                  className="px-2 text-xs font-bold text-gray-400 transition hover:text-red-500"
                >
                  Clear filters
                </button>
              </div>
            )}

            {/* Position filters */}
            {positions.length > 0 && (
              <div className="mb-6 overflow-x-auto">
                <div className="flex min-w-max gap-2">
                  <PositionButton
                    label="All"
                    active={position === "all"}
                    onClick={() =>
                      setPosition("all")
                    }
                  />

                  {positions.map((item) => (
                    <PositionButton
                      key={item}
                      label={item}
                      active={
                        position.toLowerCase() ===
                        item.toLowerCase()
                      }
                      onClick={() =>
                        setPosition(item)
                      }
                    />
                  ))}
                </div>
              </div>
            )}

            {(search || position !== "all") && (
              <p className="mb-4 text-xs font-medium text-gray-500 dark:text-gray-400">
                Showing {filteredPlayers.length}{" "}
                {filteredPlayers.length === 1
                  ? "player"
                  : "players"}
              </p>
            )}

            {/* Players */}
            {filteredPlayers.length === 0 ? (
              <EmptyState
                search={search}
                position={position}
              />
            ) : (
              <PlayersGrid players={playersWithAds} />
            )}
  
            {hasMore && filteredPlayers.length > 0 && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => void loadMore()}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-xs font-bold text-gray-700 transition hover:border-indigo-600 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-indigo-500 dark:hover:text-indigo-400"
                >
                  {loadingMore ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Loading more players...
                    </>
                  ) : (
                    "Load more players"
                  )}
                </button>
              </div>
            )}
            
            {!hasMore && players.length > 0 && (
              <p className="mt-6 text-center text-xs text-gray-400">
                You have reached the end of the players list.
              </p>
            )}

            <div className="mt-8">
              <SportsAd />
            </div>
          </section>
        </div>
      </main>
  
      <PlayerSearchModal
        open={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        search={draftSearch}
        onSearchChange={setDraftSearch}
        onSelectPlayer={(player) => {
          setSearch(player.name);
          setDraftSearch(player.name);
          setSelectedTeam(null);
          setSelectedCompetition(null);
          setSelectedYear(null);
        }}
        onSelectTeam={(team) => {
          setSelectedTeam(team);
          setSelectedCompetition(null);
          setSelectedYear(null);
          setSearch("");
          setDraftSearch("");
        }}
        onSelectCompetition={(competition) => {
          setSelectedCompetition(competition);
          setSelectedTeam(null);
          setSelectedYear(null);
          setSearch("");
          setDraftSearch("");
        }}
        onSelectYear={(year) => {
          setSelectedYear(year);
          setSelectedTeam(null);
          setSelectedCompetition(null);
          setSearch("");
          setDraftSearch("");
        }}
      />
    </div>
  );
}

function PlayersGrid({
  players,
}: {
  players: ReactNode[];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {players}
    </div>
  );
}

function PositionButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
        active
          ? "bg-indigo-600 text-white shadow-sm"
          : "border border-gray-200 bg-white text-gray-500 hover:border-indigo-600 hover:text-indigo-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:border-indigo-500 dark:hover:text-indigo-400"
      }`}
    >
      {label}
    </button>
  );
}

function LoadingState() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Players"
        subtitle="Loading players..."
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex gap-8">
          <SportsSidebar />

          <section className="min-w-0 flex-1">
            <div className="mb-6 h-24 animate-pulse rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900" />

            <div className="mb-5 h-11 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 9 }).map(
                (_, index) => (
                  <div
                    key={index}
                    className="animate-pulse rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-16 w-16 rounded-full bg-gray-200 dark:bg-gray-800" />

                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-800" />
                        <div className="h-2.5 w-20 rounded bg-gray-100 dark:bg-gray-800" />
                      </div>
                    </div>

                    <div className="mt-5 h-8 w-full rounded-xl bg-gray-100 dark:bg-gray-800" />
                  </div>
                )
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function ErrorState({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Players"
        subtitle="Player information"
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
          <RefreshCw className="mx-auto h-8 w-8 text-gray-400" />

          <h1 className="mt-4 text-lg font-extrabold text-gray-900 dark:text-white">
            Unable to load players
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            We couldn't retrieve player information right now.
          </p>

          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try again
          </button>
        </div>
      </main>
    </div>
  );
}

function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex max-w-full items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-300">
      <span className="truncate">{label}</span>

      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label} filter`}
        className="shrink-0 rounded-md p-0.5 transition hover:bg-indigo-100 dark:hover:bg-indigo-900"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}

function EmptyState({
  search,
  position,
}: {
  search: string;
  position: string;
}) {
  const filtered =
    search.trim() || position !== "all";

  return (
    <div className="rounded-2xl border border-gray-200 bg-white px-5 py-14 text-center dark:border-gray-800 dark:bg-gray-900">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
        <Users className="h-6 w-6 text-gray-400 dark:text-gray-500" />
      </div>

      <h2 className="mt-4 text-base font-extrabold text-gray-900 dark:text-white">
        {filtered
          ? "No players found"
          : "No players available"}
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
        {filtered
          ? "Try changing your search or position filter."
          : "Player information is not available yet."}
      </p>
    </div>
  );
}