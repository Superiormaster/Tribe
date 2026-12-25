// src/components/sports/LiveMatchCard.tsx

import AppLink from "@/components/AppLink";

import {
  Activity,
  ChevronRight,
  CircleDot,
  Trophy,
} from "lucide-react-native";

import {
  Image,
  Text,
  View,
} from "react-native";

import type { Match } from "@/utils/sports/types/sports";
import { normalizeImageUri } from "@/utils/normalizeImageUri";

import {
  getLiveElapsed,
} from "@/utils/sports/liveTime";

interface LiveMatchCardProps {
  match: Match;
  href?: string;
  now?: number;
  className?: string;
  showCompetition?: boolean;
  showVenue?: boolean;
  compact?: boolean;
}

export default function LiveMatchCard({
  match,
  href,
  now = Date.now(),
  className = "",
  showCompetition = true,
  showVenue = false,
  compact = false,
}: LiveMatchCardProps) {
  const matchHref = href ?? `/sports/matches/${match.id}`;

  const homeScore = match.score?.home ?? 0;
  const awayScore = match.score?.away ?? 0;
  const competitionLogo = normalizeImageUri(
    match.competition?.logo_url
  );

  return (
    <AppLink
      href={matchHref}
      className={`overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 ${className ?? ""}`}
    >
      {/* Live indicator strip */}
      <View className="h-1 bg-indigo-600" />

      <View className={compact ? "p-4" : "p-4"}>
        {/* Header */}
        <View className="mb-4 flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1">
            {showCompetition && match.competition && (
              <View className="flex-row items-center gap-1.5">
                {competitionLogo ? (
                  <Image
                    source={{ uri: competitionLogo }}
                    className="h-4 w-4 shrink-0"
                    resizeMode="contain"
                  />
                ) : (
                  <Trophy size={14} color="#6366f1" />
                )}

                <Text
                  numberOfLines={1}
                  className="flex-shrink text-xs font-bold text-gray-500 dark:text-gray-400"
                >
                  {match.competition.short_name ||
                    match.competition.name}
                </Text>

                {match.competition.country?.name &&
                  match.competition.country.name !== "World" && (
                    <Text
                      numberOfLines={1}
                      className="text-xs font-medium text-gray-400 dark:text-gray-500"
                    >
                      · {match.competition.country.name}
                    </Text>
                  )}
              </View>
            )}
          </View>

          {/* LIVE badge */}
          <View className="flex-row shrink-0 items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/40">
            <CircleDot
              size={12}
              color="#6366f1"
            />

            <Text className="text-[10px] font-extrabold uppercase text-indigo-700 dark:text-indigo-400">
              LIVE
            </Text>
          </View>
        </View>

        {/* Teams and score */}
        <View className="flex-row items-center gap-2">
          <Team
            name={match.homeTeam.name}
            logo={match.homeTeam.logo_url ?? undefined}
            score={homeScore}
            align="right"
            compact={compact}
          />

          {/* Score and minute */}
          <View className="min-w-[64px] flex-col items-center">
            <Text
              className={`font-black tracking-tight text-gray-900 dark:text-white ${
                compact ? "text-xl" : "text-2xl"
              }`}
            >
              {homeScore} - {awayScore}
            </Text>

            <View className="mt-1.5 flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 dark:bg-indigo-950/40">
              <CircleDot className="h-3 w-3 animate-pulse text-indigo-600 dark:text-indigo-400" />
            
              <Text className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400">
                LIVE
              </Text>
            </Text>
            {/*}
            <View className="mt-1.5 flex-row items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 dark:bg-indigo-950/40">
              <Activity
                size={12}
                color="#6366f1"
              />

              <LiveMinute
                now={now}
                match={match}
              />
            </View>*/}
          </View>

          <Team
            name={match.awayTeam.name}
            logo={match.awayTeam.logo_url ?? undefined}
            score={awayScore}
            align="left"
            compact={compact}
          />
        </View>

        {/* Venue */}
        {showVenue && match.venue_name && (
          <View className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
            <Text className="text-center text-[11px] text-gray-400 dark:text-gray-500">
              {match.venue_name}
            </Text>
          </View>
        )}

        {/* Footer */}
        {!compact && (
          <View className="mt-4 flex-row items-center justify-end">
            <View className="flex-row items-center gap-1">
              <Text className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                Follow match
              </Text>

              <ChevronRight
                size={14}
                color="#6366f1"
              />
            </View>
          </View>
        )}
      </View>
    </AppLink>
  );
}

function Team({
  name,
  logo,
  align,
  compact,
}: {
  name: string;
  logo?: string;
  score: number;
  align: "left" | "right";
  compact: boolean;
}) {
  const normalizedLogo = normalizeImageUri(logo);
  
  return (
    <View
      className={`min-w-0 flex-1 flex-row items-center gap-2 ${
        align === "right"
          ? "justify-end"
          : "justify-start"
      }`}
    >
      {align === "right" && (
        <TeamName
          name={name}
          compact={compact}
        />
      )}

      <View
        className={`shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-50 p-1.5 dark:border-gray-700 dark:bg-gray-800 ${
          compact ? "h-9 w-9" : "h-11 w-11"
        }`}
      >
        {normalizedLogo ? (
          <Image
            source={{ uri: normalizedLogo }}
            className="h-full w-full"
            resizeMode="contain"
          />
        ) : (
          <Text className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
            {name.charAt(0)}
          </Text>
        )}
      </View>

      {align === "left" && (
        <TeamName
          name={name}
          compact={compact}
        />
      )}
    </View>
  );
}

function TeamName({
  name,
  compact,
}: {
  name: string;
  compact: boolean;
}) {
  return (
    <View className="min-w-0 flex-1">
      <Text
        numberOfLines={1}
        className={`font-bold text-gray-900 dark:text-white ${
          compact
            ? "text-xs"
            : "text-xs"
        }`}
      >
        {name}
      </Text>
    </View>
  );
}

function LiveMinute({
  match,
  now,
}: {
  match: Match;
  now?: number;
}) {
  const liveTime = getLiveElapsed(match, now);

  return (
    <Text className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400">
      {liveTime.label}
    </Text>
  );
}