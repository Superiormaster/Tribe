// src/components/sports/MatchScore.tsx

import React from "react";
import AppLink from "@/components/AppLink";
import {
  ChevronRight,
  CircleDot,
  Minus,
  Trophy,
} from "lucide-react-native";
import {
  Image,
  Text,
  View,
} from "react-native";

interface MatchScoreProps {
  homeTeam: {
    id?: string | number;
    name: string;
    shortName?: string;
    logo?: string;
  };
  awayTeam: {
    id?: string | number;
    name: string;
    shortName?: string;
    logo?: string;
  };
  homeScore?: number | null;
  awayScore?: number | null;
  homeHalfTimeScore?: number | null;
  awayHalfTimeScore?: number | null;
  status?: string;
  minute?: number;
  extraMinute?: number;
  competitionName?: string;
  competitionLogo?: string;
  matchDate?: string | Date;
  venue?: string;
  showHalfTimeScore?: boolean;
  showCompetition?: boolean;
  showVenue?: boolean;
  compact?: boolean;
  clickable?: boolean;
  matchHref?: string;
  className?: string;
}

export default function MatchScore({
  homeTeam,
  awayTeam,
  homeScore = null,
  awayScore = null,
  homeHalfTimeScore = null,
  awayHalfTimeScore = null,
  status = "scheduled",
  minute,
  extraMinute,
  competitionName,
  competitionLogo,
  matchDate,
  venue,
  showHalfTimeScore = true,
  showCompetition = true,
  showVenue = true,
  compact = false,
  clickable = true,
  matchHref,
  className = "",
}: MatchScoreProps) {
  const normalizedStatus = normalizeStatus(status);

  const isLive =
    normalizedStatus === "live" ||
    normalizedStatus === "halftime";

  const isFinished =
    normalizedStatus === "finished";

  const isUpcoming =
    normalizedStatus === "scheduled" ||
    normalizedStatus === "delayed";

  const hasScore =
    homeScore !== null &&
    homeScore !== undefined &&
    awayScore !== null &&
    awayScore !== undefined;

  // Preserve these derived states for component behavior/readability.
  void isLive;
  void isFinished;

  const content = (
    <View
      className={[
        "relative overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900",
        className,
      ].join(" ")}
    >
      {/* Decorative background */}
      {!compact && (
        <>
          <View className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-indigo-600/10" />
          <View className="absolute -bottom-28 -left-20 h-56 w-56 rounded-full bg-gray-200/40 dark:bg-gray-800/40" />
        </>
      )}

      <View
        className={[
          "relative",
          compact
            ? "p-4"
            : "px-5 py-6",
        ].join(" ")}
      >
        {/* Competition */}
        {showCompetition && competitionName && (
          <View className="mb-5 flex-row items-center justify-center gap-2">
            {competitionLogo ? (
              <Image
                source={{ uri: competitionLogo }}
                accessibilityLabel={competitionName}
                resizeMode="contain"
                className="h-5 w-5"
              />
            ) : (
              <Trophy
                size={16}
                color="#4f46e5"
              />
            )}

            <Text
              numberOfLines={1}
              className="max-w-[220px] text-center text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400"
            >
              {competitionName}
            </Text>
          </View>
        )}

        {/* Teams + score */}
        <View
          className={[
            "flex-row items-center",
            compact ? "gap-3" : "gap-4",
          ].join(" ")}
        >
          <View className="min-w-0 flex-1">
            <Team
              team={homeTeam}
              align="right"
              compact={compact}
            />
          </View>

          <View
            className={[
              "flex-col items-center",
              compact ? "min-w-[70px]" : "min-w-[80px]",
            ].join(" ")}
          >
            {isUpcoming ? (
              <Text
                className={[
                  "font-extrabold text-gray-400",
                  compact ? "text-lg" : "text-2xl",
                ].join(" ")}
              >
                VS
              </Text>
            ) : (
              <Text
                className={[
                  "font-black tracking-tight text-gray-900 dark:text-white",
                  compact ? "text-2xl" : "text-3xl",
                ].join(" ")}
              >
                {hasScore
                  ? `${homeScore} - ${awayScore}`
                  : "-"}
              </Text>
            )}

            {/* Status */}
            <View className="mt-2">
              <ScoreStatus
                status={normalizedStatus}
                minute={minute}
                extraMinute={extraMinute}
              />
            </View>

            {/* Half time */}
            {showHalfTimeScore &&
              homeHalfTimeScore !== null &&
              awayHalfTimeScore !== null && (
                <Text className="mt-2 text-center text-[10px] font-medium text-gray-400 dark:text-gray-500">
                  HT {homeHalfTimeScore} - {awayHalfTimeScore}
                </Text>
              )}
          </View>

          <View className="min-w-0 flex-1">
            <Team
              team={awayTeam}
              align="left"
              compact={compact}
            />
          </View>
        </View>

        {/* Match metadata */}
        {!compact &&
          (matchDate || (showVenue && venue)) && (
            <View className="mt-6 flex-row flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-gray-100 pt-5 dark:border-gray-800">
              {matchDate && (
                <Text className="text-xs text-gray-500 dark:text-gray-400">
                  {formatDate(matchDate)}
                  {" · "}
                  {formatTime(matchDate)}
                </Text>
              )}

              {showVenue && venue && (
                <Text
                  numberOfLines={1}
                  className="max-w-[240px] text-xs text-gray-500 dark:text-gray-400"
                >
                  {venue}
                </Text>
              )}
            </View>
          )}
      </View>

      {/* Mobile/detail arrow */}
      {clickable && !compact && (
        <View className="absolute right-4 top-4 h-8 w-8 items-center justify-center rounded-full bg-gray-50 dark:bg-gray-800">
          <ChevronRight
            size={16}
            color="#9ca3af"
          />
        </View>
      )}
    </View>
  );

  if (!clickable) {
    return content;
  }

  const href = matchHref ?? undefined;

  if (!href) {
    return content;
  }

  return (
    <AppLink
      href={href}
      className="w-full"
    >
      {content}
    </AppLink>
  );
}

