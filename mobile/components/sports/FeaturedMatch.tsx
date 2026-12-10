import AppLink from "@/components/AppLink";

import {
  ArrowRight,
  CalendarDays,
  Clock,
} from "lucide-react-native";

import {
  Image,
  ScrollView,
  Text,
  View,
} from "react-native";

import type {
  FeaturedMatch as FeaturedMatchType,
} from "@/utils/sports/types/sports";

interface FeaturedMatchProps {
  featured?: FeaturedMatchType[];
  loading?: boolean;
  className?: string;
}

type MatchCategory = "live" | "upcoming" | "finished" | "unavailable";

function getMatchCategory(
  match: FeaturedMatchType["match"]
): MatchCategory {
  const statuses = [
    match.status,
    match.status_short,
    match.status_long,
  ]
    .filter(Boolean)
    .map((status) =>
      String(status).trim().toLowerCase().replace(/[-\s]+/g, "_")
    );

  const unavailableStatuses = [
    "pst", "postp", "postponed",
    "susp", "suspended",
    "canc", "cancelled", "canceled",
    "abd", "abandoned",
  ];

  const finishedStatuses = [
    "ft", "aet", "pen",
    "finished", "full_time",
    "match_finished", "awarded", "walkover",
  ];

  const liveStatuses = [
    "1h", "ht", "2h", "et", "bt", "p",
    "live", "in_play", "playing",
    "first_half", "half_time",
    "second_half", "extra_time",
    "break", "penalty",
  ];

  if (
    match.is_postponed ||
    statuses.some((status) => unavailableStatuses.includes(status))
  ) {
    return "unavailable";
  }

  if (
    match.is_finished ||
    statuses.some((status) => finishedStatuses.includes(status))
  ) {
    return "finished";
  }

  if (
    match.is_live ||
    statuses.some((status) => liveStatuses.includes(status))
  ) {
    return "live";
  }

  const kickoff = new Date(match.kickoff_at || "").getTime();

  if (Number.isFinite(kickoff) && kickoff > Date.now()) {
    return "upcoming";
  }

  return "unavailable";
}

function formatDate(kickoffAt?: string, fallbackDate?: string) {
  const value = new Date(kickoffAt || fallbackDate || "");

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  });
}

function formatTime(kickoffAt?: string, fallbackDate?: string) {
  const value = new Date(kickoffAt || fallbackDate || "");

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Lagos",
  });
}

