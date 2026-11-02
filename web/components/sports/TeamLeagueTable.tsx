"use client";

import { Trophy } from "lucide-react";

interface TeamLeagueTableProps {
  standing: any | null;
  loading?: boolean;
}

export default function TeamLeagueTable({
  standing,
  loading = false,
}: TeamLeagueTableProps) {
  if (loading) {
    return (
      <div className="mt-6 animate-pulse rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="h-5 w-40 rounded bg-gray-200 dark:bg-gray-800" />

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="h-16 rounded-xl bg-gray-100 dark:bg-gray-800"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!standing) {
    return (
      <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 text-center dark:border-gray-800 dark:bg-gray-900">
        <Trophy className="mx-auto h-9 w-9 text-gray-300 dark:text-gray-600" />

        <h2 className="mt-3 font-semibold text-gray-900 dark:text-white">
          Standing unavailable
        </h2>

        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          This team does not currently have a league standing.
        </p>
      </div>
    );
  }

  const position =
    standing.position ??
    standing.rank ??
    standing.place ??
    "-";

  const played =
    standing.played ??
    standing.matches_played ??
    standing.games_played ??
    0;

  const wins =
    standing.wins ??
    standing.won ??
    0;

  const draws =
    standing.draws ??
    standing.draw ??
    0;

  const losses =
    standing.losses ??
    standing.lost ??
    0;

  const goalsFor =
    standing.goalsFor ??
    standing.goals_for ??
    standing.gf ??
    0;

  const goalsAgainst =
    standing.goalsAgainst ??
    standing.goals_against ??
    standing.ga ??
    0;

  const goalDifference =
    standing.goalDifference ??
    standing.goal_difference ??
    standing.gd ??
    0;

  const points =
    standing.points ??
    standing.pts ??
    0;

  const stats = [
    { label: "Position", value: position },
    { label: "Played", value: played },
    { label: "Won", value: wins },
    { label: "Drawn", value: draws },
    { label: "Lost", value: losses },
    { label: "Goals For", value: goalsFor },
    { label: "Goals Against", value: goalsAgainst },
    {
      label: "Goal Difference",
      value:
        Number(goalDifference) > 0
          ? `+${goalDifference}`
          : goalDifference,
    },
    { label: "Points", value: points },
  ];

  return (
    <section className="mt-6">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
          <Trophy className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
        </div>

        <h2 className="text-lg font-bold text-gray-900 dark:text-white">
          Team League Standing
        </h2>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60"
            >
              <p className="text-[10px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                {stat.label}
              </p>

              <p className="mt-2 text-xl font-extrabold text-gray-900 dark:text-white">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}