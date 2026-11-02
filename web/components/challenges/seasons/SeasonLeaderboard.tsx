"use client";

import {
  Crown,
  Medal,
  Swords,
  Trophy,
  UserRound,
} from "lucide-react";

import type {
  HeadToHeadLeaderboard,
  HeadToHeadSeasonPlayer,
} from "@/utils/types/challenges";

type SeasonLeaderboardProps = {
  leaderboard: HeadToHeadLeaderboard | null;
  currentUserId?: number;
  loading?: boolean;
  onPlayerClick?: (player: HeadToHeadSeasonPlayer) => void;
};

export default function SeasonLeaderboard({
  leaderboard,
  currentUserId,
  loading = false,
  onPlayerClick,
}: SeasonLeaderboardProps) {
  if (loading) {
    return <LeaderboardSkeleton />;
  }

  if (!leaderboard || leaderboard.entries.length === 0) {
    return <EmptyLeaderboard />;
  }

  const currentUser =
    leaderboard.current_user ??
    leaderboard.entries.find(
      (entry) => entry.player.user === currentUserId,
    )?.player ??
    null;

  return (
    <section className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            Leaderboard
          </h2>

          <p className="mt-0.5 text-xs text-gray-500 dark:text-white/30">
            Ranked by season performance
          </p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-amber-500/70 dark:border-gray-700 dark:bg-gray-800 dark:text-amber-300/60">
          <Trophy className="h-4 w-4" />
        </div>
      </div>

      <div className="divide-y divide-gray-200 dark:divide-gray-800">
        {leaderboard.entries.map((entry) => {
          const player = entry.player;
          const isCurrentUser =
            player.user === currentUserId ||
            player.user === currentUser?.user;

          return (
            <LeaderboardRow
              key={player.id}
              player={player}
              rank={entry.rank}
              isCurrentUser={isCurrentUser}
              onClick={
                onPlayerClick
                  ? () => onPlayerClick(player)
                  : undefined
              }
            />
          );
        })}
      </div>

      {currentUser &&
        !leaderboard.entries.some(
          (entry) => entry.player.user === currentUser.user,
        ) && (
          <div className="border-t border-gray-200 bg-indigo-50/70 px-5 py-4 dark:border-gray-800 dark:bg-indigo-500/[0.035]">
            <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-600/70 dark:text-indigo-300/70">
              <Swords className="h-3 w-3" />
              Your position
            </div>

            <LeaderboardRow
              player={currentUser}
              rank={currentUser.rank ?? 0}
              isCurrentUser
            />
          </div>
        )}
    </section>
  );
}

function LeaderboardRow({
  player,
  rank,
  isCurrentUser,
  onClick,
}: {
  player: HeadToHeadSeasonPlayer;
  rank: number;
  isCurrentUser: boolean;
  onClick?: () => void;
}) {
  const Component = onClick ? "button" : "div";

  return (
    <Component
      {...(onClick ? { type: "button" as const, onClick } : {})}
      className={[
        "flex w-full items-center gap-3 px-5 py-4 text-left transition",
        isCurrentUser
          ? "bg-indigo-50 dark:bg-indigo-500/[0.045]"
          : "hover:bg-gray-50 dark:hover:bg-gray-800/70",
        onClick ? "cursor-pointer" : "",
      ].join(" ")}
    >
      <Rank rank={rank} />

      <div
        className={[
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
          isCurrentUser
            ? "border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300"
            : "border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/25",
        ].join(" ")}
      >
        {isCurrentUser ? (
          <span className="text-[9px] font-bold tracking-wider">
            YOU
          </span>
        ) : (
          <UserRound className="h-4 w-4" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium text-gray-800 dark:text-white/75">
            {isCurrentUser ? "You" : `Player ${player.user}`}
          </p>

          {isCurrentUser && (
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[9px] font-semibold text-indigo-600 dark:border-indigo-400/15 dark:bg-indigo-500/10 dark:text-indigo-300">
              YOU
            </span>
          )}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 text-[10px] text-gray-400 dark:text-white/30">
          <span>{player.wins}W</span>
          <span>{player.draws}D</span>
          <span>{player.losses}L</span>
          <span>
            {player.score_for}–{player.score_against}
          </span>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-base font-bold text-gray-900 dark:text-white">
          {player.points}
        </p>

        <p className="text-[9px] uppercase tracking-wider text-gray-400 dark:text-white/25">
          pts
        </p>
      </div>
    </Component>
  );
}

function Rank({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-500 dark:border-amber-300/20 dark:bg-amber-300/10 dark:text-amber-300">
        <Crown className="h-4 w-4" />
      </div>
    );
  }

  if (rank === 2) {
    return (
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-300/15 dark:bg-slate-300/10 dark:text-slate-300">
        <Medal className="h-4 w-4" />
      </div>
    );
  }

  if (rank === 3) {
    return (
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 text-orange-500 dark:border-orange-300/15 dark:bg-orange-300/10 dark:text-orange-300">
        <Medal className="h-4 w-4" />
      </div>
    );
  }

  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/30">
      {rank}
    </div>
  );
}

function EmptyLeaderboard() {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/25">
        <Trophy className="h-5 w-5" />
      </div>

      <h3 className="mt-4 text-sm font-semibold text-gray-700 dark:text-white/65">
        Leaderboard unavailable
      </h3>

      <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/30">
        Rankings will appear once season players and results are available.
      </p>
    </div>
  );
}

function LeaderboardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <div className="h-4 w-24 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
        <div className="mt-2 h-3 w-40 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
      </div>

      <div className="divide-y divide-gray-200 dark:divide-gray-800">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 px-5 py-4"
          >
            <div className="h-8 w-8 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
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