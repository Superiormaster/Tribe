// src/components/sports/TeamForm.tsx

import { ScrollView, Text, View } from "react-native";

import AppLink from "@/components/AppLink";

import {
  ArrowRight,
  Trophy,
} from "lucide-react-native";

import type { TeamForm as TeamFormType } from "@/utils/sports/types/sports";

interface TeamFormProps {
  teamId: string;
  form?: TeamFormType[];
  title?: string;
  limit?: number;
  loading?: boolean;
  showViewAll?: boolean;
  viewAllHref?: string;
  compact?: boolean;
}

export default function TeamForm({
  form = [],
  teamId,
  title = "Recent Form",
  limit = 5,
  loading = false,
  showViewAll = false,
  viewAllHref = "/sports/teams",
  compact = false,
}: TeamFormProps) {
  const visibleForm = form.slice(0, limit);

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
              <Trophy size={16} color="#4F46E5" />
            </View>

            <Text className="text-lg font-bold text-gray-900 dark:text-white">
              {title}
            </Text>
          </View>

          {!compact && (
            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Results from the team's latest matches
            </Text>
          )}
        </View>

        {showViewAll && (
          <AppLink
            href={viewAllHref}
            className="flex-row items-center gap-1"
          >
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              View team
            </Text>

            <ArrowRight size={16} color="#4F46E5" />
          </AppLink>
        )}
      </View>

      {/* Form results */}
      {loading ? (
        <LoadingState compact={compact} />
      ) : visibleForm.length === 0 ? (
        <EmptyState />
      ) : compact ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="flex-row items-center gap-2"
        >
          {visibleForm.map((result, index) => (
            <FormItem
              key={`${result.matchId ?? index}-${index}`}
              result={result}
              compact
            />
          ))}
        </ScrollView>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
          contentContainerClassName="flex-row items-center gap-2 p-4"
        >
          {visibleForm.map((result, index) => (
            <FormItem
              key={`${result.matchId ?? index}-${index}`}
              result={result}
              compact={false}
            />
          ))}
        </ScrollView>
      )}

      {/* View team */}
      {showViewAll && (
        <View className="mt-3">
          <AppLink
            href={viewAllHref}
            className="flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900"
          >
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              View team
            </Text>

            <ArrowRight size={16} color="#4F46E5" />
          </AppLink>
        </View>
      )}
    </View>
  );
}

function FormItem({
  result,
  compact,
}: {
  result: TeamFormType;
  compact: boolean;
}) {
  const outcome = normalizeResult(result.result);

  const content = (
    <View
      className={`
        items-center justify-center rounded-lg
        ${compact ? "h-8 w-8" : "h-10 w-10"}
        ${getResultClasses(outcome)}
      `}
    >
      <Text
        className={`font-bold ${
          compact ? "text-xs" : "text-sm"
        } ${getResultTextColor(outcome)}`}
      >
        {getResultIcon(outcome)}
      </Text>
    </View>
  );

  if (result.matchId) {
    return (
      <AppLink
        href={`/sports/matches/${result.matchId}`}
        className="rounded-lg"
        accessibilityLabel={
          result.opponent
            ? `Match against ${result.opponent.name}: ${outcome}`
            : `Match result: ${outcome}`
        }
      >
        {content}
      </AppLink>
    );
  }

  return content;
}

function normalizeResult(
  result?: string
): "W" | "D" | "L" | "U" {
  if (!result) return "U";

  const value = result.toUpperCase();

  if (
    value === "W" ||
    value === "WIN" ||
    value === "WON"
  ) {
    return "W";
  }

  if (
    value === "D" ||
    value === "DRAW" ||
    value === "DRAWN"
  ) {
    return "D";
  }

  if (
    value === "L" ||
    value === "LOSS" ||
    value === "LOST"
  ) {
    return "L";
  }

  return "U";
}

function getResultClasses(
  result: "W" | "D" | "L" | "U"
) {
  switch (result) {
    case "W":
      return "bg-indigo-50 dark:bg-indigo-950/40";

    case "D":
      return "bg-gray-100 dark:bg-gray-800";

    case "L":
      return "bg-gray-200 dark:bg-gray-800";

    default:
      return "bg-gray-100 dark:bg-gray-800";
  }
}

function getResultTextColor(
  result: "W" | "D" | "L" | "U"
) {
  switch (result) {
    case "W":
      return "text-indigo-700 dark:text-indigo-400";

    case "D":
      return "text-gray-600 dark:text-gray-300";

    case "L":
      return "text-gray-600 dark:text-gray-400";

    default:
      return "text-gray-400 dark:text-gray-500";
  }
}

function getResultIcon(
  result: "W" | "D" | "L" | "U"
) {
  return result;
}

function LoadingState({
  compact,
}: {
  compact: boolean;
}) {
  return (
    <View
      className={`flex-row items-center gap-2 ${
        compact
          ? ""
          : "rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
      }`}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <View
          key={index}
          className={`rounded-lg bg-gray-200 dark:bg-gray-800 ${
            compact ? "h-8 w-8" : "h-10 w-10"
          }`}
        />
      ))}
    </View>
  );
}

function EmptyState() {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-6 py-8 dark:border-gray-800 dark:bg-gray-900">
      <Trophy size={32} color="#9CA3AF" />

      <Text className="mt-2 text-center text-sm font-medium text-gray-500 dark:text-gray-400">
        No recent form available
      </Text>
    </View>
  );
}