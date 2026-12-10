// src/components/sports/LeagueTable.tsx

import AppLink from "@/components/AppLink";

import {
  ArrowRight,
  Trophy,
} from "lucide-react-native";

import {
  Image,
  ScrollView,
  Text,
  View,
} from "react-native";

import type {
  StandingRow,
} from "@/utils/sports/types/sports";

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
  const visibleStandings =
    limit > 0
      ? standings.slice(0, limit)
      : standings;

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
              <Trophy size={16} color="#6366f1" />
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
            className="flex-row items-center gap-1"
          >
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              Full table
            </Text>

            <ArrowRight size={16} color="#6366f1" />
          </AppLink>
        )}
      </View>

      {/* Table */}
      <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {loading ? (
          <LoadingState />
        ) : visibleStandings.length === 0 ? (
          <EmptyState />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={true}
          >
            <View className="min-w-[560px]">
              {/* Table header */}
              <View className="flex-row items-center border-b border-gray-200 bg-gray-50 py-3 dark:border-gray-800 dark:bg-gray-800/50">
                <TableHeaderCell label="#" width="w-12" />
                <TableHeaderCell label="Team" width="w-[170px]" align="left" />
                <TableHeaderCell label="P" />
                <TableHeaderCell label="W" />
                <TableHeaderCell label="D" />
                <TableHeaderCell label="L" />
                <TableHeaderCell label="GF" />
                <TableHeaderCell label="GA" />
                <TableHeaderCell label="GD" />
                <TableHeaderCell label="Pts" />
              </View>

              {/* Table rows */}
              {visibleStandings.map((standing) => (
                <StandingRowItem
                  key={standing.team.id}
                  standing={standing}
                />
              ))}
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

          <ArrowRight size={16} color="#6366f1" />
        </AppLink>
      )}
    </View>
  );
}

function TableHeaderCell({
  label,
  width = "w-[43px]",
  align = "center",
}: {
  label: string;
  width?: string;
  align?: "left" | "center";
}) {
  return (
    <View
      className={`${width} shrink-0 items-${align === "left" ? "start" : "center"} px-1`}
    >
      <Text className="text-[11px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {label}
      </Text>
    </View>
  );
}

function StandingRowItem({
  standing,
}: {
  standing: StandingRow;
}) {
  const position = standing.rank;

  return (
    <View className="flex-row items-center border-b border-gray-100 py-3 dark:border-gray-800">
      {/* Position */}
      <View className="w-12 shrink-0 flex-row items-center justify-center gap-1.5">
        <PositionIndicator position={position} />

        <Text className="text-sm font-semibold text-gray-600 dark:text-gray-400">
          {position}
        </Text>
      </View>

      {/* Team */}
      <View className="w-[170px] shrink-0 px-1">
        <AppLink
          href={`/sports/teams/${standing.team.provider_id}`}
          className="flex-row items-center gap-2"
        >
          <View className="h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            {standing.team.logo_url ? (
              <Image
                source={{ uri: standing.team.logo_url }}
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
            numberOfLines={1}
            className="flex-1 text-sm font-semibold text-gray-900 dark:text-white"
          >
            {standing.team.name}
          </Text>
        </AppLink>
      </View>

      <StatCell value={standing.played} />
      <StatCell value={standing.wins} />
      <StatCell value={standing.draws} />
      <StatCell value={standing.losses} />

      <StatCell
        value={
          standing.goals_for > 0
            ? `+${standing.goals_for}`
            : standing.goals_for
        }
        color={getStatColor(standing.goals_for)}
      />

      <StatCell
        value={
          standing.goals_against > 0
            ? `-${standing.goals_against}`
            : standing.goals_against
        }
        color={getStatColor(standing.goals_against)}
      />

      <StatCell
        value={
          standing.goal_difference > 0
            ? `+${standing.goal_difference}`
            : standing.goal_difference
        }
        color={getStatColor(standing.goal_difference)}
      />

      <StatCell
        value={standing.points}
        bold
        color="text-gray-900 dark:text-white"
      />
    </View>
  );
}

function StatCell({
  value,
  color = "text-gray-600 dark:text-gray-400",
  bold = false,
}: {
  value: string | number;
  color?: string;
  bold?: boolean;
}) {
  return (
    <View className="w-[43px] shrink-0 items-center justify-center px-1">
      <Text
        className={`text-sm ${
          bold ? "font-extrabold" : "font-medium"
        } ${color}`}
      >
        {value}
      </Text>
    </View>
  );
}

function getStatColor(value: number) {
  if (value > 0) {
    return "text-green-600 dark:text-green-400";
  }

  if (value < 0) {
    return "text-red-600 dark:text-red-400";
  }

  return "text-gray-500 dark:text-gray-400";
}

function PositionIndicator({
  position,
}: {
  position: number;
}) {
  let color = "bg-gray-200 dark:bg-gray-800";

  if (position === 1) {
    color = "bg-indigo-600";
  } else if (position >= 2 && position <= 4) {
    color = "bg-gray-400 dark:bg-gray-600";
  }

  return (
    <View
      className={`h-5 w-1 rounded-full ${color}`}
    />
  );
}

function LoadingState() {
  return (
    <View>
      {/* Header skeleton */}
      <View className="flex-row items-center gap-4 border-b border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-800/50">
        {Array.from({ length: 7 }).map((_, index) => (
          <View
            key={index}
            className="h-3 flex-1 rounded bg-gray-200 dark:bg-gray-700"
          />
        ))}
      </View>

      {/* Rows skeleton */}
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
      <Trophy size={40} color="#9ca3af" />

      <Text className="mt-3 font-semibold text-gray-900 dark:text-gray-100">
        No standings available
      </Text>

      <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        League standings will appear here when available.
      </Text>
    </View>
  );
}