function Team({
  team,
  align,
  compact,
}: {
  team: MatchScoreProps["homeTeam"];
  align: "left" | "right";
  compact: boolean;
}) {
  const logo = (
    <View
      className={[
        "shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-50 p-2 shadow-sm dark:border-gray-700 dark:bg-gray-800",
        compact
          ? "h-10 w-10"
          : "h-14 w-14",
      ].join(" ")}
    >
      {team.logo ? (
        <Image
          source={{ uri: team.logo }}
          accessibilityLabel={team.name}
          resizeMode="contain"
          className="h-full w-full"
        />
      ) : (
        <Text
          className={[
            "font-extrabold text-indigo-600 dark:text-indigo-400",
            compact ? "text-xs" : "text-sm",
          ].join(" ")}
        >
          {team.name.charAt(0)}
        </Text>
      )}
    </View>
  );

  return (
    <View
      className={[
        "flex-row items-center gap-2",
        align === "right"
          ? "justify-end"
          : "justify-start",
      ].join(" ")}
    >
      {align === "right" && (
        <View className="min-w-0 flex-1 items-end">
          <Text
            numberOfLines={1}
            className={[
              "font-bold text-gray-900 dark:text-white",
              compact ? "text-xs" : "text-sm",
            ].join(" ")}
          >
            {team.shortName || team.name}
          </Text>
        </View>
      )}

      {logo}

      {align === "left" && (
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className={[
              "font-bold text-gray-900 dark:text-white",
              compact ? "text-xs" : "text-sm",
            ].join(" ")}
          >
            {team.shortName || team.name}
          </Text>
        </View>
      )}
    </View>
  );
}

function ScoreStatus({
  status,
  minute,
  extraMinute,
}: {
  status: NormalizedStatus;
  minute?: number;
  extraMinute?: number;
}) {
  if (status === "live") {
    return (
      <View className="flex-row items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/40">
        <CircleDot
          size={12}
          color="#4f46e5"
        />

        <Text className="text-[10px] font-extrabold uppercase text-indigo-700 dark:text-indigo-400">
          LIVE
        </Text>

        {minute !== undefined && (
          <Text className="text-[10px] font-extrabold text-indigo-700 dark:text-indigo-400">
            {minute}
            {extraMinute
              ? `+${extraMinute}`
              : ""}
            '
          </Text>
        )}
      </View>
    );
  }

  if (status === "halftime") {
    return (
      <View className="flex-row items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 dark:bg-gray-800">
        <Text className="text-[10px] font-extrabold uppercase text-gray-600 dark:text-gray-300">
          HT
        </Text>
      </View>
    );
  }

  if (status === "finished") {
    return (
      <View className="flex-row items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 dark:bg-gray-800">
        <Text className="text-[10px] font-extrabold uppercase text-gray-600 dark:text-gray-300">
          FT
        </Text>
      </View>
    );
  }

  if (status === "postponed") {
    return (
      <View className="rounded-full bg-gray-100 px-2.5 py-1 dark:bg-gray-800">
        <Text className="text-[10px] font-extrabold uppercase text-gray-600 dark:text-gray-300">
          Postponed
        </Text>
      </View>
    );
  }

  if (status === "cancelled") {
    return (
      <View className="rounded-full bg-gray-100 px-2.5 py-1 dark:bg-gray-800">
        <Text className="text-[10px] font-extrabold uppercase text-gray-600 dark:text-gray-300">
          Cancelled
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-row items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/40">
      <Minus
        size={12}
        color="#4f46e5"
      />

      <Text className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400">
        Upcoming
      </Text>
    </View>
  );
}

type NormalizedStatus =
  | "scheduled"
  | "live"
  | "halftime"
  | "finished"
  | "postponed"
  | "cancelled"
  | "unknown"
  | "delayed";

function normalizeStatus(
  status?: string
): NormalizedStatus {
  if (!status) return "unknown";

  const value = status
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, "_");

  switch (value) {
    case "scheduled":
    case "upcoming":
    case "not_started":
    case "notstarted":
    case "fixture":
      return "scheduled";

    case "live":
    case "in_play":
    case "inplay":
    case "playing":
    case "first_half":
    case "second_half":
      return "live";

    case "halftime":
    case "half_time":
    case "ht":
      return "halftime";

    case "finished":
    case "full_time":
    case "fulltime":
    case "ft":
    case "completed":
      return "finished";

    case "postponed":
      return "postponed";

    case "cancelled":
    case "canceled":
      return "cancelled";

    case "delayed":
      return "delayed";

    default:
      return "unknown";
  }
}

function formatDate(value: string | Date) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value: string | Date) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}