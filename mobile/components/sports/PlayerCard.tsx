import AppLink from "@/components/AppLink";

import {
  ArrowRight,
  Goal,
  Shield,
  Trophy,
} from "lucide-react-native";

import {
  Image,
  Text,
  View,
} from "react-native";

import type { ReactNode } from "react";

import type {
  PlayerCardStats as PlayerStatsType,
} from "@/utils/sports/types/sports";

interface PlayerCardProps {
  player: PlayerStatsType;
  href?: string;
  className?: string;

  // Supports the new leaderboard response.
  stats?: {
    goals?: number | null;
    assists?: number | null;
    appearances?: number | null;
    rating?: string | number | null;
  };
}

export default function PlayerCard({
  player,
  href,
  className = "",
  stats: leaderboardStats,
}: PlayerCardProps) {
  // Existing pages continue using player.statistics[0].
  const existingStats = player.statistics?.[0];

  // New leaderboard pages can supply statistics separately.
  const goals =
    leaderboardStats?.goals ??
    existingStats?.goals ??
    0;

  const assists =
    leaderboardStats?.assists ??
    existingStats?.assists ??
    0;

  const appearances =
    leaderboardStats?.appearances ??
    existingStats?.appearances ??
    0;

  const ratingValue =
    leaderboardStats?.rating ??
    existingStats?.rating;

  const rating =
    ratingValue !== null && ratingValue !== undefined
      ? Number(ratingValue)
      : null;

  const validRating =
    rating !== null && Number.isFinite(rating);

  const playerHref =
    href ?? `/sports/players/${player.id}`;

  return (
    <AppLink
      href={playerHref}
      className={`overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 ${className}`}
    >
      {/* Player image */}
      <View className="relative aspect-[4/3] overflow-hidden bg-gray-100 dark:bg-gray-800">
        {player.photo_url ? (
          <Image
            source={{ uri: player.photo_url }}
            accessibilityLabel={player.name}
            resizeMode="cover"
            className="h-full w-full"
          />
        ) : (
          <View className="h-full w-full items-center justify-center bg-gray-100 dark:bg-gray-800">
            <Text className="text-5xl font-black text-indigo-600 dark:text-indigo-400">
              {player.name?.charAt(0) ?? "?"}
            </Text>
          </View>
        )}

        {/* Position */}
        {player.position && (
          <View className="absolute left-3 top-3 rounded-full bg-indigo-600 px-2.5 py-1">
            <Text className="text-[10px] font-bold uppercase tracking-wide text-white">
              {player.position}
            </Text>
          </View>
        )}

        {/* Rating */}
        {validRating && (
          <View className="absolute right-3 top-3 flex-row items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 dark:bg-gray-900/95">
            <Trophy
              size={12}
              color="#6366f1"
            />

            <Text className="text-xs font-bold text-gray-900 dark:text-white">
              {rating.toFixed(1)}
            </Text>
          </View>
        )}
      </View>

      {/* Content */}
      <View className="p-4">
        <Text
          numberOfLines={1}
          className="text-base font-bold text-gray-900 dark:text-white"
        >
          {player.name}
        </Text>

        {player.nationality && (
          <Text
            numberOfLines={1}
            className="mt-1 text-xs text-gray-500 dark:text-gray-400"
          >
            {player.nationality}
          </Text>
        )}

        {/* Stats */}
        <View className="mt-4 flex-row rounded-xl bg-gray-50 py-3 dark:bg-gray-800/70">
          <Stat
            icon={
              <Goal
                size={14}
                color="#6366f1"
              />
            }
            value={goals}
            label="Goals"
          />

          <View className="w-px bg-gray-200 dark:bg-gray-700" />

          <Stat
            icon={
              <Shield
                size={14}
                color="#6366f1"
              />
            }
            value={assists}
            label="Assists"
          />

          <View className="w-px bg-gray-200 dark:bg-gray-700" />

          <Stat
            icon={
              <Trophy
                size={14}
                color="#6366f1"
              />
            }
            value={appearances}
            label="Apps"
          />
        </View>

        {/* View profile */}
        <View className="mt-4 flex-row items-center justify-between">
          <Text className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            View profile
          </Text>

          <ArrowRight
            size={16}
            color="#6366f1"
          />
        </View>
      </View>
    </AppLink>
  );
}

function Stat({
  icon,
  value,
  label,
}: {
  icon: ReactNode;
  value: number;
  label: string;
}) {
  return (
    <View className="flex-1 items-center justify-center">
      <View className="flex-row items-center gap-1">
        {icon}

        <Text className="text-sm font-bold text-gray-900 dark:text-white">
          {Number(value) || 0}
        </Text>
      </View>

      <Text className="mt-0.5 text-[10px] text-gray-400 dark:text-gray-500">
        {label}
      </Text>
    </View>
  );
}