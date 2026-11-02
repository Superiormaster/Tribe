// src/components/sports/FeaturedMatch.tsx

import React from "react";

import AppLink from "@/components/AppLink";

import {
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
  Trophy,
} from "lucide-react-native";

import {
  Image,
  Text,
  View,
} from "react-native";

import type {
  FeaturedMatch as FeaturedMatchType,
} from "@/utils/sports/types/sports";

interface FeaturedMatchProps {
  featured?: FeaturedMatchType;
  loading?: boolean;
  className?: string;
}

function formatDate(date: string) {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return date;
  }

  return value.toLocaleDateString("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function formatTime(
  date: string,
  kickoffTime?: string
) {
  if (kickoffTime) {
    return kickoffTime;
  }

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function FeaturedMatch({
  featured,
  loading = false,
  className = "",
}: FeaturedMatchProps) {
  if (loading) {
    return <LoadingState />;
  }

  if (!featured) {
    return null;
  }

  const { match, title, description } = featured;

  const isLive =
    match.status === "live" ||
    match.status === "halftime";

  const isFinished =
    match.status === "finished";

  return (
    <View
      className={[
        "relative overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900",
        className,
      ].join(" ")}
    >
      {match.competition.logo && (
        <View className="absolute right-6 top-6 z-10 h-12 w-12 items-center justify-center rounded-xl border border-gray-200 bg-white/90 p-2 dark:border-gray-700 dark:bg-gray-900/90">
          <Image
            source={{
              uri: match.competition.logo,
            }}
            className="h-full w-full"
            resizeMode="contain"
          />
        </View>
      )}

      <View className="relative overflow-hidden bg-gray-50 px-5 py-6 dark:bg-gray-950">
        {/* Decorative background circles */}
        <View className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-indigo-600/10" />

        <View className="absolute -bottom-24 -left-16 h-48 w-48 rounded-full bg-gray-200/60 dark:bg-gray-800/50" />

        <View className="relative">
          <View className="flex-row flex-wrap items-center gap-2">
            <View className="flex-row items-center gap-1.5 rounded-full bg-white px-3 py-1.5 dark:bg-gray-900">
              <Trophy
                size={14}
                color="#4f46e5"
              />

              <Text className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                {match.competition.shortName ||
                  match.competition.name}
              </Text>
            </View>

            {isLive && (
              <View className="flex-row items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 dark:bg-red-950/30">
                <View className="h-1.5 w-1.5 rounded-full bg-red-600 dark:bg-red-400" />

                <Text className="text-xs font-bold uppercase tracking-wide text-red-600 dark:text-red-400">
                  Live
                </Text>
              </View>
            )}

            {isFinished && (
              <View className="rounded-full bg-gray-200 px-3 py-1.5 dark:bg-gray-800">
                <Text className="text-xs font-bold uppercase tracking-wide text-gray-600 dark:text-gray-300">
                  Full Time
                </Text>
              </View>
            )}
          </View>

          {title && (
            <Text className="mt-5 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
              {title}
            </Text>
          )}

          {description && (
            <Text className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
              {description}
            </Text>
          )}

          <View className="mt-7 flex-row items-center gap-4">
            <Team
              name={match.homeTeam.name}
              logo={match.homeTeam.logo}
              align="right"
            />

            <View className="min-w-[80px] flex-1 items-center">
              {match.score ? (
                <Text className="text-3xl font-black tracking-tight text-gray-900 dark:text-white">
                  {match.score.home}
                  <Text className="text-gray-300 dark:text-gray-600">
                    {"  -  "}
                  </Text>
                  {match.score.away}
                </Text>
              ) : (
                <Text className="text-lg font-bold text-gray-400 dark:text-gray-500">
                  VS
                </Text>
              )}

              <Text className="mt-1 text-xs font-medium uppercase tracking-wide text-gray-400 dark:text-gray-500">
                {isLive &&
                match.minute !== undefined
                  ? `${match.minute}'`
                  : isFinished
                    ? "FT"
                    : "Upcoming"}
              </Text>
            </View>

            <Team
              name={match.awayTeam.name}
              logo={match.awayTeam.logo}
              align="left"
            />
          </View>

          <View className="mt-7 flex-row flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <View className="flex-row items-center gap-1.5">
              <CalendarDays
                size={16}
                color="#4f46e5"
              />

              <Text className="text-xs text-gray-500 dark:text-gray-400">
                {formatDate(match.date)}
              </Text>
            </View>

            <View className="flex-row items-center gap-1.5">
              <Clock
                size={16}
                color="#4f46e5"
              />

              <Text className="text-xs text-gray-500 dark:text-gray-400">
                {formatTime(
                  match.date,
                  match.kickoffTime
                )}
              </Text>
            </View>

            {match.venue && (
              <View className="flex-row items-center gap-1.5">
                <MapPin
                  size={16}
                  color="#4f46e5"
                />

                <Text
                  className="max-w-[180px] text-xs text-gray-500 dark:text-gray-400"
                  numberOfLines={1}
                >
                  {match.venue}
                </Text>
              </View>
            )}
          </View>

          <View className="mt-7 items-center">
            <AppLink
              href={`/sports/matches/${match.id}`}
              className="flex-row items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3"
            >
              <Text className="text-sm font-bold text-white">
                {isLive
                  ? "Follow Live Match"
                  : isFinished
                    ? "View Match"
                    : "Match Preview"}
              </Text>

              <ArrowRight
                size={16}
                color="#ffffff"
              />
            </AppLink>
          </View>
        </View>
      </View>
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
      className={[
        "min-w-0 flex-1 items-center gap-3",
        align === "right"
          ? "items-end"
          : "items-start",
      ].join(" ")}
    >
      <View className="h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-white p-2 dark:border-gray-700 dark:bg-gray-900">
        {logo ? (
          <Image
            source={{ uri: logo }}
            accessibilityLabel={name}
            className="h-full w-full"
            resizeMode="contain"
          />
        ) : (
          <Text className="text-xl font-black text-indigo-600 dark:text-indigo-400">
            {name.charAt(0)}
          </Text>
        )}
      </View>

      <Text
        className={[
          "max-w-[130px] text-center text-sm font-bold text-gray-900 dark:text-white",
          align === "right"
            ? "text-right"
            : "text-left",
        ].join(" ")}
        numberOfLines={2}
        ellipsizeMode="tail"
      >
        {name}
      </Text>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="overflow-hidden rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
      <View className="h-7 w-40 rounded-full bg-gray-200 dark:bg-gray-800" />

      <View className="mt-7 flex-row items-center gap-4">
        <View className="flex-1 items-center gap-3">
          <View className="h-20 w-20 rounded-2xl bg-gray-200 dark:bg-gray-800" />

          <View className="h-4 w-24 rounded bg-gray-200 dark:bg-gray-800" />
        </View>

        <View className="h-10 w-20 rounded bg-gray-200 dark:bg-gray-800" />

        <View className="flex-1 items-center gap-3">
          <View className="h-20 w-20 rounded-2xl bg-gray-200 dark:bg-gray-800" />

          <View className="h-4 w-24 rounded bg-gray-200 dark:bg-gray-800" />
        </View>
      </View>

      <View className="mx-auto mt-7 h-4 w-56 rounded bg-gray-200 dark:bg-gray-800" />

      <View className="mx-auto mt-6 h-11 w-40 rounded-xl bg-gray-200 dark:bg-gray-800" />
    </View>
  );
}