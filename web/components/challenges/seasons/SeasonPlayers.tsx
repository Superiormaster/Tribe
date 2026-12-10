"use client";

import {
  Activity,
  ChevronRight,
  Swords,
  Trophy,
  UserRound,
} from "lucide-react";

import type {
  HeadToHeadSeasonPlayer,
} from "@/utils/types/challenges";

type SeasonPlayersProps = {
  players: HeadToHeadSeasonPlayer[];
  currentUserId?: number;
  onPlayerClick?: (player: HeadToHeadSeasonPlayer) => void;
  loading?: boolean;
};

export default function SeasonPlayers({
  players,
  currentUserId,
  onPlayerClick,
  loading = false,
}: SeasonPlayersProps) {
  if (loading) {
    return <PlayersSkeleton />;
  }

  if (!players.length) {
    return (
      <div className="rounded-3xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/25">
          <UsersIcon />
        </div>

        <h3 className="mt-4 text-sm font-semibold text-gray-700 dark:text-white/70">
          No players yet
        </h3>

        <p className="mt-1 text-xs text-gray-500 dark:text-white/30">
          Players will appear here once they join the season.
        </p>
      </div>
    );
  }
  
  const rankedPlayers = [...players].sort((a: any, b: any) => {
    const rankA = Number(a.rank) || Number.MAX_SAFE_INTEGER;
    const rankB = Number(b.rank) || Number.MAX_SAFE_INTEGER;
  
    if (rankA !== rankB) {
      return rankA - rankB;
    }
  
    return Number(b.points || 0) - Number(a.points || 0);
  });

  return (
    <section className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            Season Players
          </h2>

          <p className="mt-0.5 text-xs text-gray-500 dark:text-white/30">
            {players.length}{" "}
            {players.length === 1 ? "player" : "players"} registered
          </p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/35">
          <Swords className="h-4 w-4" />
        </div>
      </div>

      <div className="divide-y divide-gray-200 dark:divide-gray-800">
        {rankedPlayers.map((player, index) => {
          const isCurrentUser = player.user === currentUserId;

          return (
            <button
              key={player.id}
              type="button"
              onClick={() => onPlayerClick?.(player)}
              disabled={!onPlayerClick}
              className={[
                "flex w-full items-center gap-3 px-5 py-4 text-left transition",
                onPlayerClick
                  ? "hover:bg-gray-50 dark:hover:bg-gray-800/70"
                  : "cursor-default",
                isCurrentUser
                  ? "bg-indigo-50 dark:bg-indigo-500/[0.045]"
                  : "",
              ].join(" ")}
            >
              <RankBadge
                rank={player.rank ?? index + 1}
              />

              <div
                className={[
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                  isCurrentUser
                    ? "border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300"
                    : "border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/30",
                ].join(" ")}
              >
                {isCurrentUser ? (
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-300">
                    YOU
                  </span>
                ) : (
                  <UserRound className="h-4 w-4" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium text-gray-800 dark:text-white/75">
                    {isCurrentUser ? "You" : player.username}
                  </p>

                  {isCurrentUser && (
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                      You
                    </span>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-gray-400 dark:text-white/30">
                  <span className="flex items-center gap-1">
                    <Trophy className="h-3 w-3" />
                    {player.wins}W
                  </span>

                  <span>{player.draws}D</span>
                  <span>{player.losses}L</span>

                  <span className="hidden sm:inline">
                    {player.matches_played}/{player.matches_scheduled} played
                  </span>
                </div>
              </div>

              <div className="text-right">
                <p className="text-base font-bold text-gray-900 dark:text-white/80">
                  {player.points}
                </p>

                <p className="text-[9px] uppercase tracking-wider text-gray-400 dark:text-white/25">
                  points
                </p>
              </div>

              {onPlayerClick && (
                <ChevronRight className="h-4 w-4 shrink-0 text-gray-300 dark:text-white/20" />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function RankBadge({ rank }: { rank: number }) {
  const topThree = rank <= 3;

  return (
    <div
      className={[
        "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold",
        topThree
          ? "border-amber-200 bg-amber-50 text-amber-500 dark:border-amber-400/15 dark:bg-amber-400/[0.07] dark:text-amber-300"
          : "border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/30",
      ].join(" ")}
    >
      {rank}
    </div>
  );
}

function UsersIcon() {
  return (
    <Activity className="h-5 w-5" />
  );
}

function PlayersSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <div className="h-4 w-28 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
        <div className="mt-2 h-3 w-20 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
      </div>

      <div className="divide-y divide-gray-200 dark:divide-gray-800">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 px-5 py-4"
          >
            <div className="h-7 w-7 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
            <div className="h-10 w-10 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />

            <div className="flex-1">
              <div className="h-3.5 w-24 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
              <div className="mt-2 h-2.5 w-32 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
            </div>

            <div className="h-5 w-8 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
          </div>
        ))}
      </div>
    </div>
  );
}