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

interface LiveMatchCardProps {
  match: Match;
  href?: string;
  className?: string;
  showCompetition?: boolean;
  showVenue?: boolean;
  compact?: boolean;
}

export default function LiveMatchCard({
  match,
  href,
  className = "",
  showCompetition = true,
  showVenue = false,
  compact = false,
}: LiveMatchCardProps) {
  const matchHref =
    href ?? `/sports/matches/${match.id}`;

  const homeScore = match.score?.home ?? 0;
  const awayScore = match.score?.away ?? 0;

  return (
    <AppLink
      href={matchHref}
      className={`w-full ${className}`}
    >
      <View className="relative w-full overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {/* Live indicator strip */}
        <View className="absolute left-0 right-0 top-0 h-1 bg-indigo-600" />

        <View
          className={
            compact
              ? "p-4"
              : "p-4"
          }
        >
          {/* Header */}
          <View className="mb-4 flex-row items-start justify-between gap-3">
            <View className="min-w-0 flex-1">
              {showCompetition &&
                match.competition && (
                  <View className="flex-row items-center gap-1.5">
                    {match.competition.logo ? (
                      <Image
                        source={{
                          uri: match.competition.logo,
                        }}
                        resizeMode="contain"
                        className="h-4 w-4 shrink-0"
                      />
                    ) : (
                      <Trophy
                        size={14}
                        color="#4f46e5"
                      />
                    )}

                    <Text
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      className="flex-1 text-xs font-bold text-gray-500 dark:text-gray-400"
                    >
                      {match.competition.shortName ||
                        match.competition.name}
                    </Text>
                  </View>
                )}
            </View>

            {/* LIVE badge */}
            <View className="shrink-0 flex-row items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/40">
              <CircleDot
                size={12}
                color="#4f46e5"
              />

              <Text className="text-[10px] font-extrabold uppercase text-indigo-700 dark:text-indigo-400">
                LIVE
              </Text>
            </View>
          </View>

          {/* Teams and score */}
          <View className="flex-row items-center gap-3">
            <Team
              name={match.homeTeam.name}
              logo={match.homeTeam.logo}
              score={homeScore}
              align="right"
              compact={compact}
            />

            <View className="w-16 shrink-0 items-center">
              {/* Score */}
              <Text
                className={[
                  "font-black tracking-tight text-gray-900 dark:text-white",
                  compact ? "text-xl" : "text-2xl",
                ].join(" ")}
              >
                {homeScore} - {awayScore}
              </Text>

              {/* Match minute */}
              <View className="mt-1.5 flex-row items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 dark:bg-indigo-950/40">
                <Activity
                  size={12}
                  color="#4f46e5"
                />

                <Text className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400">
                  {getMinute(match)}
                </Text>
              </View>
            </View>

            <Team
              name={match.awayTeam.name}
              logo={match.awayTeam.logo}
              score={awayScore}
              align="left"
              compact={compact}
            />
          </View>

          {/* Venue */}
          {showVenue && match.venue && (
            <View className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
              <Text className="text-center text-[11px] text-gray-400 dark:text-gray-500">
                {match.venue}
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
                  color="#4f46e5"
                />
              </View>
            </View>
          )}
        </View>
      </View>
    </AppLink>
  );
}

function Team({
  name,
  logo,
  score,
  align,
  compact,
}: {
  name: string;
  logo?: string;
  score: number;
  align: "left" | "right";
  compact: boolean;
}) {
  return (
    <View
      className={[
        "min-w-0 flex-1 flex-row items-center gap-2",
        align === "right"
          ? "justify-end"
          : "justify-start",
      ].join(" ")}
    >
      {align === "right" && (
        <TeamName
          name={name}
          score={score}
          compact={compact}
          align={align}
        />
      )}

      <View
        className={[
          "shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-50 p-1.5 dark:border-gray-700 dark:bg-gray-800",
          compact ? "h-9 w-9" : "h-11 w-11",
        ].join(" ")}
      >
        {logo ? (
          <Image
            source={{ uri: logo }}
            accessibilityLabel={name}
            resizeMode="contain"
            className="h-full w-full"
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
          score={score}
          compact={compact}
          align={align}
        />
      )}
    </View>
  );
}

function TeamName({
  name,
  score,
  compact,
  align,
}: {
  name: string;
  score: number;
  compact: boolean;
  align: "left" | "right";
}) {
  void score;

  return (
    <View
      className={[
        "min-w-0 flex-1",
        align === "right"
          ? "items-end"
          : "items-start",
      ].join(" ")}
    >
      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        className={[
          "font-bold text-gray-900 dark:text-white",
          compact ? "text-xs" : "text-xs",
        ].join(" ")}
      >
        {name}
      </Text>
    </View>
  );
}

function getMinute(match: Match) {
  const rawMatch = match as Match & {
    minute?: number;
    elapsed?: number;
    extraMinute?: number;
    period?: string;
  };

  const minute =
    rawMatch.minute ??
    rawMatch.elapsed;

  const extraMinute =
    rawMatch.extraMinute;

  if (rawMatch.period) {
    const period =
      rawMatch.period.toLowerCase();

    if (
      period.includes("half") &&
      period.includes("time")
    ) {
      return "HT";
    }
  }

  if (minute === undefined) {
    return "LIVE";
  }

  return `${minute}${
    extraMinute
      ? `+${extraMinute}`
      : ""
  }'`;
}