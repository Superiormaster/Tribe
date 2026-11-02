import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  Loader2,
  RefreshCw,
} from "lucide-react-native";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  Image,
} from "react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import UpcomingMatchCard from "@/components/sports/UpcomingMatchCard";
import SportsAd from "@/components/sports/SportsAd";
import { useMatches } from "@/hooks/sports/useMatches";

type DateFilter =
  | "yesterday"
  | "today"
  | "tomorrow";

export default function FixturesPage() {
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
    loading: isLoading,
    error,
    refetch,
  } = useMatches({
    date,
  });

  const fixtures = useMemo(() => {
    return (matches ?? []).filter((match) => {
      const status =
        match.status?.toLowerCase();

      return (
        status !== "finished" &&
        status !== "ft" &&
        status !== "cancelled" &&
        status !== "postponed"
      );
    });
  }, [matches]);

  return (
    <View className="min-h-screen flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Fixtures"
        subtitle="Upcoming football matches and fixtures"
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full">

          {/* Page heading */}
          <View className="mb-6">
            <View className="mb-4 flex-row items-center justify-between gap-4">
              <View className="min-w-0 flex-1">
                <View className="mb-2 flex-row items-center gap-2">
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
                    <CalendarDays
                      size={20}
                      color="#4f46e5"
                    />
                  </View>

                  <Text className="text-2xl font-extrabold text-gray-900 dark:text-white">
                    Fixtures
                  </Text>
                </View>

                <Text className="text-sm text-gray-500 dark:text-gray-400">
                  Find upcoming matches from your
                  favourite competitions.
                </Text>
              </View>

              <Pressable
                onPress={() => refetch?.()}
                disabled={isLoading}
                className={`h-10 flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 dark:border-gray-800 dark:bg-gray-900 ${
                  isLoading ? "opacity-60" : ""
                }`}
              >
                <RefreshCw
                  size={16}
                  color={
                    isLoading
                      ? "#9ca3af"
                      : "#6b7280"
                  }
                />

                <Text className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  Refresh
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Date selector */}
          <View className="mb-6 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
            <View className="flex-row items-center">
              <Pressable
                onPress={() =>
                  setSelectedDate("yesterday")
                }
                className={`flex-1 flex-row items-center justify-center gap-1.5 px-3 py-4 ${
                  selectedDate === "yesterday"
                    ? "bg-indigo-600"
                    : ""
                }`}
              >
                <ChevronLeft
                  size={14}
                  color={
                    selectedDate ===
                    "yesterday"
                      ? "#ffffff"
                      : "#6b7280"
                  }
                />

                <Text
                  className={`text-xs font-bold ${
                    selectedDate === "yesterday"
                      ? "text-white"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  Yesterday
                </Text>
              </Pressable>

              <Pressable
                onPress={() =>
                  setSelectedDate("today")
                }
                className={`flex-1 flex-row items-center justify-center gap-1.5 border-x border-gray-200 px-3 py-4 dark:border-gray-800 ${
                  selectedDate === "today"
                    ? "bg-indigo-600"
                    : ""
                }`}
              >
                <CalendarDays
                  size={14}
                  color={
                    selectedDate === "today"
                      ? "#ffffff"
                      : "#6b7280"
                  }
                />

                <Text
                  className={`text-xs font-bold ${
                    selectedDate === "today"
                      ? "text-white"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  Today
                </Text>
              </Pressable>

              <Pressable
                onPress={() =>
                  setSelectedDate("tomorrow")
                }
                className={`flex-1 flex-row items-center justify-center gap-1.5 px-3 py-4 ${
                  selectedDate === "tomorrow"
                    ? "bg-indigo-600"
                    : ""
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    selectedDate === "tomorrow"
                      ? "text-white"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  Tomorrow
                </Text>

                <ChevronRight
                  size={14}
                  color={
                    selectedDate ===
                    "tomorrow"
                      ? "#ffffff"
                      : "#6b7280"
                  }
                />
              </Pressable>
            </View>
          </View>

          {/* Ad placement */}
          <View className="mb-6">
            <SportsAd />
          </View>

          {/* Results */}
          {isLoading ? (
            <LoadingState />
          ) : error ? (
            <ErrorState
              onRetry={() => refetch?.()}
            />
          ) : fixtures.length === 0 ? (
            <EmptyState />
          ) : (
            <View className="gap-6">
              {groupFixturesByCompetition(
                fixtures
              ).map((group) => (
                <FixtureGroup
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

function FixtureGroup({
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
      {/* Competition heading */}
      <View className="mb-3 flex-row items-center justify-between">
        <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
          <View className="h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white p-1.5 dark:border-gray-800 dark:bg-gray-900">
            {logo ? (
              <Image
                source={{ uri: logo }}
                resizeMode="contain"
                className="h-full w-full"
              />
            ) : (
              <Filter
                size={16}
                color="#4f46e5"
              />
            )}
          </View>

          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="text-sm font-extrabold text-gray-900 dark:text-white"
            >
              {name}
            </Text>

            <Text className="text-[11px] text-gray-400 dark:text-gray-500">
              {matches.length}{" "}
              {matches.length === 1
                ? "fixture"
                : "fixtures"}
            </Text>
          </View>
        </View>
      </View>

      {/* Fixtures */}
      <View className="gap-3">
        {matches.map((match) => (
          <UpcomingMatchCard
            key={match.id}
            match={match}
          />
        ))}
      </View>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="gap-3">
      {Array.from({ length: 6 }).map(
        (_, index) => (
          <View
            key={index}
            className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
          >
            <View className="mb-5 flex-row justify-between">
              <View className="gap-2">
                <View className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-800" />

                <View className="h-2.5 w-20 rounded bg-gray-100 dark:bg-gray-800" />
              </View>

              <View className="h-6 w-16 rounded-full bg-gray-100 dark:bg-gray-800" />
            </View>

            <View className="flex-row items-center justify-between gap-4">
              <View className="flex-1 flex-row items-center justify-end gap-2">
                <View className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />

                <View className="h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-800" />
              </View>

              <View className="h-9 w-12 rounded-xl bg-gray-100 dark:bg-gray-800" />

              <View className="flex-1 flex-row items-center gap-2">
                <View className="h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-800" />

                <View className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />
              </View>
            </View>
          </View>
        )
      )}
    </View>
  );
}

function ErrorState({
  onRetry,
}: {
  onRetry?: () => void;
}) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white px-5 py-12 dark:border-gray-800 dark:bg-gray-900">
      <View className="items-center">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
          <RefreshCw
            size={20}
            color="#6b7280"
          />
        </View>

        <Text className="mt-4 text-center text-base font-bold text-gray-900 dark:text-white">
          Unable to load fixtures
        </Text>

        <Text className="mx-auto mt-2 max-w-md text-center text-sm text-gray-500 dark:text-gray-400">
          We couldn't retrieve the fixtures
          right now. Please try again.
        </Text>

        <Pressable
          onPress={onRetry}
          className="mt-5 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5"
        >
          <RefreshCw
            size={14}
            color="#ffffff"
          />

          <Text className="text-xs font-bold text-white">
            Try again
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function EmptyState() {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white px-5 py-14 dark:border-gray-800 dark:bg-gray-900">
      <View className="items-center">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
          <CalendarDays
            size={24}
            color="#9ca3af"
          />
        </View>

        <Text className="mt-4 text-center text-base font-bold text-gray-900 dark:text-white">
          No fixtures found
        </Text>

        <Text className="mx-auto mt-2 max-w-md text-center text-sm text-gray-500 dark:text-gray-400">
          There are no upcoming matches
          available for the selected date.
        </Text>
      </View>
    </View>
  );
}

function groupFixturesByCompetition(
  matches: any[]
) {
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
    const competition =
      match.competition;

    const key =
      competition?.id?.toString() ??
      competition?.name ??
      "other";

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        name:
          competition?.name ??
          "Other Fixtures",
        logo: competition?.logo,
        matches: [],
      });
    }

    groups.get(key)!.matches.push(match);
  });

  return Array.from(groups.values());
}

function formatApiDate(date: Date) {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}