// src/app/sports/results/page.tsx

import { useMemo, useState } from "react";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  RefreshCw,
  Trophy,
} from "lucide-react-native";

import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import ResultMatchCard from "@/components/sports/ResultMatchCard";
import SportsAd from "@/components/sports/SportsAd";

import { useMatches } from "@/hooks/sports/useMatches";

type DateFilter = "yesterday" | "today" | "tomorrow";

export default function ResultsPage() {
  const [selectedDate, setSelectedDate] =
    useState<DateFilter>("today");

  const date = useMemo(() => {
    const value = new Date();

    if (selectedDate === "yesterday") {
      value.setDate(value.getDate() - 1);
    }

    if (selectedDate === "tomorrow") {
      value.setDate(value.getDate() + 1);
    }

    return formatApiDate(value);
  }, [selectedDate]);

  const {
    matches,
    loading,
    error,
    refetch,
  } = useMatches({
    date,
  });

  const results = useMemo(() => {
    return (matches ?? []).filter((match) => {
      const status = match.status?.toLowerCase();

      return (
        status === "finished" ||
        status === "ft" ||
        status === "full_time" ||
        status === "fulltime" ||
        status === "completed"
      );
    });
  }, [matches]);

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Results"
        subtitle="Latest football scores and completed matches"
      />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 py-5 pb-28"
      >
        <View className="mx-auto w-full max-w-7xl">
          {/* Heading */}
          <View className="mb-6 gap-4">
            <View>
              <View className="mb-2 flex-row items-center gap-2">
                <View className="h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950">
                  <Trophy size={20} color="#4F46E5" />
                </View>

                <Text className="text-2xl font-extrabold text-gray-900 dark:text-white">
                  Results
                </Text>
              </View>

              <Text className="text-sm text-gray-500 dark:text-gray-400">
                Check scores and results from completed matches.
              </Text>
            </View>

            {/* Refresh */}
            <Pressable
              onPress={() => refetch?.()}
              disabled={loading}
              accessibilityRole="button"
              className={`h-10 flex-row items-center justify-center gap-2 self-start rounded-xl border px-4 ${
                loading
                  ? "border-gray-200 bg-gray-100 opacity-60 dark:border-gray-800 dark:bg-gray-900"
                  : "border-gray-200 bg-white active:border-indigo-600 dark:border-gray-800 dark:bg-gray-900"
              }`}
            >
              <RefreshCw
                size={16}
                color={loading ? "#9CA3AF" : "#6B7280"}
              />

              <Text className="text-xs font-bold text-gray-600 dark:text-gray-400">
                Refresh
              </Text>
            </Pressable>
          </View>

          {/* Date Selector */}
          <DateSelector
            selectedDate={selectedDate}
            onChange={setSelectedDate}
          />

          {/* Advertisement */}
          <View className="mb-6">
            <SportsAd />
          </View>

          {/* Results */}
          {loading ? (
            <LoadingState />
          ) : error ? (
            <ErrorState onRetry={() => refetch?.()} />
          ) : results.length === 0 ? (
            <EmptyState />
          ) : (
            <View className="gap-6">
              {groupResultsByCompetition(results).map((group) => (
                <ResultGroup
                  key={group.key}
                  name={group.name}
                  logo={group.logo}
                  matches={group.matches}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Date Selector                                                              */
/* -------------------------------------------------------------------------- */

function DateSelector({
  selectedDate,
  onChange,
}: {
  selectedDate: DateFilter;
  onChange: (date: DateFilter) => void;
}) {
  return (
    <View className="mb-6 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-stretch">
        {/* Yesterday */}
        <Pressable
          onPress={() => onChange("yesterday")}
          accessibilityRole="button"
          className={`flex-1 flex-row items-center justify-center gap-1 px-2 py-4 ${
            selectedDate === "yesterday"
              ? "bg-indigo-600"
              : "bg-white active:bg-gray-50 dark:bg-gray-900 dark:active:bg-gray-800"
          }`}
        >
          <ChevronLeft
            size={14}
            color={selectedDate === "yesterday" ? "#FFFFFF" : "#6B7280"}
          />

          <Text
            className={
              selectedDate === "yesterday"
                ? "text-xs font-bold text-white"
                : "text-xs font-bold text-gray-500 dark:text-gray-400"
            }
          >
            Yesterday
          </Text>
        </Pressable>

        {/* Today */}
        <Pressable
          onPress={() => onChange("today")}
          accessibilityRole="button"
          className={`flex-1 flex-row items-center justify-center gap-1 border-x border-gray-200 px-2 py-4 dark:border-gray-800 ${
            selectedDate === "today"
              ? "bg-indigo-600"
              : "bg-white active:bg-gray-50 dark:bg-gray-900 dark:active:bg-gray-800"
          }`}
        >
          <CalendarDays
            size={14}
            color={selectedDate === "today" ? "#FFFFFF" : "#6B7280"}
          />

          <Text
            className={
              selectedDate === "today"
                ? "text-xs font-bold text-white"
                : "text-xs font-bold text-gray-500 dark:text-gray-400"
            }
          >
            Today
          </Text>
        </Pressable>

        {/* Tomorrow */}
        <Pressable
          onPress={() => onChange("tomorrow")}
          accessibilityRole="button"
          className={`flex-1 flex-row items-center justify-center gap-1 px-2 py-4 ${
            selectedDate === "tomorrow"
              ? "bg-indigo-600"
              : "bg-white active:bg-gray-50 dark:bg-gray-900 dark:active:bg-gray-800"
          }`}
        >
          <Text
            className={
              selectedDate === "tomorrow"
                ? "text-xs font-bold text-white"
                : "text-xs font-bold text-gray-500 dark:text-gray-400"
            }
          >
            Tomorrow
          </Text>

          <ChevronRight
            size={14}
            color={selectedDate === "tomorrow" ? "#FFFFFF" : "#6B7280"}
          />
        </Pressable>
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Result Group                                                               */
/* -------------------------------------------------------------------------- */

function ResultGroup({
  name,
  logo,
  matches,
}: {
  name: string;
  logo?: string;
  matches: any[];
}) {
  return (
    <View>
      <View className="mb-3 flex-row items-center">
        <View className="mr-2.5 h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white p-1.5 dark:border-gray-800 dark:bg-gray-900">
          {logo ? (
            <Image
              source={{ uri: logo }}
              resizeMode="contain"
              className="h-full w-full"
            />
          ) : (
            <Filter size={16} color="#4F46E5" />
          )}
        </View>

        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-sm font-extrabold text-gray-900 dark:text-white"
          >
            {name}
          </Text>

          <Text className="text-[11px] text-gray-400 dark:text-gray-500">
            {matches.length}{" "}
            {matches.length === 1 ? "result" : "results"}
          </Text>
        </View>
      </View>

      <View className="gap-3">
        {matches.map((match) => (
          <ResultMatchCard
            key={match.id}
            match={match}
          />
        ))}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Loading State                                                              */
/* -------------------------------------------------------------------------- */

function LoadingState() {
  return (
    <View className="gap-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <View
          key={index}
          className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
        >
          <View className="mb-5 flex-row justify-between">
            <View className="gap-2">
              <View className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-800" />
              <View className="h-2.5 w-20 rounded bg-gray-100 dark:bg-gray-800" />
            </View>

            <View className="h-6 w-12 rounded-full bg-gray-100 dark:bg-gray-800" />
          </View>

          <View className="flex-row items-center justify-between gap-4">
            <View className="flex-1 flex-row items-center justify-end gap-2">
              <View className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />
              <View className="h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-800" />
            </View>

            <View className="h-9 w-14 rounded-xl bg-gray-100 dark:bg-gray-800" />

            <View className="flex-1 flex-row items-center gap-2">
              <View className="h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-800" />
              <View className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />
            </View>
          </View>

          <View className="mt-4 h-3 w-24 rounded bg-gray-100 dark:bg-gray-800" />
        </View>
      ))}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Error State                                                                */
/* -------------------------------------------------------------------------- */

function ErrorState({
  onRetry,
}: {
  onRetry?: () => void;
}) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white px-5 py-12 dark:border-gray-800 dark:bg-gray-900">
      <View className="items-center">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
          <RefreshCw size={20} color="#6B7280" />
        </View>

        <Text className="mt-4 text-center text-base font-bold text-gray-900 dark:text-white">
          Unable to load results
        </Text>

        <Text className="mx-auto mt-2 max-w-md text-center text-sm text-gray-500 dark:text-gray-400">
          We couldn't retrieve the match results right now. Please try again.
        </Text>

        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          className="mt-5 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 active:bg-indigo-700"
        >
          <RefreshCw size={14} color="#FFFFFF" />

          <Text className="text-xs font-bold text-white">
            Try again
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Empty State                                                                */
/* -------------------------------------------------------------------------- */

function EmptyState() {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white px-5 py-14 dark:border-gray-800 dark:bg-gray-900">
      <View className="items-center">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
          <Trophy size={24} color="#9CA3AF" />
        </View>

        <Text className="mt-4 text-center text-base font-bold text-gray-900 dark:text-white">
          No results found
        </Text>

        <Text className="mx-auto mt-2 max-w-md text-center text-sm text-gray-500 dark:text-gray-400">
          There are no completed matches available for the selected date.
        </Text>
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Group Results By Competition                                               */
/* -------------------------------------------------------------------------- */

function groupResultsByCompetition(matches: any[]) {
  const groups = new Map<
    string,
    {
      key: string;
      name: string;
      logo?: string;
      matches: any[];
    }
  >();

  matches.forEach((match) => {
    const competition = match.competition;

    const key =
      competition?.id?.toString() ??
      competition?.name ??
      "other";

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        name: competition?.name ?? "Other Results",
        logo: competition?.logo,
        matches: [],
      });
    }

    groups.get(key)!.matches.push(match);
  });

  return Array.from(groups.values());
}

/* -------------------------------------------------------------------------- */
/* API Date                                                                   */
/* -------------------------------------------------------------------------- */

function formatApiDate(date: Date) {
  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}