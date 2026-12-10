"use client";

import {
  ArrowLeft,
  CalendarDays,
  Crown,
  Gamepad2,
  Users,
  Trophy,
  Wallet,
} from "lucide-react";
import { useNavigation } from "@/utils/useNavigation";

import type {
  HeadToHeadSeason,
  HeadToHeadGameType,
} from "@/utils/types/challenges";

import SeasonStatus from "./SeasonStatus";

type SeasonHeaderProps = {
  season: HeadToHeadSeason;
  showBack?: boolean;
};

const GAME_LABELS: Record<HeadToHeadGameType, string> = {
  signal: "Signal",
  memory: "Memory",
  shift: "Shift",
};

const formatTRBC = (amount: string | number) =>
Number(amount || 0).toFixed(2);

export default function SeasonHeader({
  season,
  showBack = true,
}: SeasonHeaderProps) {
  const { back } = useNavigation();
  
  const startsAt = new Date(season.starts_at);
  const endsAt = new Date(season.ends_at);
  
  const formatDate = (date: Date) =>
    date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  
  return (
    <section className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
    <div className="pointer-events-none absolute -left-24 -top-32 h-72 w-72 rounded-full bg-indigo-600/[0.08] blur-3xl dark:bg-indigo-600/[0.12]" />
    <div className="pointer-events-none absolute -bottom-32 -right-24 h-72 w-72 rounded-full bg-purple-600/[0.05] blur-3xl dark:bg-purple-600/[0.08]" />
    
      <div className="relative p-5 sm:p-7">
        {showBack && (
          <button
            type="button"
            onClick={back}
            className="mb-6 inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-gray-900 dark:text-white/40 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        )}
    
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="mb-4 flex items-center gap-2">
              <SeasonStatus status={season.status} />
    
              <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white/35">
                {season.format === "round_robin"
                  ? "Round Robin"
                  : "Swiss"}
              </span>
            </div>
    
            <div className="flex items-start gap-3">
              <div className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-400/15 dark:bg-indigo-500/10 dark:text-indigo-300">
                <Crown className="h-5 w-5" />
              </div>
    
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
                  {season.title}
                </h1>
    
                {season.description && (
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500 dark:text-white/40">
                    {season.description}
                  </p>
                )}
              </div>
            </div>
          </div>
    
          <div className="grid grid-cols-2 gap-2 sm:min-w-[240px]">
            <Stat
              icon={<Users className="h-4 w-4" />}
              label="Players"
              value={`${season.min_players}–${season.max_players}`}
            />
    
            <Stat
              icon={<Gamepad2 className="h-4 w-4" />}
              label="Matches"
              value={`${season.matches_per_day}/day`}
            />
    
            <Stat
              icon={<Trophy className="h-4 w-4" />}
              label="Prize Pool"
              value={`${formatTRBC(season.reward_pool ?? 0)} TRBC`}
            />
    
            <Stat
              icon={<Wallet className="h-4 w-4" />}
              label="Initial Prize Pool"
              value={`${formatTRBC(season.initial_reward_pool ?? 0)} TRBC`}
            />
          </div>
        </div>
    
        <div className="mt-7 grid gap-3 border-t border-gray-200 pt-5 dark:border-gray-800 sm:grid-cols-3">
          <Meta
            icon={<CalendarDays className="h-4 w-4" />}
            label="Starts"
            value={formatDate(startsAt)}
          />
    
          <Meta
            icon={<CalendarDays className="h-4 w-4" />}
            label="Ends"
            value={formatDate(endsAt)}
          />
    
          <Meta
            icon={<Gamepad2 className="h-4 w-4" />}
            label="Games"
            value={
              season.game_types.length
                ? season.game_types
                    .map((game) => GAME_LABELS[game])
                    .join(" · ")
                : "Not specified"
            }
          />
        </div>
      </div>
    </section>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800">
      <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-white/30">
        {icon}
        {label}
      </div>
    
      <p className="mt-2 text-sm font-semibold text-gray-900 dark:text-white/80">
        {value}
      </p>
    </div>
  );
}

function Meta({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-800">
      <div className="text-indigo-600/70 dark:text-indigo-300/70">
        {icon}
      </div>
    
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-white/25">
          {label}
        </p>
    
        <p className="mt-0.5 truncate text-sm text-gray-700 dark:text-white/65">
          {value}
        </p>
      </div>
    </div>
  
  );
}