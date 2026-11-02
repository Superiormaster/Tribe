"use client";

import { Crown, UserRound } from "lucide-react";

type H2HPlayerCardProps = {
  name?: string | null;
  username?: string | null;
  avatarUrl?: string | null;
  score: number;
  isCurrentUser?: boolean;
  isWinner?: boolean;
  online?: boolean;
  position?: "left" | "right";
};

export default function H2HPlayerCard({
  name,
  username,
  avatarUrl,
  score,
  isCurrentUser = false,
  isWinner = false,
  online,
  position = "left",
}: H2HPlayerCardProps) {
  const displayName =
    name?.trim() ||
    username?.trim() ||
    (isCurrentUser ? "You" : "Opponent");

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-3 transition sm:p-4 ${
        isWinner
          ? "border-indigo-200 bg-indigo-50 dark:border-indigo-400/25 dark:bg-indigo-500/[0.09]"
          : isCurrentUser
            ? "border-indigo-200 bg-indigo-50/60 dark:border-indigo-400/10 dark:bg-gray-800"
            : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-800"
      }`}
    >
      {isWinner && (
        <div
          className={`absolute top-2 ${
            position === "right" ? "right-2" : "left-2"
          }`}
        >
          <Crown className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />
        </div>
      )}

      <div
        className={`flex items-center gap-3 ${
          position === "right" ? "flex-row-reverse text-right" : ""
        }`}
      >
        <div className="relative shrink-0">
          <div
            className={`flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border ${
              isCurrentUser
                ? "border-indigo-200 bg-indigo-50 dark:border-indigo-400/20 dark:bg-indigo-500/10"
                : "border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-900"
            }`}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              <UserRound className="h-5 w-5 text-gray-400 dark:text-white/35" />
            )}
          </div>

          {online !== undefined && (
            <span
              className={`absolute -bottom-0.5 ${
                position === "right" ? "-left-0.5" : "-right-0.5"
              } h-3 w-3 rounded-full border-2 border-white dark:border-gray-800 ${
                online
                  ? "bg-emerald-500 dark:bg-emerald-400"
                  : "bg-gray-300 dark:bg-gray-700"
              }`}
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-gray-900 dark:text-white sm:text-sm">
            {displayName}
          </p>

          {username && (
            <p className="truncate text-[10px] text-gray-500 dark:text-white/30">
              @{username.replace(/^@/, "")}
            </p>
          )}

          {isCurrentUser && !username && (
            <p className="text-[10px] text-indigo-600/70 dark:text-indigo-300/60">
              You
            </p>
          )}
        </div>

        <div className="shrink-0">
          <p className="text-xl font-bold tabular-nums tracking-tight text-gray-900 dark:text-white sm:text-2xl">
            {score}
          </p>
          <p className="text-[9px] uppercase tracking-[0.15em] text-gray-400 dark:text-white/25">
            points
          </p>
        </div>
      </div>

      {isWinner && (
        <div className="mt-3 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-amber-600/80 dark:text-amber-300/75">
          <span className="h-1 w-1 rounded-full bg-amber-500 dark:bg-amber-300" />
          Round winner
        </div>
      )}
    </div>
  );
}