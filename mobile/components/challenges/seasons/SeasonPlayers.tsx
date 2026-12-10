import {
  Activity,
  ChevronRight,
  Swords,
  Trophy,
  UserRound,
} from "lucide-react-native";

import {
  Text,
  Pressable,
  View,
} from "react-native";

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
      <View className="rounded-3xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
        <View className="mx-auto h-12 w-12 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
          <Activity size={20} color="#9CA3AF" />
        </View>

        <Text className="mt-4 text-center text-sm font-semibold text-gray-700 dark:text-white/70">
          No players yet
        </Text>

        <Text className="mt-1 text-center text-xs text-gray-500 dark:text-white/30">
          Players will appear here once they join the season.
        </Text>
      </View>
    );
  }

  const rankedPlayers = [...players].sort((a, b) => {
    const rankA = Number(a.rank) || Number.MAX_SAFE_INTEGER;
    const rankB = Number(b.rank) || Number.MAX_SAFE_INTEGER;

    if (rankA !== rankB) {
      return rankA - rankB;
    }

    return Number(b.points || 0) - Number(a.points || 0);
  });

  return (
    <View className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <View>
          <Text className="text-sm font-semibold text-gray-900 dark:text-white">
            Season Players
          </Text>

          <Text className="mt-0.5 text-xs text-gray-500 dark:text-white/30">
            {players.length}{" "}
            {players.length === 1 ? "player" : "players"} registered
          </Text>
        </View>

        <View className="h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
          <Swords size={16} color="#9CA3AF" />
        </View>
      </View>

      <View>
        {rankedPlayers.map((player, index) => {
          const isCurrentUser = player.user === currentUserId;

          return (
            <Pressable
              key={player.id}
              onPress={() => onPlayerClick?.(player)}
              disabled={!onPlayerClick}
              accessibilityRole={onPlayerClick ? "button" : undefined}
              className={[
                "flex-row items-center gap-3 px-5 py-4",
                index < rankedPlayers.length - 1
                  ? "border-b border-gray-200 dark:border-gray-800"
                  : "",
                isCurrentUser
                  ? "bg-indigo-50 dark:bg-indigo-500/10"
                  : "",
              ].join(" ")}
            >
              <RankBadge rank={player.rank ?? index + 1} />

              <View
                className={[
                  "h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                  isCurrentUser
                    ? "border-indigo-200 bg-indigo-50 dark:border-indigo-400/20 dark:bg-indigo-500/10"
                    : "border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800",
                ].join(" ")}
              >
                {isCurrentUser ? (
                  <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-300">
                    YOU
                  </Text>
                ) : (
                  <UserRound size={16} color="#9CA3AF" />
                )}
              </View>

              <View className="min-w-0 flex-1">
                <View className="flex-row flex-wrap items-center gap-2">
                  <Text
                    numberOfLines={1}
                    className="shrink text-sm font-medium text-gray-800 dark:text-white/75"
                  >
                    {isCurrentUser ? "You" : player.username}
                  </Text>

                  {isCurrentUser && (
                    <View className="rounded-full bg-indigo-50 px-2 py-0.5 dark:bg-indigo-500/10">
                      <Text className="text-[9px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                        You
                      </Text>
                    </View>
                  )}
                </View>

                <View className="mt-1 flex-row flex-wrap items-center gap-x-3 gap-y-1">
                  <View className="flex-row items-center gap-1">
                    <Trophy size={12} color="#9CA3AF" />

                    <Text className="text-[10px] text-gray-400 dark:text-white/30">
                      {player.wins}W
                    </Text>
                  </View>

                  <Text className="text-[10px] text-gray-400 dark:text-white/30">
                    {player.draws}D
                  </Text>

                  <Text className="text-[10px] text-gray-400 dark:text-white/30">
                    {player.losses}L
                  </Text>

                  <Text className="text-[10px] text-gray-400 dark:text-white/30">
                    {player.matches_played}/{player.matches_scheduled} played
                  </Text>
                </View>
              </View>

              <View className="items-end">
                <Text className="text-base font-bold text-gray-900 dark:text-white/80">
                  {player.points}
                </Text>

                <Text className="text-[9px] uppercase tracking-wider text-gray-400 dark:text-white/25">
                  points
                </Text>
              </View>

              {onPlayerClick && (
                <ChevronRight
                  size={16}
                  color="#9CA3AF"
                />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function RankBadge({ rank }: { rank: number }) {
  const topThree = rank <= 3;

  return (
    <View
      className={[
        "h-7 w-7 shrink-0 items-center justify-center rounded-lg border",
        topThree
          ? "border-amber-200 bg-amber-50 dark:border-amber-400/15 dark:bg-amber-400/10"
          : "border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800",
      ].join(" ")}
    >
      <Text
        className={[
          "text-[11px] font-bold",
          topThree
            ? "text-amber-500 dark:text-amber-300"
            : "text-gray-400 dark:text-white/30",
        ].join(" ")}
      >
        {rank}
      </Text>
    </View>
  );
}

function PlayersSkeleton() {
  return (
    <View className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <View className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <View className="h-4 w-28 rounded bg-gray-200 dark:bg-gray-800" />
        <View className="mt-2 h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />
      </View>

      <View>
        {Array.from({ length: 5 }).map((_, index) => (
          <View
            key={index}
            className={[
              "flex-row items-center gap-3 px-5 py-4",
              index < 4
                ? "border-b border-gray-200 dark:border-gray-800"
                : "",
            ].join(" ")}
          >
            <View className="h-7 w-7 rounded-lg bg-gray-200 dark:bg-gray-800" />

            <View className="h-10 w-10 rounded-xl bg-gray-200 dark:bg-gray-800" />

            <View className="flex-1">
              <View className="h-3.5 w-24 rounded bg-gray-200 dark:bg-gray-800" />
              <View className="mt-2 h-2.5 w-32 rounded bg-gray-200 dark:bg-gray-800" />
            </View>

            <View className="h-5 w-8 rounded bg-gray-200 dark:bg-gray-800" />
          </View>
        ))}
      </View>
    </View>
  );
}