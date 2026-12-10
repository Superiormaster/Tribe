// src/components/sports/MatchCard.tsx

import AppLink from "@/components/AppLink";

import {
  CalendarDays,
  ChevronRight,
  CircleDot,
  Clock3,
  Trophy,
} from "lucide-react-native";

import {
  Image,
  Text,
  View,
} from "react-native";

import type {
  Match,
} from "@/utils/sports/types/sports";

interface MatchCardProps {
  match: Match;
  href?: string;
  className?: string;
  showCompetition?: boolean;
  showVenue?: boolean;
  compact?: boolean;
}

export default function MatchCard({
  match,
  href,
  className = "",
  showCompetition = true,
  showVenue = false,
  compact = false,
}: MatchCardProps) {
  const matchHref =
    href ?? `/sports/matches/${match.id}`;

  const status = normalizeStatus(match.status);

  const isLive =
    status === "live" || status === "halftime";

  const isFinished = status === "finished";

  const isUpcoming =
    status === "scheduled" ||
    status === "delayed" ||
    status === "unknown";

  const homeScore = match.score?.home;
  const awayScore = match.score?.away;

  const hasScore =
    homeScore !== undefined &&
    homeScore !== null &&
    awayScore !== undefined &&
    awayScore !== null;

  const homeWon =
    hasScore &&
    isFinished &&
    homeScore > awayScore;

  const awayWon =
    hasScore &&
    isFinished &&
    awayScore > homeScore;

  return (
    <AppLink
      href={matchHref}
      className={`block ${className}`}
    >
      <View
        className={`relative overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 ${
          compact ? "p-4" : "p-4 sm:p-5"
        }`}
      >
        {/* Live top indicator */}
        {isLive && (
          <View className="absolute left-0 right-0 top-0 h-1 bg-indigo-600" />
        )}

        {/* Header */}
        <View className="mb-4 flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1">
            {showCompetition && match.competition && (
              <View className="flex-row items-center gap-1.5">
                {match.competition.logo_url ? (
                  <Image
                    source={{
                      uri: match.competition.logo_url,
                    }}
                    resizeMode="contain"
                    className="h-4 w-4 shrink-0"
                  />
                ) : (
                  <Trophy
                    size={14}
                    color="#6366f1"
                  />
                )}

                <Text
                  numberOfLines={1}
                  className="min-w-0 flex-1 text-xs font-bold text-gray-500 dark:text-gray-400"
                >
                  {match.competition.short_name ||
                    match.competition.name}
                </Text>
              </View>
            )}

            {match.kickoff_at && !isLive && (
              <View className="mt-1.5 flex-row flex-wrap items-center gap-3">
                <View className="flex-row items-center gap-1">
                  <CalendarDays
                    size={12}
                    color="#9ca3af"
                  />

                  <Text className="text-[11px] text-gray-400 dark:text-gray-500">
                    {formatDate(match.kickoff_at)}
                  </Text>
                </View>

                <View className="flex-row items-center gap-1">
                  <Clock3
                    size={12}
                    color="#9ca3af"
                  />

                  <Text className="text-[11px] text-gray-400 dark:text-gray-500">
                    {formatTime(match.kickoff_at)}
                  </Text>
                </View>
              </View>
            )}
          </View>

          <StatusBadge
            status={status}
            minute={getMinute(match)}
          />
        </View>

        {/* Teams and score */}
        <View className="flex-row items-center gap-3">
          <Team
            name={match.homeTeam.name}
            logo={match.homeTeam.logo_url ?? undefined}
            score={homeScore}
            winner={homeWon}
            align="right"
            compact={compact}
          />

          <View className="min-w-[65px] items-center">
            {isUpcoming ? (
              <>
                <View className="rounded-xl bg-gray-50 px-3 py-2 dark:bg-gray-800">
                  <Text className="text-xs font-extrabold text-gray-500 dark:text-gray-400">
                    VS
                  </Text>
                </View>

                {match.kickoff_at && (
                  <Text className="mt-2 text-center text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {getCountdownText(match.kickoff_at)}
                  </Text>
                )}
              </>
            ) : (
              <>
                <Text
                  className={`font-black tracking-tight text-gray-900 dark:text-white ${
                    compact
                      ? "text-xl"
                      : "text-2xl sm:text-3xl"
                  }`}
                >
                  {hasScore
                    ? `${homeScore} - ${awayScore}`
                    : "-"}
                </Text>

                {isLive && (
                  <Text className="mt-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                    {getMinute(match)}
                  </Text>
                )}
              </>
            )}
          </View>

          <Team
            name={match.awayTeam.name}
            logo={match.awayTeam.logo_url ?? undefined}
            score={awayScore}
            winner={awayWon}
            align="left"
            compact={compact}
          />
        </View>

        {/* Venue */}
        {showVenue && match.venue_city && (
          <View className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
            <Text className="text-center text-[11px] text-gray-400 dark:text-gray-500">
              {match.venue_city}
            </Text>
          </View>
        )}

        {/* Footer */}
        {!compact && (
          <View className="mt-4 flex-row items-center justify-end">
            <View className="flex-row items-center gap-1">
              <Text className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                Match details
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
  score,
  winner,
  align,
  compact,
}: {
  name: string;
  logo?: string;
  score?: number | null;
  winner: boolean;
  align: "left" | "right";
  compact: boolean;
}) {
  return (
    <View
      className={`min-w-0 flex-1 flex-row items-center gap-2.5 ${
        align === "right"
          ? "justify-end"
          : "justify-start"
      }`}
    >
      {align === "right" && (
        <TeamInfo
          name={name}
          winner={winner}
          compact={compact}
        />
      )}

      <TeamLogo
        name={name}
        logo={logo}
        compact={compact}
      />

      {align === "left" && (
        <TeamInfo
          name={name}
          winner={winner}
          compact={compact}
        />
      )}
    </View>
  );
}

function TeamInfo({
  name,
  winner,
  compact,
}: {
  name: string;
  winner: boolean;
  compact: boolean;
}) {
  return (
    <View className="min-w-0 flex-1">
      <Text
        numberOfLines={1}
        className={`${
          winner
            ? "font-extrabold text-gray-900 dark:text-white"
            : "font-semibold text-gray-600 dark:text-gray-400"
        } ${
          compact
            ? "text-xs"
            : "text-xs sm:text-sm"
        }`}
      >
        {name}
      </Text>

      {winner && (
        <Text className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400">
          Winner
        </Text>
      )}
    </View>
  );
}

function TeamLogo({
  name,
  logo,
  compact,
}: {
  name: string;
  logo?: string;
  compact: boolean;
}) {
  return (
    <View
      className={`shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-50 p-1.5 dark:border-gray-700 dark:bg-gray-800 ${
        compact ? "h-9 w-9" : "h-11 w-11"
      }`}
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
  );
}

function StatusBadge({
  status,
  minute,
}: {
  status: NormalizedStatus;
  minute?: string;
}) {
  if (status === "live") {
    return (
      <View className="shrink-0 flex-row items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/40">
        <CircleDot
          size={12}
          color="#4338ca"
        />

        <Text className="text-[10px] font-extrabold uppercase text-indigo-700 dark:text-indigo-400">
          LIVE
        </Text>

        {minute && (
          <Text className="text-[10px] font-extrabold text-indigo-700 dark:text-indigo-400">
            {minute}
          </Text>
        )}
      </View>
    );
  }

  if (status === "halftime") {
    return (
      <View className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 dark:bg-gray-800">
        <Text className="text-[10px] font-extrabold uppercase text-gray-600 dark:text-gray-300">
          HT
        </Text>
      </View>
    );
  }

  if (status === "finished") {
    return (
      <View className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 dark:bg-gray-800">
        <Text className="text-[10px] font-extrabold uppercase text-gray-600 dark:text-gray-300">
          FT
        </Text>
      </View>
    );
  }

  if (status === "postponed") {
    return (
      <View className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 dark:bg-gray-800">
        <Text className="text-[10px] font-extrabold uppercase text-gray-600 dark:text-gray-300">
          Postponed
        </Text>
      </View>
    );
  }

  if (status === "cancelled") {
    return (
      <View className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 dark:bg-gray-800">
        <Text className="text-[10px] font-extrabold uppercase text-gray-600 dark:text-gray-300">
          Cancelled
        </Text>
      </View>
    );
  }

  return (
    <View className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/40">
      <Text className="text-[10px] font-extrabold uppercase text-indigo-600 dark:text-indigo-400">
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
  | "suspended"
  | "abandoned"
  | "delayed"
  | "unknown";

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
    case "tbd":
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
    case "extra_time":
    case "penalty":
      return "live";

    case "halftime":
    case "half_time":
    case "ht":
    case "break":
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

    case "suspended":
      return "suspended";

    case "abandoned":
      return "abandoned";

    case "delayed":
      return "delayed";

    default:
      return "unknown";
  }
}

function getMinute(match: Match) {
  const data = match as Match & {
    minute?: number;
    elapsed?: number;
    extraMinute?: number;
  };

  const minute =
    data.minute ?? data.elapsed;

  if (minute === undefined) {
    return undefined;
  }

  return `${minute}${
    data.extraMinute
      ? `+${data.extraMinute}`
      : ""
  }'`;
}

function formatDate(kickoff_at?: string) {
  if (!kickoff_at) return "";

  const value = new Date(kickoff_at);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatTime(kickoff_at?: string) {
  if (!kickoff_at) return "";

  const value = new Date(kickoff_at);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getCountdownText(kickoff_at?: string) {
  if (!kickoff_at) return "";

  const target = new Date(kickoff_at).getTime();

  if (!Number.isFinite(target)) {
    return "";
  }

  const difference = target - Date.now();

  if (difference <= 0) {
    return "Starting soon";
  }

  const totalMinutes = Math.floor(
    difference / 60000
  );

  const days = Math.floor(
    totalMinutes / 1440
  );

  const hours = Math.floor(
    (totalMinutes % 1440) / 60
  );

  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `In ${days}d ${hours}h`;
  }

  if (hours > 0) {
    return `In ${hours}h ${minutes}m`;
  }

  return `In ${minutes}m`;
}