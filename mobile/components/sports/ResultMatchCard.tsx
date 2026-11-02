import React from "react";
import {
  CalendarDays,
  CheckCircle2,
} from "lucide-react-native";
import {
  Image,
  Text,
  View,
} from "react-native";

interface ResultMatchCardProps {
  match: any;
}

export default function ResultMatchCard({
  match,
}: ResultMatchCardProps) {
  const homeTeam =
    match?.home_team ??
    match?.homeTeam ??
    match?.home ??
    {};

  const awayTeam =
    match?.away_team ??
    match?.awayTeam ??
    match?.away ??
    {};

  const homeName =
    homeTeam?.name ??
    match?.home_team_name ??
    "Home";

  const awayName =
    awayTeam?.name ??
    match?.away_team_name ??
    "Away";

  const homeLogo =
    homeTeam?.logo ??
    homeTeam?.image ??
    homeTeam?.crest ??
    null;

  const awayLogo =
    awayTeam?.logo ??
    awayTeam?.image ??
    awayTeam?.crest ??
    null;

  const homeScore =
    match?.home_score ??
    match?.homeScore ??
    match?.scores?.home ??
    0;

  const awayScore =
    match?.away_score ??
    match?.awayScore ??
    match?.scores?.away ??
    0;

  const dateValue =
    match?.date ??
    match?.match_date ??
    match?.start_time ??
    match?.kickoff;

  const formattedDate = dateValue
    ? new Date(dateValue).toLocaleDateString(
        "en-NG",
        {
          day: "numeric",
          month: "short",
          year: "numeric",
        }
      )
    : null;

  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <CheckCircle2
            size={14}
            color="#22C55E"
          />

          <Text className="text-[10px] font-bold uppercase tracking-wide text-gray-400 dark:text-gray-500">
            Full Time
          </Text>
        </View>

        {formattedDate && (
          <View className="flex-row items-center gap-1">
            <CalendarDays
              size={12}
              color="#9CA3AF"
            />

            <Text className="text-[10px] text-gray-400 dark:text-gray-500">
              {formattedDate}
            </Text>
          </View>
        )}
      </View>

      {/* Teams */}
      <View className="flex-row items-center gap-3">
        {/* Home */}
        <View className="min-w-0 flex-1 items-center">
          <View className="h-12 w-12 items-center justify-center">
            {homeLogo ? (
              <Image
                source={{ uri: homeLogo }}
                resizeMode="contain"
                className="h-10 w-10"
              />
            ) : (
              <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                <Text className="text-xs font-bold text-gray-400">
                  {homeName
                    .slice(0, 2)
                    .toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          <Text
            numberOfLines={1}
            className="mt-2 w-full text-center text-xs font-bold text-gray-900 dark:text-white"
          >
            {homeName}
          </Text>
        </View>

        {/* Score */}
        <View className="items-center justify-center">
          <View className="flex-row items-center gap-2">
            <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
              {homeScore}
            </Text>

            <Text className="text-xl font-extrabold text-gray-300 dark:text-gray-600">
              -
            </Text>

            <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
              {awayScore}
            </Text>
          </View>
        </View>

        {/* Away */}
        <View className="min-w-0 flex-1 items-center">
          <View className="h-12 w-12 items-center justify-center">
            {awayLogo ? (
              <Image
                source={{ uri: awayLogo }}
                resizeMode="contain"
                className="h-10 w-10"
              />
            ) : (
              <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                <Text className="text-xs font-bold text-gray-400">
                  {awayName
                    .slice(0, 2)
                    .toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          <Text
            numberOfLines={1}
            className="mt-2 w-full text-center text-xs font-bold text-gray-900 dark:text-white"
          >
            {awayName}
          </Text>
        </View>
      </View>
    </View>
  );
}