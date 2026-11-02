// src/components/sports/MatchStats.tsx

import React from "react";
import {
  BarChart3,
  Target,
} from "lucide-react-native";
import {
  Image,
  Text,
  View,
} from "react-native";

import type {
  Match,
  MatchStats as MatchStatistics,
} from "@/utils/sports/types/sports";

interface MatchStat {
  label: string;
  home: number | string;
  away: number | string;
  homePercentage?: number;
  awayPercentage?: number;
}

interface MatchStatsProps {
  match: Match;
  loading?: boolean;
  title?: string;
}

export default function MatchStats({
  match,
  loading = false,
  title = "Match Statistics",
}: MatchStatsProps) {
  if (loading) {
    return <LoadingState />;
  }

  const stats = buildStats(match.statistics);

  if (stats.length === 0) {
    return <EmptyState />;
  }

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-5 flex-row items-center gap-2">
        <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
          <BarChart3
            size={16}
            color="#4f46e5"
          />
        </View>

        <View className="flex-1">
          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            {title}
          </Text>

          <Text className="text-sm text-gray-500 dark:text-gray-400">
            Match performance comparison
          </Text>
        </View>
      </View>

      <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {/* Teams */}
        <View className="flex-row items-center border-b border-gray-200 bg-gray-50 px-4 py-4 dark:border-gray-800 dark:bg-gray-800/50">
          <View className="flex-1">
            <Team
              name={match.homeTeam?.name ?? "Home"}
              logo={match.homeTeam?.logo}
              align="left"
            />
          </View>

          <View className="mx-2 h-9 w-9 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/40">
            <Target
              size={16}
              color="#4f46e5"
            />
          </View>

          <View className="flex-1">
            <Team
              name={match.awayTeam?.name ?? "Away"}
              logo={match.awayTeam?.logo}
              align="right"
            />
          </View>
        </View>

        {/* Statistics */}
        <View>
          {stats.map((stat, index) => (
            <View
              key={`${stat.label}-${index}`}
              className={
                index < stats.length - 1
                  ? "border-b border-gray-100 dark:border-gray-800"
                  : ""
              }
            >
              <StatRow stat={stat} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function buildStats(
  statistics?: MatchStatistics
): MatchStat[] {
  if (!statistics) {
    return [];
  }

  const stats: MatchStat[] = [];

  addStat(
    stats,
    "Possession",
    statistics.possession
  );

  addStat(
    stats,
    "Shots",
    statistics.shots
  );

  addStat(
    stats,
    "Shots on target",
    statistics.shotsOnTarget
  );

  addStat(
    stats,
    "Corners",
    statistics.corners
  );

  addStat(
    stats,
    "Fouls",
    statistics.fouls
  );

  addStat(
    stats,
    "Offsides",
    statistics.offsides
  );

  addStat(
    stats,
    "Yellow cards",
    statistics.yellowCards
  );

  addStat(
    stats,
    "Red cards",
    statistics.redCards
  );

  return stats;
}

function addStat(
  stats: MatchStat[],
  label: string,
  value?: {
    home: number;
    away: number;
  }
) {
  if (!value) {
    return;
  }

  stats.push({
    label,
    home: value.home,
    away: value.away,
  });
}

function StatRow({
  stat,
}: {
  stat: MatchStat;
}) {
  const homePercentage =
    stat.homePercentage ??
    calculatePercentage(
      stat.home,
      stat.away
    );

  const awayPercentage =
    stat.awayPercentage ??
    calculatePercentage(
      stat.away,
      stat.home
    );

  return (
    <View className="px-4 py-4">
      {/* Values and label */}
      <View className="flex-row items-center">
        <View className="flex-1">
          <Text className="text-left text-sm font-bold text-gray-900 dark:text-white">
            {stat.home}
          </Text>
        </View>

        <Text className="px-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400">
          {stat.label}
        </Text>

        <View className="flex-1 items-end">
          <Text className="text-right text-sm font-bold text-gray-900 dark:text-white">
            {stat.away}
          </Text>
        </View>
      </View>

      {/* Progress bars */}
      <View className="mt-3 flex-row gap-3">
        <View className="flex-1">
          <ProgressBar
            percentage={homePercentage}
            align="left"
          />
        </View>

        <View className="flex-1">
          <ProgressBar
            percentage={awayPercentage}
            align="right"
          />
        </View>
      </View>
    </View>
  );
}

function ProgressBar({
  percentage,
  align,
}: {
  percentage: number;
  align: "left" | "right";
}) {
  const safePercentage = Math.min(
    100,
    Math.max(0, percentage)
  );

  return (
    <View
      className={`h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800 ${
        align === "right"
          ? "items-end"
          : "items-start"
      }`}
    >
      <View
        className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500"
        style={{
          width: `${safePercentage}%`,
        }}
      />
    </View>
  );
}

function Team({
  name,
  logo,
  align,
}: {
  name: string;
  logo?: string;
  align: "left" | "right";
}) {
  return (
    <View
      className={`flex-row items-center gap-2 ${
        align === "right"
          ? "justify-end"
          : "justify-start"
      }`}
    >
      {align === "left" && (
        <TeamLogo
          logo={logo}
          name={name}
        />
      )}

      <Text
        numberOfLines={1}
        className={`flex-shrink text-xs font-bold text-gray-900 dark:text-white ${
          align === "right"
            ? "text-right"
            : "text-left"
        }`}
      >
        {name}
      </Text>

      {align === "right" && (
        <TeamLogo
          logo={logo}
          name={name}
        />
      )}
    </View>
  );
}

function TeamLogo({
  logo,
  name,
}: {
  logo?: string;
  name: string;
}) {
  return (
    <View className="h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white dark:bg-gray-900">
      {logo ? (
        <Image
          source={{ uri: logo }}
          accessibilityLabel={name}
          resizeMode="contain"
          className="h-full w-full"
        />
      ) : (
        <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
          {name.charAt(0)}
        </Text>
      )}
    </View>
  );
}

function calculatePercentage(
  value: number | string,
  otherValue: number | string
) {
  const current = Number(value);
  const other = Number(otherValue);

  if (
    !Number.isFinite(current) ||
    !Number.isFinite(other)
  ) {
    return 50;
  }

  const total = current + other;

  if (total <= 0) {
    return 50;
  }

  return (current / total) * 100;
}

function LoadingState() {
  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-5 flex-row items-center gap-2">
        <View className="h-8 w-8 rounded-lg bg-gray-200 dark:bg-gray-800" />

        <View className="flex-1">
          <View className="h-5 w-36 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="mt-2 h-3 w-48 rounded bg-gray-200 dark:bg-gray-800" />
        </View>
      </View>

      {/* Card */}
      <View className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
        {/* Teams */}
        <View className="h-20 bg-gray-100 dark:bg-gray-800" />

        {/* Stats */}
        <View className="bg-white p-5 dark:bg-gray-900">
          {Array.from({ length: 6 }).map(
            (_, index) => (
              <View
                key={index}
                className={
                  index < 5
                    ? "mb-6"
                    : ""
                }
              >
                <View className="mb-3 flex-row items-center justify-between">
                  <View className="h-4 w-8 rounded bg-gray-200 dark:bg-gray-800" />

                  <View className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />

                  <View className="h-4 w-8 rounded bg-gray-200 dark:bg-gray-800" />
                </View>

                <View className="flex-row gap-3">
                  <View className="h-1.5 flex-1 rounded-full bg-gray-200 dark:bg-gray-800" />

                  <View className="h-1.5 flex-1 rounded-full bg-gray-200 dark:bg-gray-800" />
                </View>
              </View>
            )
          )}
        </View>
      </View>
    </View>
  );
}

function EmptyState() {
  return (
    <View className="w-full">
      <View className="items-center rounded-2xl border border-gray-200 bg-white px-6 py-12 dark:border-gray-800 dark:bg-gray-900">
        <BarChart3
          size={40}
          color="#d1d5db"
        />

        <Text className="mt-3 text-center font-semibold text-gray-900 dark:text-white">
          No match statistics
        </Text>

        <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
          Match statistics will appear here when available.
        </Text>
      </View>
    </View>
  );
}