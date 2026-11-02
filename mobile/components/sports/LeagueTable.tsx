// src/components/sports/LeagueTable.tsx

import React from "react";
import AppLink from "@/components/AppLink";
import {
  ArrowRight,
  Trophy,
} from "lucide-react-native";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import type { StandingRow } from "@/utils/sports/types/sports";

interface LeagueTableProps {
  standings?: StandingRow[];
  title?: string;
  limit?: number;
  loading?: boolean;
  showViewAll?: boolean;
  viewAllHref?: string;
}

export default function LeagueTable({
  standings = [],
  title = "League Table",
  limit = 10,
  loading = false,
  showViewAll = true,
  viewAllHref = "/sports/standings",
}: LeagueTableProps) {
  const visibleStandings = standings.slice(0, limit);

  return (
    <View className="w-full">
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
              <Trophy
                size={16}
                color="#4f46e5"
              />
            </View>

            <Text className="text-lg font-bold text-gray-900 dark:text-white">
              {title}
            </Text>
          </View>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Current standings and team positions
          </Text>
        </View>

        {showViewAll && (
          <AppLink
            href={viewAllHref}
            className="ml-3 flex-row items-center gap-1"
          >
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              Full table
            </Text>

            <ArrowRight
              size={16}
              color="#4f46e5"
            />
          </AppLink>
        )}
      </View>

      <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {loading ? (
          <LoadingState />
        ) : visibleStandings.length === 0 ? (
          <EmptyState />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            <View className="min-w-[560px]">
              <View className="flex-row border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/50">
                <TableHeader
                  label="#"
                  width="w-12"
                  center
                />

                <TableHeader
                  label="Team"
                  width="w-[210px]"
                />

                <TableHeader label="P" width="w-12" center />
                <TableHeader label="W" width="w-12" center />
                <TableHeader label="D" width="w-12" center />
                <TableHeader label="L" width="w-12" center />
                <TableHeader label="GD" width="w-14" center />
                <TableHeader label="Pts" width="w-14" center />
              </View>

              <View>
                {visibleStandings.map((standing, index) => (
                  <StandingRowItem
                    key={standing.team.id}
                    standing={standing}
                    isLast={
                      index === visibleStandings.length - 1
                    }
                  />
                ))}
              </View>
            </View>
          </ScrollView>
        )}
      </View>

      {showViewAll && (
        <AppLink
          href={viewAllHref}
          className="mt-3 flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900"
        >
          <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
            View full table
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

function TableHeader({
  label,
  width,
  center = false,
}: {
  label: string;
  width: string;
  center?: boolean;
}) {
  return (
    <View
      className={`${width} px-3 py-3 ${
        center ? "items-center" : "items-start"
      }`}
    >
      <Text className="text-[11px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {label}
      </Text>
    </View>
  );
}

function StandingRowItem({
  standing,
  isLast,
}: {
  standing: StandingRow;
  isLast: boolean;
}) {
  const position = standing.position;

  return (
    <View
      className={[
        "flex-row items-center",
        !isLast
          ? "border-b border-gray-200 dark:border-gray-800"
          : "",
      ].join(" ")}
    >
      <View className="w-12 items-center px-2 py-3">
        <View className="flex-row items-center gap-1.5">
          <PositionIndicator position={position} />

          <Text className="text-sm font-semibold text-gray-600 dark:text-gray-400">
            {position}
          </Text>
        </View>
      </View>

      <View className="w-[210px] px-2 py-3">
        <AppLink
          href={`/sports/teams/${standing.team.id}`}
          className="flex-row items-center gap-3"
        >
          <View className="h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            {standing.team.logo ? (
              <Image
                source={{ uri: standing.team.logo }}
                className="h-full w-full"
                resizeMode="contain"
              />
            ) : (
              <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {standing.team.name.charAt(0)}
              </Text>
            )}
          </View>

          <Text
            className="flex-1 text-sm font-semibold text-gray-900 dark:text-white"
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {standing.team.name}
          </Text>
        </AppLink>
      </View>

      <StatCell value={standing.played} />
      <StatCell value={standing.wins} />
      <StatCell value={standing.draws} />
      <StatCell value={standing.losses} />

      <View className="w-14 items-center px-2 py-3">
        <Text
          className={`text-sm font-medium ${
            standing.goalDifference > 0
              ? "text-green-600 dark:text-green-400"
              : standing.goalDifference < 0
                ? "text-red-600 dark:text-red-400"
                : "text-gray-500 dark:text-gray-400"
          }`}
        >
          {standing.goalDifference > 0
            ? `+${standing.goalDifference}`
            : standing.goalDifference}
        </Text>
      </View>

      <View className="w-14 items-center px-2 py-3">
        <Text className="text-sm font-extrabold text-gray-900 dark:text-white">
          {standing.points}
        </Text>
      </View>
    </View>
  );
}

function StatCell({
  value,
}: {
  value: number;
}) {
  return (
    <View className="w-12 items-center px-2 py-3">
      <Text className="text-sm text-gray-600 dark:text-gray-400">
        {value}
      </Text>
    </View>
  );
}

function PositionIndicator({
  position,
}: {
  position: number;
}) {
  if (position === 1) {
    return (
      <View
        className="h-5 w-1 rounded-full bg-indigo-600"
        accessible={false}
      />
    );
  }

  if (position >= 2 && position <= 4) {
    return (
      <View
        className="h-5 w-1 rounded-full bg-gray-400 dark:bg-gray-600"
        accessible={false}
      />
    );
  }

  return (
    <View
      className="h-5 w-1 rounded-full bg-gray-200 dark:bg-gray-800"
      accessible={false}
    />
  );
}

function LoadingState() {
  return (
    <View>
      <View className="flex-row items-center gap-4 border-b border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-800/50">
        {Array.from({ length: 7 }).map((_, index) => (
          <View
            key={index}
            className="h-3 flex-1 rounded bg-gray-200 dark:bg-gray-700"
          />
        ))}
      </View>

      {Array.from({ length: 6 }).map((_, index) => (
        <View
          key={index}
          className="flex-row items-center gap-4 border-b border-gray-200 px-4 py-4 dark:border-gray-800"
        >
          <View className="h-4 w-6 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-800" />

          <View className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="ml-auto h-4 w-8 rounded bg-gray-200 dark:bg-gray-800" />
        </View>
      ))}
    </View>
  );
}

function EmptyState() {
  return (
    <View className="items-center px-6 py-12">
      <Trophy
        size={40}
        color="#d1d5db"
      />

      <Text className="mt-3 font-semibold text-gray-900 dark:text-gray-100">
        No standings available
      </Text>

      <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        League standings will appear here when available.
      </Text>
    </View>
  );
}