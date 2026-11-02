"use client";

import {
  ArrowRight,
  CalendarDays,
  Coins,
  Crown,
  Gamepad2,
  Users,
} from "lucide-react";
import { useNavigation } from "@/utils/useNavigation";

import type {
  HeadToHeadSeason,
  HeadToHeadGameType,
} from "@/utils/types/challenges";

import SeasonStatus from "./SeasonStatus";

type SeasonCardProps = {
  season: HeadToHeadSeason;
  onClick?: () => void;
};

const GAME_LABELS: Record<HeadToHeadGameType, string> = {
  signal: "Signal",
  memory: "Memory",
  shift: "Shift",
};

export default function SeasonCard({ season, onClick }: SeasonCardProps) {
  const { push, replace } = useNavigation();

  const startDate = new Date(season.starts_at);

  const formattedDate = startDate.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const gameLabels = season.game_types.map(
    (game) => GAME_LABELS[game],
  );

  return (
    <button
      type="button"
      onClick={
        onClick ??
        (() => push(`/challenges/seasons/${season.id}`))
      }
      className="
        group relative w-full overflow-hidden rounded-3xl text-left
        border border-gray-200 bg-white
        transition-all duration-300
        hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-gray-50
        active:scale-[0.995]

        dark:border-gray-800 dark:bg-gray-900
        dark:hover:border-indigo-400/25 dark:hover:bg-gray-800
      "
    >
      {/* Ambient glow */}
      <div
        className="
          pointer-events-none absolute -right-20 -top-20 h-48 w-48
          rounded-full bg-indigo-500/[0.06] blur-3xl
          transition-opacity duration-300
          group-hover:bg-indigo-500/[0.10]

          dark:bg-indigo-500/[0.08]
          dark:group-hover:bg-indigo-500/[0.14]
        "
      />

      <div className="relative p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-3">
              <SeasonStatus status={season.status} size="sm" />
            </div>

            <h3
              className="
                truncate text-lg font-semibold tracking-tight
                text-gray-900 sm:text-xl
                dark:text-white
              "
            >
              {season.title}
            </h3>

            {season.description && (
              <p
                className="
                  mt-1.5 line-clamp-2 text-sm leading-6
                  text-gray-500
                  dark:text-white/40
                "
              >
                {season.description}
              </p>
            )}
          </div>

          <div
            className="
              flex h-10 w-10 shrink-0 items-center justify-center
              rounded-2xl border
              border-gray-200 bg-gray-50
              text-gray-400
              transition

              group-hover:border-indigo-200
              group-hover:text-indigo-500

              dark:border-gray-700
              dark:bg-gray-800
              dark:text-white/40
              dark:group-hover:border-indigo-400/20
              dark:group-hover:text-indigo-300
            "
          >
            <Crown className="h-5 w-5" />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <InfoItem
            icon={<Users className="h-3.5 w-3.5" />}
            label="Players"
            value={`${season.min_players}–${season.max_players}`}
          />

          <InfoItem
            icon={<Coins className="h-3.5 w-3.5" />}
            label="Entry"
            value={`${season.entry_fee} TRBC`}
          />

          <InfoItem
            icon={<Gamepad2 className="h-3.5 w-3.5" />}
            label="Matches"
            value={`${season.matches_per_day}/day`}
          />

          <InfoItem
            icon={<CalendarDays className="h-3.5 w-3.5" />}
            label="Starts"
            value={formattedDate}
          />
        </div>

        <div
          className="
            mt-5 flex items-center justify-between
            border-t border-gray-200 pt-4
            dark:border-gray-800
          "
        >
          <div className="flex min-w-0 flex-wrap gap-2">
            {gameLabels.map((label) => (
              <span
                key={label}
                className="
                  rounded-lg border
                  border-gray-200 bg-gray-50
                  px-2.5 py-1 text-[11px] font-medium
                  text-gray-500

                  dark:border-gray-700
                  dark:bg-gray-800
                  dark:text-white/45
                "
              >
                {label}
              </span>
            ))}
          </div>

          <span
            className="
              ml-3 flex shrink-0 items-center gap-1.5
              text-xs font-medium
              text-indigo-600
              transition
              group-hover:text-indigo-700

              dark:text-indigo-300
              dark:group-hover:text-indigo-200
            "
          >
            View
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </button>
  );
}

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div
      className="
        rounded-2xl border
        border-gray-200 bg-gray-50
        px-3 py-3

        dark:border-gray-800
        dark:bg-gray-800
      "
    >
      <div
        className="
          flex items-center gap-1.5
          text-[10px] uppercase tracking-wider
          text-gray-400

          dark:text-white/25
        "
      >
        {icon}
        {label}
      </div>

      <p
        className="
          mt-1.5 truncate text-sm font-medium
          text-gray-700
          dark:text-white/75
        "
      >
        {value}
      </p>
    </div>
  );
}