import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ListFilter,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import type {
  HeadToHeadSeasonFixture,
} from "@/utils/types/challenges";

import SeasonFixtureCard from "./SeasonFixtureCard";

type SeasonFixtureListProps = {
  fixtures: HeadToHeadSeasonFixture[];
  currentUserId?: number;
  selectedDay?: number;
  maxDay?: number;
  onDayChange?: (day: number) => void;
  onEnter?: (fixture: HeadToHeadSeasonFixture) => void;
  enteringFixtureId?: number | null;
  loading?: boolean;
};

export default function SeasonFixtureList({
  fixtures,
  currentUserId,
  selectedDay,
  maxDay,
  onDayChange,
  onEnter,
  enteringFixtureId = null,
  loading = false,
}: SeasonFixtureListProps) {
  if (loading) {
    return <FixtureListSkeleton />;
  }

  const visibleFixtures =
    selectedDay === undefined
      ? fixtures
      : fixtures.filter(
          (fixture) => fixture.season_day === selectedDay,
        );

  const sortedFixtures = [...visibleFixtures].sort(
    (a, b) =>
      a.season_day - b.season_day ||
      a.fixture_number - b.fixture_number ||
      new Date(a.scheduled_at).getTime() -
        new Date(b.scheduled_at).getTime(),
  );

  return (
    <View className="gap-4">
      <View className="gap-4">
        <View>
          <View className="flex-row items-center gap-2">
            <CalendarDays size={16} color="#4F46E5" />

            <Text className="text-sm font-semibold text-gray-900 dark:text-white">
              Fixtures
            </Text>
          </View>

          <Text className="mt-1 text-xs text-gray-500 dark:text-white/30">
            {selectedDay !== undefined
              ? `Day ${selectedDay} schedule`
              : "Your scheduled season matches"}
          </Text>
        </View>

        {selectedDay !== undefined &&
          maxDay !== undefined &&
          onDayChange && (
            <DayNavigator
              day={selectedDay}
              maxDay={maxDay}
              onChange={onDayChange}
            />
          )}
      </View>

      {selectedDay !== undefined &&
        sortedFixtures.length === 0 && (
          <EmptyDay day={selectedDay} />
        )}

      {selectedDay === undefined &&
        sortedFixtures.length === 0 && (
          <EmptyFixtures />
        )}

      <View className="gap-3">
        {sortedFixtures.map((fixture) => (
          <SeasonFixtureCard
            key={fixture.id}
            fixture={fixture}
            currentUserId={currentUserId}
            onEnter={onEnter}
            entering={enteringFixtureId === fixture.id}
          />
        ))}
      </View>
    </View>
  );
}

function DayNavigator({
  day,
  maxDay,
  onChange,
}: {
  day: number;
  maxDay: number;
  onChange: (day: number) => void;
}) {
  const canGoBack = day > 1;
  const canGoForward = day < maxDay;

  return (
    <View className="flex-row items-center self-start rounded-xl border border-gray-200 bg-gray-50 p-1 dark:border-gray-700 dark:bg-gray-800">
      <Pressable
        disabled={!canGoBack}
        onPress={() => onChange(day - 1)}
        accessibilityRole="button"
        accessibilityLabel="Previous day"
        className={[
          "h-8 w-8 items-center justify-center rounded-lg",
          canGoBack ? "active:bg-gray-200 dark:active:bg-gray-700" : "opacity-25",
        ].join(" ")}
      >
        <ChevronLeft size={16} color="#9CA3AF" />
      </Pressable>

      <View className="min-w-[76px] items-center justify-center">
        <Text className="text-xs font-medium text-gray-600 dark:text-white/60">
          Day {day}
        </Text>
      </View>

      <Pressable
        disabled={!canGoForward}
        onPress={() => onChange(day + 1)}
        accessibilityRole="button"
        accessibilityLabel="Next day"
        className={[
          "h-8 w-8 items-center justify-center rounded-lg",
          canGoForward ? "active:bg-gray-200 dark:active:bg-gray-700" : "opacity-25",
        ].join(" ")}
      >
        <ChevronRight size={16} color="#9CA3AF" />
      </Pressable>
    </View>
  );
}

function EmptyDay({ day }: { day: number }) {
  return (
    <View className="rounded-3xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
      <View className="mx-auto h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
        <CalendarDays size={20} color="#9CA3AF" />
      </View>

      <Text className="mt-4 text-center text-sm font-semibold text-gray-700 dark:text-white/65">
        No fixtures on Day {day}
      </Text>

      <Text className="mt-1 text-center text-xs text-gray-500 dark:text-white/30">
        Your season schedule has no match assigned to this day.
      </Text>
    </View>
  );
}

function EmptyFixtures() {
  return (
    <View className="rounded-3xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
      <View className="mx-auto h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
        <ListFilter size={20} color="#9CA3AF" />
      </View>

      <Text className="mt-4 text-center text-sm font-semibold text-gray-700 dark:text-white/65">
        No fixtures yet
      </Text>

      <Text className="mt-1 text-center text-xs text-gray-500 dark:text-white/30">
        Your season schedule will appear here once fixtures are generated.
      </Text>
    </View>
  );
}

function FixtureListSkeleton() {
  return (
    <View className="gap-4">
      <View>
        <View className="h-4 w-20 rounded bg-gray-200 dark:bg-gray-800" />

        <View className="mt-2 h-3 w-36 rounded bg-gray-200 dark:bg-gray-800" />
      </View>

      {Array.from({ length: 3 }).map((_, index) => (
        <View
          key={index}
          className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
        >
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 rounded-2xl bg-gray-200 dark:bg-gray-800" />

            <View className="flex-1">
              <View className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />

              <View className="mt-2 h-4 w-28 rounded bg-gray-200 dark:bg-gray-800" />
            </View>
          </View>

          <View className="mt-5 h-20 rounded-2xl bg-gray-100 dark:bg-gray-800" />

          <View className="mt-4 flex-row gap-2">
            <View className="h-12 flex-1 rounded-xl bg-gray-100 dark:bg-gray-800" />

            <View className="h-12 flex-1 rounded-xl bg-gray-100 dark:bg-gray-800" />
          </View>
        </View>
      ))}
    </View>
  );
}