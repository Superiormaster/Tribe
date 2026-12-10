import {
  Crown,
  Medal,
  Trophy,
  UserRound,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import type {
  HeadToHeadSeasonPlayer,
} from "@/utils/types/challenges";

type SeasonLeaderboardProps = {
  leaderboard: any;
  players?: HeadToHeadSeasonPlayer[];
  currentUserId?: number;
  loading?: boolean;
  onPlayerClick?: (player: HeadToHeadSeasonPlayer) => void;
};

export default function SeasonLeaderboard({
  leaderboard,
  players = [],
  currentUserId,
  loading = false,
  onPlayerClick,
}: SeasonLeaderboardProps) {
  if (loading) {
    return <LeaderboardSkeleton />;
  }

  // Support both API formats:
  // 1. [{ player_id, user_id, rank, points, ... }]
  // 2. { entries: [{ rank, player: {...} }] }
  const rawEntries = Array.isArray(leaderboard)
    ? leaderboard
    : Array.isArray(leaderboard?.entries)
      ? leaderboard.entries
      : [];

  const entries = rawEntries
    .map((entry: any) => {
      const source = entry?.player ?? entry;
  
      // API can return user as an object or an integer.
      const user =
        source?.user ??
        entry?.user ??
        source?.user_id ??
        entry?.user_id;
  
      const userId =
        typeof user === "object" && user !== null
          ? user.id
          : user;
  
      const username =
        typeof user === "object" && user !== null
          ? user.username ??
            user.display_name ??
            user.full_name ??
            user.name
          : null;
  
      const playerId =
        source?.id ??
        source?.player_id ??
        entry?.player_id;
  
      const matchingPlayer = players.find(
        (player: any) =>
          Number(player.id) === Number(playerId) ||
          Number(player.user) === Number(userId),
      );
  
      const player = {
        ...(matchingPlayer ?? {}),
        ...source,
  
        id: playerId,
        user: Number(userId),
  
        username:
          username ??
          (typeof source?.username === "string"
            ? source.username
            : null) ??
          matchingPlayer?.username ??
          `Player ${userId ?? playerId}`,
  
        rank: entry?.rank ?? source?.rank ?? 0,
        points: entry?.points ?? source?.points ?? 0,
        wins: entry?.wins ?? source?.wins ?? 0,
        draws: entry?.draws ?? source?.draws ?? 0,
        losses: entry?.losses ?? source?.losses ?? 0,
  
        score_for:
          entry?.score_for ?? source?.score_for ?? 0,
  
        score_against:
          entry?.score_against ?? source?.score_against ?? 0,
  
        matches_played:
          entry?.matches_played ?? source?.matches_played ?? 0,
  
        matches_scheduled:
          entry?.matches_scheduled ?? source?.matches_scheduled ?? 0,
      };
  
      return {
        rank: Number(player.rank) || 0,
        player,
      };
    })
    .sort((a: any, b: any) => {
      if (a.rank !== b.rank) {
        return a.rank - b.rank;
      }
  
      return Number(b.player.points) - Number(a.player.points);
    });

  if (!entries.length) {
    return <EmptyLeaderboard />;
  }

  return (
    <View className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <View>
          <Text className="text-sm font-semibold text-gray-900 dark:text-white">
            Season Leaderboard
          </Text>

          <Text className="mt-0.5 text-xs text-gray-500 dark:text-white/30">
            {entries.length} ranked{" "}
            {entries.length === 1 ? "player" : "players"}
          </Text>
        </View>

        <View className="h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
          <Trophy size={16} color="#D97706" />
        </View>
      </View>

      <View>
        {entries.map(({ player, rank }: any, index: number) => {
          const isCurrentUser =
            Number(player.user) === Number(currentUserId);

          return (
            <View
              key={player.id ?? player.user ?? index}
              className={
                index < entries.length - 1
                  ? "border-b border-gray-200 dark:border-gray-800"
                  : ""
              }
            >
              <LeaderboardRow
                player={player}
                rank={rank}
                isCurrentUser={isCurrentUser}
                onClick={
                  onPlayerClick
                    ? () => onPlayerClick(player)
                    : undefined
                }
              />
            </View>
          );
        })}
      </View>
    </View>
  );
}

function LeaderboardRow({
  player,
  rank,
  isCurrentUser,
  onClick,
}: {
  player: any;
  rank: number;
  isCurrentUser: boolean;
  onClick?: () => void;
}) {
  return (
    <Pressable
      onPress={onClick}
      disabled={!onClick}
      accessibilityRole={onClick ? "button" : undefined}
      className={[
        "flex-row items-center gap-3 px-5 py-4",
        isCurrentUser
          ? "bg-indigo-50 dark:bg-indigo-500/10"
          : "",
        onClick ? "active:bg-gray-100 dark:active:bg-gray-800" : "",
      ].join(" ")}
    >
      <Rank rank={rank} />

      <View
        className={[
          "h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
          isCurrentUser
            ? "border-indigo-200 bg-indigo-50 dark:border-indigo-400/20 dark:bg-indigo-500/10"
            : "border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800",
        ].join(" ")}
      >
        {isCurrentUser ? (
          <Text className="text-[9px] font-bold tracking-wider text-indigo-600 dark:text-indigo-300">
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
            <View className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 dark:border-indigo-400/15 dark:bg-indigo-500/10">
              <Text className="text-[9px] font-semibold text-indigo-600 dark:text-indigo-300">
                YOU
              </Text>
            </View>
          )}
        </View>

        <View className="mt-1 flex-row flex-wrap items-center gap-x-3">
          <Text className="text-[10px] text-gray-400 dark:text-white/30">
            {player.wins}W
          </Text>

          <Text className="text-[10px] text-gray-400 dark:text-white/30">
            {player.draws}D
          </Text>

          <Text className="text-[10px] text-gray-400 dark:text-white/30">
            {player.losses}L
          </Text>

          <Text className="text-[10px] text-gray-400 dark:text-white/30">
            {player.score_for}–{player.score_against}
          </Text>
        </View>
      </View>

      <View className="shrink-0 items-end">
        <Text className="text-base font-bold text-gray-900 dark:text-white">
          {player.points}
        </Text>

        <Text className="text-[9px] uppercase tracking-wider text-gray-400 dark:text-white/25">
          pts
        </Text>
      </View>
    </Pressable>
  );
}

function Rank({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <View className="h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-300/20 dark:bg-amber-300/10">
        <Crown size={16} color="#D97706" />
      </View>
    );
  }

  if (rank === 2) {
    return (
      <View className="h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-300/15 dark:bg-slate-300/10">
        <Medal size={16} color="#64748B" />
      </View>
    );
  }

  if (rank === 3) {
    return (
      <View className="h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 dark:border-orange-300/15 dark:bg-orange-300/10">
        <Medal size={16} color="#EA580C" />
      </View>
    );
  }

  return (
    <View className="h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
      <Text className="text-xs font-bold text-gray-400 dark:text-white/30">
        {rank || "–"}
      </Text>
    </View>
  );
}

function EmptyLeaderboard() {
  return (
    <View className="rounded-3xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
      <View className="mx-auto h-12 w-12 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
        <Trophy size={20} color="#9CA3AF" />
      </View>

      <Text className="mt-4 text-center text-sm font-semibold text-gray-700 dark:text-white/65">
        No rankings available
      </Text>

      <Text className="mt-1 text-center text-xs leading-5 text-gray-500 dark:text-white/30">
        Player rankings will appear when season standings are available.
      </Text>
    </View>
  );
}

function LeaderboardSkeleton() {
  return (
    <View className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <View className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <View className="h-4 w-24 rounded bg-gray-200 dark:bg-gray-800" />
        <View className="mt-2 h-3 w-40 rounded bg-gray-200 dark:bg-gray-800" />
      </View>

      <View>
        {Array.from({ length: 6 }).map((_, index) => (
          <View
            key={index}
            className={[
              "flex-row items-center gap-3 px-5 py-4",
              index < 5
                ? "border-b border-gray-200 dark:border-gray-800"
                : "",
            ].join(" ")}
          >
            <View className="h-8 w-8 rounded-xl bg-gray-200 dark:bg-gray-800" />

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