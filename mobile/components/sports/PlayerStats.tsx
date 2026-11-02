// src/components/sports/PlayerStats.tsx

import React from "react";
import AppLink from "@/components/AppLink";
import {
  ArrowRight,
  BarChart3,
  Goal,
  Shield,
  Trophy,
} from "lucide-react-native";
import {
  Image,
  Text,
  View,
} from "react-native";

import type { PlayerStats as PlayerStatsType } from "@/utils/sports/types/sports";

interface PlayerStatsProps {
  players?: PlayerStatsType[];
  title?: string;
  limit?: number;
  loading?: boolean;
  showViewAll?: boolean;
  viewAllHref?: string;
}

export default function PlayerStats({
  players = [],
  title = "Player Stats",
  limit = 5,
  loading = false,
  showViewAll = true,
  viewAllHref = "/sports/players",
}: PlayerStatsProps) {
  const visiblePlayers = players.slice(0, limit);

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
              <BarChart3
                size={16}
                color="#4f46e5"
              />
            </View>

            <Text className="text-lg font-bold text-gray-900 dark:text-white">
              {title}
            </Text>
          </View>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Top performers and player statistics
          </Text>
        </View>

        {showViewAll && (
          <AppLink
            href={viewAllHref}
            className="ml-3 flex-row items-center gap-1"
          >
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              View all
            </Text>

            <ArrowRight
              size={16}
              color="#4f46e5"
            />
          </AppLink>
        )}
      </View>

      {/* Players */}
      <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {loading ? (
          <LoadingState />
        ) : visiblePlayers.length === 0 ? (
          <EmptyState />
        ) : (
          <View>
            {visiblePlayers.map((player, index) => (
              <View
                key={player.player.id}
                className={
                  index < visiblePlayers.length - 1
                    ? "border-b border-gray-200 dark:border-gray-800"
                    : ""
                }
              >
                <PlayerRow
                  player={player}
                  position={index + 1}
                />
              </View>
            ))}
          </View>
        )}
      </View>

      {/* View all */}
      {showViewAll && (
        <AppLink
          href={viewAllHref}
          className="mt-3 flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900"
        >
          <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
            View all players
          </Text>

          <ArrowRight
            size={16}
            color="#4f46e5"
          />
        </AppLink>
      )}
    </View>
  );
}

function PlayerRow({
  player,
  position,
}: {
  player: PlayerStatsType;
  position: number;
}) {
  const stats = player.player;

  return (
    <AppLink
      href={`/sports/players/${stats.id}`}
      className="flex-row items-center gap-3 p-4"
    >
      {/* Position */}
      <View className="h-8 w-8 shrink-0 items-center justify-center">
        {position <= 3 ? (
          <Trophy
            size={16}
            color={
              position === 1
                ? "#4f46e5"
                : "#9ca3af"
            }
          />
        ) : (
          <Text className="text-sm font-bold text-gray-400 dark:text-gray-500">
            {position}
          </Text>
        )}
      </View>

      {/* Avatar */}
      <View className="h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        {stats.photo ? (
          <Image
            source={{ uri: stats.photo }}
            accessibilityLabel={stats.name}
            resizeMode="cover"
            className="h-full w-full"
          />
        ) : (
          <Text className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
            {stats.name.charAt(0)}
          </Text>
        )}
      </View>

      {/* Player */}
      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className="text-sm font-bold text-gray-900 dark:text-white"
        >
          {stats.name}
        </Text>

        <View className="mt-0.5 flex-row items-center gap-2">
          {stats.position && (
            <Text className="text-xs text-gray-500 dark:text-gray-400">
              {stats.position}
            </Text>
          )}
        </View>
      </View>

      {/* Desktop-style stats */}
      <View className="hidden flex-row items-center gap-5">
        <Stat
          icon={
            <Goal
              size={14}
              color="#4f46e5"
            />
          }
          label="Goals"
          value={player.goals ?? 0}
        />

        <Stat
          icon={
            <Shield
              size={14}
              color="#4f46e5"
            />
          }
          label="Assists"
          value={player.assists ?? 0}
        />

        {player.rating !== undefined &&
          player.rating !== null && (
            <View className="min-w-[42px] items-center">
              <Text className="text-sm font-bold text-gray-900 dark:text-white">
                {Number(player.rating).toFixed(1)}
              </Text>

              <Text className="text-[10px] text-gray-400 dark:text-gray-500">
                Rating
              </Text>
            </View>
          )}
      </View>

      {/* Mobile goals */}
      <View className="items-end">
        <Text className="text-sm font-bold text-gray-900 dark:text-white">
          {player.goals ?? 0}
        </Text>

        <Text className="text-[10px] text-gray-400 dark:text-gray-500">
          Goals
        </Text>
      </View>

      <ArrowRight
        size={16}
        color="#d1d5db"
      />
    </AppLink>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <View className="min-w-[42px] items-center">
      <View className="flex-row items-center gap-1">
        {icon}

        <Text className="text-sm font-bold text-gray-900 dark:text-white">
          {value}
        </Text>
      </View>

      <Text className="text-[10px] text-gray-400 dark:text-gray-500">
        {label}
      </Text>
    </View>
  );
}

function LoadingState() {
  return (
    <View>
      {Array.from({ length: 5 }).map((_, index) => (
        <View
          key={index}
          className={
            index < 4
              ? "flex-row items-center gap-3 border-b border-gray-200 p-4 dark:border-gray-800"
              : "flex-row items-center gap-3 p-4"
          }
        >
          {/* Position */}
          <View className="h-8 w-8 rounded bg-gray-200 dark:bg-gray-800" />

          {/* Avatar */}
          <View className="h-11 w-11 rounded-full bg-gray-200 dark:bg-gray-800" />

          {/* Player */}
          <View className="flex-1">
            <View className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />

            <View className="mt-2 h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />
          </View>

          {/* Goals */}
          <View className="h-5 w-10 rounded bg-gray-200 dark:bg-gray-800" />

          {/* Arrow */}
          <View className="h-4 w-4 rounded bg-gray-200 dark:bg-gray-800" />
        </View>
      ))}
    </View>
  );
}

function EmptyState() {
  return (
    <View className="items-center px-6 py-12">
      <BarChart3
        size={40}
        color="#d1d5db"
      />

      <Text className="mt-3 text-center font-semibold text-gray-900 dark:text-gray-100">
        No player statistics
      </Text>

      <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        Player statistics will appear here when available.
      </Text>
    </View>
  );
}