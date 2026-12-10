// src/components/sports/TeamLeagueTable.tsx

import { Text, View } from "react-native";

import { Trophy } from "lucide-react-native";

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
      <View className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <View className="h-5 w-40 rounded bg-gray-200 dark:bg-gray-800" />

        <View className="mt-5 flex-row flex-wrap gap-3">
          {Array.from({ length: 8 }).map((_, index) => (
            <View
              key={index}
              className="h-16 w-[48%] rounded-xl bg-gray-100 dark:bg-gray-800"
            />
          ))}
        </View>
      </View>
    );
  }

  if (!standing) {
    return (
      <View className="mt-6 items-center rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <Trophy size={36} color="#9CA3AF" />

        <Text className="mt-3 text-center font-semibold text-gray-900 dark:text-white">
          Standing unavailable
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          This team does not currently have a league standing.
        </Text>
      </View>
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
    <View className="mt-6">
      {/* Header */}
      <View className="mb-4 flex-row items-center gap-2">
        <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
          <Trophy size={16} color="#4F46E5" />
        </View>

        <Text className="text-lg font-bold text-gray-900 dark:text-white">
          Team League Standing
        </Text>
      </View>

      {/* Statistics */}
      <View className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <View className="flex-row flex-wrap gap-3">
          {stats.map((stat) => (
            <View
              key={stat.label}
              className="w-[48%] rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60"
            >
              <Text className="text-[10px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                {stat.label}
              </Text>

              <Text className="mt-2 text-xl font-extrabold text-gray-900 dark:text-white">
                {String(stat.value)}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}