// src/components/sports/PlayerCard.tsx

import React from "react";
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

import type { PlayerStats as PlayerStatsType } from "@/utils/sports/types/sports";

interface PlayerCardProps {
  player: PlayerStatsType;
  href?: string;
  className?: string;
}

export default function PlayerCard({
  player,
  href,
  className = "",
}: PlayerCardProps) {
  const profile = player.player;

  const playerHref =
    href ?? `/sports/players/${profile.id}`;

  return (
    <AppLink
      href={playerHref}
      className={`overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 ${className}`}
    >
      {/* Player image */}
      <View className="relative h-48 w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
        {profile.photo ? (
          <Image
            source={{ uri: profile.photo }}
            accessibilityLabel={profile.name}
            resizeMode="cover"
            className="h-full w-full"
          />
        ) : (
          <View className="h-full w-full items-center justify-center bg-gray-100 dark:bg-gray-800">
            <Text className="text-5xl font-black text-indigo-600 dark:text-indigo-400">
              {profile.name.charAt(0)}
            </Text>
          </View>
        )}

        {/* Position */}
        {profile.position && (
          <View className="absolute left-3 top-3 rounded-full bg-indigo-600 px-2.5 py-1">
            <Text className="text-[10px] font-bold uppercase tracking-wide text-white">
              {profile.position}
            </Text>
          </View>
        )}

        {/* Rating */}
        {player.rating !== undefined &&
          player.rating !== null && (
            <View className="absolute right-3 top-3 flex-row items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 dark:bg-gray-900/95">
              <Trophy
                size={12}
                color="#4f46e5"
              />

              <Text className="text-xs font-bold text-gray-900 dark:text-white">
                {Number(player.rating).toFixed(1)}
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
          {profile.name}
        </Text>

        {/* Stats */}
        <View className="mt-4 flex-row rounded-xl bg-gray-50 py-3 dark:bg-gray-800/70">
          <View className="flex-1 border-r border-gray-200 dark:border-gray-700">
            <Stat
              icon={
                <Goal
                  size={14}
                  color="#4f46e5"
                />
              }
              value={player.goals ?? 0}
              label="Goals"
            />
          </View>

          <View className="flex-1 border-r border-gray-200 dark:border-gray-700">
            <Stat
              icon={
                <Shield
                  size={14}
                  color="#4f46e5"
                />
              }
              value={player.assists ?? 0}
              label="Assists"
            />
          </View>

          <View className="flex-1">
            <Stat
              icon={
                <Trophy
                  size={14}
                  color="#4f46e5"
                />
              }
              value={player.appearances ?? 0}
              label="Apps"
            />
          </View>
        </View>

        {/* View profile */}
        <View className="mt-4 flex-row items-center justify-between">
          <Text className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            View profile
          </Text>

          <ArrowRight
            size={16}
            color="#4f46e5"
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
  icon: React.ReactNode;
  value: number;
  label: string;
}) {
  return (
    <View className="items-center justify-center">
      <View className="flex-row items-center gap-1">
        {icon}

        <Text className="text-sm font-bold text-gray-900 dark:text-white">
          {value}
        </Text>
      </View>

      <Text className="mt-0.5 text-[10px] text-gray-400 dark:text-gray-500">
        {label}
      </Text>
    </View>
  );
}