export default function FeaturedMatch({
  featured = [],
  loading = false,
  className = "",
}: FeaturedMatchProps) {
  if (loading) {
    return <LoadingState />;
  }

  const filteredFeatured = featured.filter((item) => {
    const category = getMatchCategory(item.match);

    return (
      category === "live" ||
      category === "upcoming" ||
      category === "finished"
    );
  });

  if (!filteredFeatured.length) {
    return null;
  }

  return (
    <View className={className}>
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-lg font-extrabold text-gray-900 dark:text-white">
            Featured Matches
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Popular football matches to follow
          </Text>
        </View>

        <View className="rounded-full bg-indigo-50 px-3 py-1 dark:bg-indigo-950/40">
          <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
            {filteredFeatured.length} Matches
          </Text>
        </View>
      </View>

      {/* Horizontal matches */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          gap: 16,
          paddingBottom: 8,
        }}
      >
        {filteredFeatured.map((item) => (
          <MatchCard
            key={item.match.id}
            item={item}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function MatchCard({
  item,
}: {
  item: FeaturedMatchType;
}) {
  const { match } = item;

  const category = getMatchCategory(match);

  const isLive = category === "live";
  const isFinished = category === "finished";

  return (
    <View className="w-[290px] overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">

      {/* Competition */}
      <View className="flex-row items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">
        <View className="mr-2 flex-1 flex-row items-center gap-2">
          {match.competition.logo_url ? (
            <Image
              source={{ uri: match.competition.logo_url }}
              className="h-6 w-6"
              resizeMode="contain"
            />
          ) : null}

          <Text
            numberOfLines={1}
            className="flex-1 text-xs font-bold text-gray-600 dark:text-gray-300"
          >
            {match.competition.short_name ||
              match.competition.name}
          </Text>
        </View>

        {isLive ? (
          <View className="flex-row items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 dark:bg-red-950/30">
            <View className="h-1.5 w-1.5 rounded-full bg-red-500" />

            <Text className="text-[10px] font-bold uppercase text-red-600 dark:text-red-400">
              LIVE
            </Text>
          </View>
        ) : isFinished ? (
          <View className="rounded-full bg-gray-100 px-2.5 py-1 dark:bg-gray-800">
            <Text className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
              FT
            </Text>
          </View>
        ) : (
          <View className="rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/40">
            <Text className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
              UPCOMING
            </Text>
          </View>
        )}
      </View>

      {/* Teams */}
      <View className="px-4 py-5">
        <View className="flex-row items-center gap-2">

          <Team
            name={match.homeTeam.name}
            logo={match.homeTeam.logo_url ?? undefined}
          />

          {/* Score */}
          <View className="min-w-[65px] flex-col items-center">
            {match.score ? (
              <Text className="text-2xl font-black text-gray-900 dark:text-white">
                {match.score.home}
                <Text className="mx-1 text-gray-300"> - </Text>
                {match.score.away}
              </Text>
            ) : (
              <Text className="text-lg font-black text-gray-400">
                VS
              </Text>
            )}

            {isLive && (
              <Text className="mt-1 text-[10px] font-bold text-red-500">
                {(match.live_clock?.minute ?? match.elapsed_minutes) != null
                  ? `${match.live_clock?.minute ?? match.elapsed_minutes}'`
                  : "LIVE"}
              </Text>
            )}

            {isFinished && (
              <Text className="mt-1 text-[10px] font-bold text-gray-400">
                FULL TIME
              </Text>
            )}

            {!isLive && !isFinished && (
              <Text className="mt-1 text-[10px] font-semibold text-gray-400">
                VS
              </Text>
            )}
          </View>

          <Team
            name={match.awayTeam.name}
            logo={match.awayTeam.logo_url ?? undefined}
          />

        </View>

        {/* Match details */}
        <View className="mt-5 flex-row flex-wrap items-center justify-center gap-3">
          <View className="flex-row items-center gap-1">
            <CalendarDays size={14} color="#6366f1" />

            <Text className="text-[11px] text-gray-500 dark:text-gray-400">
              {formatDate(match.kickoff_at)}
            </Text>
          </View>

          {!isLive && !isFinished && (
            <View className="flex-row items-center gap-1">
              <Clock size={14} color="#6366f1" />

              <Text className="text-[11px] text-gray-500 dark:text-gray-400">
                {formatTime(match.kickoff_at)}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Action */}
      <View className="mt-auto border-t border-gray-100 p-3 dark:border-gray-800">
        <AppLink
          href={`/sports/matches/${match.id}`}
          className="flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3"
        >
          <Text className="text-xs font-bold text-white">
            {isLive
              ? "Follow Live Match"
              : isFinished
                ? "View Result"
                : "Match Preview"}
          </Text>

          <ArrowRight size={14} color="#ffffff" />
        </AppLink>
      </View>
    </View>
  );
}

function Team({
  name,
  logo,
}: {
  name: string;
  logo?: string;
}) {
  return (
    <View className="min-w-0 flex-1 flex-col items-center gap-2">
      <View className="h-14 w-14 items-center justify-center rounded-xl border border-gray-100 bg-gray-50 p-2 dark:border-gray-800 dark:bg-gray-950">
        {logo ? (
          <Image
            source={{ uri: logo }}
            className="h-full w-full"
            resizeMode="contain"
          />
        ) : (
          <Text className="text-xl font-black text-indigo-600">
            {name.charAt(0)}
          </Text>
        )}
      </View>

      <Text
        numberOfLines={1}
        className="w-full text-center text-xs font-bold text-gray-900 dark:text-white"
      >
        {name}
      </Text>
    </View>
  );
}

function LoadingState() {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        gap: 16,
      }}
    >
      {[1, 2, 3].map((item) => (
        <View
          key={item}
          className="h-64 w-[290px] rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900"
        />
      ))}
    </ScrollView>
  );
}