// src/components/sports/TeamForm.tsx

import {
  ArrowRight,
  Minus,
  Trophy,
  X,
  Check,
} from "lucide-react-native";
import {
  Pressable,
  Text,
  View,
} from "react-native";

import type {
  TeamForm as TeamFormType,
  Match,
} from "@/utils/sports/types/sports";
import { useNavigation } from "@/utils/useNavigation";

interface TeamFormProps {
  matches: Match[];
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
  matches = [],
  teamId,
  title = "Recent Form",
  limit = 5,
  loading = false,
  showViewAll = false,
  viewAllHref = "/sports/teams",
  compact = false,
}: TeamFormProps) {
  const visibleForm = form.slice(0, limit);
  const navigation = useNavigation();

  // Preserve compatibility with the original props.
  void matches;
  void teamId;

  const handleViewAll = () => {
    navigation.push(viewAllHref);
  };

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
              <Trophy
                size={16}
                color="#6366F1"
              />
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
          <Pressable
            onPress={handleViewAll}
            className="ml-3 flex-row items-center gap-1 active:opacity-70"
          >
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              View team
            </Text>

            <ArrowRight
              size={16}
              color="#6366F1"
            />
          </Pressable>
        )}
      </View>

      {/* Form */}
      {loading ? (
        <LoadingState compact={compact} />
      ) : visibleForm.length === 0 ? (
        <EmptyState />
      ) : (
        <View
          className={
            compact
              ? "flex-row items-center gap-1.5"
              : "rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
          }
        >
          {visibleForm.map(
            (result, index) => (
              <FormItem
                key={`${result.matchId ?? index}-${index}`}
                result={result}
                compact={compact}
              />
            )
          )}
        </View>
      )}

      {/* Mobile View Team */}
      {showViewAll && (
        <Pressable
          onPress={handleViewAll}
          className="mt-3 flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 active:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:active:bg-gray-800"
        >
          <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
            View team
          </Text>

          <ArrowRight
            size={16}
            color="#6366F1"
          />
        </Pressable>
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
  const outcome = normalizeResult(
    result.result
  );

  const navigation = useNavigation();

  const handlePress = () => {
    if (!result.matchId) return;

    navigation.push(
      `/sports/matches/${result.matchId}`
    );
  };

  const content = (
    <View
      accessibilityLabel={
        result.opponent
          ? `vs ${result.opponent.name}`
          : `Result ${outcome}`
      }
      className={[
        "shrink-0 items-center justify-center rounded-lg",
        compact
          ? "h-8 w-8"
          : "h-10 w-10",
        getResultClasses(outcome),
      ].join(" ")}
    >
      {getResultIcon(outcome)}
    </View>
  );

  if (result.matchId) {
    return (
      <Pressable
        onPress={handlePress}
        className="active:opacity-70"
      >
        {content}
      </Pressable>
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

function getResultIcon(
  result: "W" | "D" | "L" | "U"
) {
  switch (result) {
    case "W":
      return (
        <Check
          size={16}
          color="#4338CA"
        />
      );

    case "L":
      return (
        <X
          size={16}
          color="#4B5563"
        />
      );

    case "D":
      return (
        <Minus
          size={16}
          color="#4B5563"
        />
      );

    default:
      return (
        <Text className="text-xs font-bold text-gray-400 dark:text-gray-500">
          ?
        </Text>
      );
  }
}

function LoadingState({
  compact,
}: {
  compact: boolean;
}) {
  return (
    <View
      className={
        compact
          ? "flex-row items-center gap-1.5"
          : "flex-row items-center gap-2 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
      }
    >
      {Array.from({ length: 5 }).map(
        (_, index) => (
          <View
            key={index}
            className={[
              "rounded-lg bg-gray-200 dark:bg-gray-800",
              compact
                ? "h-8 w-8"
                : "h-10 w-10",
            ].join(" ")}
          />
        )
      )}
    </View>
  );
}

function EmptyState() {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-6 py-8 dark:border-gray-800 dark:bg-gray-900">
      <Trophy
        size={32}
        color="#D1D5DB"
      />

      <Text className="mt-2 text-center text-sm font-medium text-gray-500 dark:text-gray-400">
        No recent form available
      </Text>
    </View>
  );
}