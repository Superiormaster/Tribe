// src/components/sports/ResultMatchCard.tsx

import {
  Image,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";
import type { Match } from "@/utils/sports/types/sports";

import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
} from "lucide-react-native";

interface ResultMatchCardProps {
  match: Match;
}

export default function ResultMatchCard({
  match,
}: ResultMatchCardProps) {
  const homeName = match.homeTeam.name;
  const awayName = match.awayTeam.name;

  const homeLogo = match.homeTeam.logo_url;
  const awayLogo = match.awayTeam.logo_url;

  const homeScore = match.home_score ?? "—";
  const awayScore = match.away_score ?? "—";

  const dateValue = match.kickoff_at;

  const formattedDate = dateValue
    ? new Date(dateValue).toLocaleDateString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Africa/Lagos",
      })
    : null;

  const matchId = match.id;

  return (
    <AppLink
      href={`/sports/matches/${matchId}`}
      className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
    >
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <CheckCircle2
            size={14}
            color="#22C55E"
          />

          <Text className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
            Full Time
          </Text>
        </View>

        {formattedDate ? (
          <View className="flex-row items-center gap-1">
            <CalendarDays
              size={12}
              color="#9CA3AF"
            />

            <Text className="text-[10px] text-gray-400">
              {formattedDate}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Teams and Score */}
      <View className="flex-row items-center gap-3">
        {/* Home */}
        <View className="min-w-0 flex-1 items-center">
          <View className="h-12 w-12 items-center justify-center">
            {homeLogo ? (
              <Image
                source={{ uri: homeLogo }}
                accessibilityLabel={homeName}
                resizeMode="contain"
                className="h-10 w-10"
              />
            ) : (
              <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                <Text className="text-xs font-bold text-gray-400">
                  {String(homeName).slice(0, 2).toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          <Text
            className="mt-2 text-center text-xs font-bold text-gray-900 dark:text-white"
            numberOfLines={1}
          >
            {homeName}
          </Text>
        </View>

        {/* Score */}
        <View className="flex-row items-center gap-2">
          <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
            {homeScore}
          </Text>

          <Text className="text-gray-300 dark:text-gray-600">
            -
          </Text>

          <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
            {awayScore}
          </Text>
        </View>

        {/* Away */}
        <View className="min-w-0 flex-1 items-center">
          <View className="h-12 w-12 items-center justify-center">
            {awayLogo ? (
              <Image
                source={{ uri: awayLogo }}
                accessibilityLabel={awayName}
                resizeMode="contain"
                className="h-10 w-10"
              />
            ) : (
              <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                <Text className="text-xs font-bold text-gray-400">
                  {String(awayName).slice(0, 2).toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          <Text
            className="mt-2 text-center text-xs font-bold text-gray-900 dark:text-white"
            numberOfLines={1}
          >
            {awayName}
          </Text>
        </View>
      </View>

      {/* Footer */}
      <View className="mt-4 flex-row items-center justify-end border-t border-gray-100 pt-3 dark:border-gray-800">
        <View className="flex-row items-center gap-1">
          <Text className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            Match details
          </Text>

          <ChevronRight
            size={14}
            color="#4F46E5"
          />
        </View>
      </View>
    </AppLink>
  );
}