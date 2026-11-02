"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Search,
  X,
  Users,
  Trophy,
  CalendarDays,
  Loader2,
  ArrowUpRight,
} from "lucide-react";

import AppLink from "@/components/AppLink";

import {
  usePlayerSearchSuggestions,
} from "@/hooks/sports/usePlayerSearchSuggestions";

import type {
  PlayerSuggestion,
  TeamSuggestion,
  CompetitionSuggestion,
} from "@/utils/sports/types/playerSearch";

interface PlayerSearchModalProps {
  open: boolean;
  onClose: () => void;

  search: string;
  onSearchChange: (value: string) => void;

  onSelectPlayer: (player: PlayerSuggestion) => void;
  onSelectTeam: (team: TeamSuggestion) => void;
  onSelectCompetition: (
    competition: CompetitionSuggestion,
  ) => void;
  onSelectYear: (year: number) => void;
}

export default function PlayerSearchModal({
  open,
  onClose,
  search,
  onSearchChange,
  onSelectPlayer,
  onSelectTeam,
  onSelectCompetition,
  onSelectYear,
}: PlayerSearchModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const {
    suggestions,
    loading,
    error,
  } = usePlayerSearchSuggestions(search, open);

  useEffect(() => {
    if (!open) return;

    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown,
    );

    return () => {
      window.clearTimeout(timer);

      document.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  const hasQuery = search.trim().length > 0;

  const handleBackdropClick = (
    event: React.MouseEvent<HTMLDivElement>,
  ) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  const selectTeam = (team: TeamSuggestion) => {
    onSelectTeam(team);
    onClose();
  };

  const selectCompetition = (
    competition: CompetitionSuggestion,
  ) => {
    onSelectCompetition(competition);
    onClose();
  };

  const selectYear = (year: number) => {
    onSelectYear(year);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/50 px-3 pt-[8vh] backdrop-blur-sm sm:px-5"
      onMouseDown={handleBackdropClick}
    >
      <div
        ref={modalRef}
        className="flex max-h-[84vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950"
      >
        {/* Search input */}
        <div className="flex items-center gap-3 border-b border-gray-100 px-4 dark:border-gray-800 sm:px-5">
          <Search className="h-5 w-5 shrink-0 text-indigo-500" />

          <input
            ref={inputRef}
            type="search"
            value={search}
            onChange={(event) =>
              onSearchChange(event.target.value)
            }
            placeholder="Search players, teams, competitions..."
            className="h-14 min-w-0 flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-white"
          />

          {loading && (
            <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Suggestions */}
        <div className="overflow-y-auto p-3 sm:p-4">
          {error && (
            <p className="rounded-xl bg-red-50 p-3 text-xs text-red-600 dark:bg-red-950/30 dark:text-red-400">
              {error}
            </p>
          )}

          {!hasQuery && (
            <SuggestionSection
              title="Popular competitions"
              icon={<Trophy className="h-4 w-4" />}
            >
              {suggestions.popular_competitions.map(
                (competition) => (
                  <CompetitionRow
                    key={competition.id}
                    competition={competition}
                    onClick={() =>
                      selectCompetition(competition)
                    }
                  />
                ),
              )}

              {suggestions.popular_competitions.length ===
                0 &&
                !loading && (
                  <p className="px-3 py-2 text-xs text-gray-400">
                    No popular competitions available.
                  </p>
                )}
            </SuggestionSection>
          )}

          {hasQuery && (
            <>
              {suggestions.players.length > 0 && (
                <SuggestionSection
                  title="Players"
                  icon={<Users className="h-4 w-4" />}
                >
                  {suggestions.players.map((player) => (
                    <PlayerRow
                      key={player.id}
                      player={player}
                    />
                  ))}
                </SuggestionSection>
              )}

              {suggestions.teams.length > 0 && (
                <SuggestionSection
                  title="Teams"
                  icon={<Users className="h-4 w-4" />}
                >
                  {suggestions.teams.map((team) => (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => selectTeam(team)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-indigo-50 dark:hover:bg-indigo-950/30"
                    >
                      <Logo
                        src={team.logo_url}
                        alt={team.name}
                      />

                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-800 dark:text-gray-200">
                        {team.name}
                      </span>

                      <ArrowUpRight className="h-4 w-4 text-gray-400" />
                    </button>
                  ))}
                </SuggestionSection>
              )}

              {suggestions.competitions.length > 0 && (
                <SuggestionSection
                  title="Competitions"
                  icon={<Trophy className="h-4 w-4" />}
                >
                  {suggestions.competitions.map(
                    (competition) => (
                      <CompetitionRow
                        key={competition.id}
                        competition={competition}
                        onClick={() =>
                          selectCompetition(competition)
                        }
                      />
                    ),
                  )}
                </SuggestionSection>
              )}

              {suggestions.years.length > 0 && (
                <SuggestionSection
                  title="Seasons"
                  icon={
                    <CalendarDays className="h-4 w-4" />
                  }
                >
                  {suggestions.years.map((year) => (
                    <button
                      key={year}
                      type="button"
                      onClick={() => selectYear(year)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-indigo-50 dark:hover:bg-indigo-950/30"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 text-xs font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                        {year}
                      </span>

                      <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                        Season {year}
                      </span>
                    </button>
                  ))}
                </SuggestionSection>
              )}

              {!loading &&
                suggestions.players.length === 0 &&
                suggestions.teams.length === 0 &&
                suggestions.competitions.length === 0 &&
                suggestions.years.length === 0 && (
                  <div className="px-4 py-12 text-center">
                    <Search className="mx-auto h-8 w-8 text-gray-300 dark:text-gray-700" />

                    <p className="mt-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      No results found
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      Try another player, team, or competition.
                    </p>
                  </div>
                )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
          <p className="text-[11px] text-gray-400">
            Select a player to view their profile, or choose a team or competition to filter players.
          </p>
        </div>
      </div>
    </div>
  );
}

function SuggestionSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-4 last:mb-0">
      <div className="mb-2 flex items-center gap-2 px-3">
        <span className="text-indigo-500">
          {icon}
        </span>

        <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
          {title}
        </h3>
      </div>

      <div className="space-y-1">
        {children}
      </div>
    </section>
  );
}

function PlayerRow({
  player,
}: {
  player: PlayerSuggestion;
}) {
  return (
    <AppLink
      href={`/sports/players/${player.id}`}
      className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-indigo-50 dark:hover:bg-indigo-950/30"
    >
      <Logo
        src={player.photo_url}
        alt={player.name}
      />

      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-800 dark:text-gray-200">
        {player.name}
      </span>

      <ArrowUpRight className="h-4 w-4 text-gray-400" />
    </AppLink>
  );
}

function CompetitionRow({
  competition,
  onClick,
}: {
  competition: CompetitionSuggestion;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-indigo-50 dark:hover:bg-indigo-950/30"
    >
      <Logo
        src={competition.logo_url}
        alt={competition.name}
      />

      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-800 dark:text-gray-200">
        {competition.short_name ||
          competition.name}
      </span>

      <ArrowUpRight className="h-4 w-4 text-gray-400" />
    </button>
  );
}

function Logo({
  src,
  alt,
}: {
  src: string | null;
  alt: string;
}) {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-100 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-contain p-1"
        />
      ) : (
        <Users className="h-4 w-4 text-gray-400" />
      )}
    </div>
  );
}