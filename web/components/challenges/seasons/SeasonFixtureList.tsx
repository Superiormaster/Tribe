"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ListFilter,
} from "lucide-react";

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
    <section className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays
              className="
                h-4 w-4
                text-indigo-600
                dark:text-indigo-300
              "
            />

            <h2
              className="
                text-sm font-semibold
                text-gray-900
                dark:text-white
              "
            >
              Fixtures
            </h2>
          </div>

          <p
            className="
              mt-1 text-xs
              text-gray-500
              dark:text-white/30
            "
          >
            {selectedDay !== undefined
              ? `Day ${selectedDay} schedule`
              : "Your scheduled season matches"}
          </p>
        </div>

        {selectedDay !== undefined &&
          maxDay !== undefined &&
          onDayChange && (
            <DayNavigator
              day={selectedDay}
              maxDay={maxDay}
              onChange={onDayChange}
            />
          )}
      </div>

      {selectedDay !== undefined &&
        sortedFixtures.length === 0 && (
          <EmptyDay day={selectedDay} />
        )}

      {selectedDay === undefined &&
        sortedFixtures.length === 0 && (
          <EmptyFixtures />
        )}

      <div className="space-y-3">
        {sortedFixtures.map((fixture) => (
          <SeasonFixtureCard
            key={fixture.id}
            fixture={fixture}
            currentUserId={currentUserId}
            onEnter={onEnter}
            entering={enteringFixtureId === fixture.id}
          />
        ))}
      </div>
    </section>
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
    <div
      className="
        flex items-center rounded-xl border
        border-gray-200 bg-gray-50
        p-1

        dark:border-gray-700
        dark:bg-gray-800
      "
    >
      <button
        type="button"
        disabled={!canGoBack}
        onClick={() => onChange(day - 1)}
        className="
          flex h-8 w-8 items-center justify-center rounded-lg
          text-gray-400
          transition
          hover:bg-gray-200 hover:text-gray-900
          disabled:cursor-not-allowed
          disabled:opacity-25

          dark:text-white/35
          dark:hover:bg-gray-700
          dark:hover:text-white
        "
        aria-label="Previous day"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <div
        className="
          min-w-[76px] text-center text-xs font-medium
          text-gray-600

          dark:text-white/60
        "
      >
        Day {day}
      </div>

      <button
        type="button"
        disabled={!canGoForward}
        onClick={() => onChange(day + 1)}
        className="
          flex h-8 w-8 items-center justify-center rounded-lg
          text-gray-400
          transition
          hover:bg-gray-200 hover:text-gray-900
          disabled:cursor-not-allowed
          disabled:opacity-25

          dark:text-white/35
          dark:hover:bg-gray-700
          dark:hover:text-white
        "
        aria-label="Next day"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function EmptyDay({ day }: { day: number }) {
  return (
    <div
      className="
        rounded-3xl border
        border-gray-200 bg-white
        p-8 text-center

        dark:border-gray-800
        dark:bg-gray-900
      "
    >
      <div
        className="
          mx-auto flex h-11 w-11 items-center justify-center
          rounded-2xl border
          border-gray-200 bg-gray-50
          text-gray-400

          dark:border-gray-700
          dark:bg-gray-800
          dark:text-white/25
        "
      >
        <CalendarDays className="h-5 w-5" />
      </div>

      <h3
        className="
          mt-4 text-sm font-semibold
          text-gray-700

          dark:text-white/65
        "
      >
        No fixtures on Day {day}
      </h3>

      <p
        className="
          mt-1 text-xs
          text-gray-500

          dark:text-white/30
        "
      >
        Your season schedule has no match assigned to this day.
      </p>
    </div>
  );
}

function EmptyFixtures() {
  return (
    <div
      className="
        rounded-3xl border
        border-gray-200 bg-white
        p-8 text-center

        dark:border-gray-800
        dark:bg-gray-900
      "
    >
      <div
        className="
          mx-auto flex h-11 w-11 items-center justify-center
          rounded-2xl border
          border-gray-200 bg-gray-50
          text-gray-400

          dark:border-gray-700
          dark:bg-gray-800
          dark:text-white/25
        "
      >
        <ListFilter className="h-5 w-5" />
      </div>

      <h3
        className="
          mt-4 text-sm font-semibold
          text-gray-700

          dark:text-white/65
        "
      >
        No fixtures yet
      </h3>

      <p
        className="
          mt-1 text-xs
          text-gray-500

          dark:text-white/30
        "
      >
        Your season schedule will appear here once fixtures are generated.
      </p>
    </div>
  );
}

function FixtureListSkeleton() {
  return (
    <section className="space-y-4">
      <div>
        <div
          className="
            h-4 w-20 animate-pulse rounded
            bg-gray-200

            dark:bg-gray-800
          "
        />

        <div
          className="
            mt-2 h-3 w-36 animate-pulse rounded
            bg-gray-100

            dark:bg-gray-800/70
          "
        />
      </div>

      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="
            rounded-3xl border
            border-gray-200 bg-white
            p-5

            dark:border-gray-800
            dark:bg-gray-900
          "
        >
          <div className="flex items-center gap-3">
            <div
              className="
                h-11 w-11 animate-pulse rounded-2xl
                bg-gray-100

                dark:bg-gray-800
              "
            />

            <div className="flex-1">
              <div
                className="
                  h-3 w-20 animate-pulse rounded
                  bg-gray-100

                  dark:bg-gray-800
                "
              />

              <div
                className="
                  mt-2 h-4 w-28 animate-pulse rounded
                  bg-gray-200

                  dark:bg-gray-800
                "
              />
            </div>
          </div>

          <div
            className="
              mt-5 h-20 animate-pulse rounded-2xl
              bg-gray-50

              dark:bg-gray-800
            "
          />

          <div className="mt-4 grid grid-cols-2 gap-2">
            <div
              className="
                h-12 animate-pulse rounded-xl
                bg-gray-50

                dark:bg-gray-800
              "
            />

            <div
              className="
                h-12 animate-pulse rounded-xl
                bg-gray-50

                dark:bg-gray-800
              "
            />
          </div>
        </div>
      ))}
    </section>
  );
}