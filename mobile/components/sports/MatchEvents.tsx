// src/components/sports/MatchEvents.tsx

import {
  ArrowDown,
  ArrowUp,
  CircleDot,
  Flag,
  Goal,
  Square,
  Timer,
  ArrowRightLeft,
} from "lucide-react-native";

import {
  Text,
  View,
} from "react-native";

import type { ReactNode } from "react";

import type {
  MatchEvent,
  MatchEventType,
  MatchEventPerson,
} from "@/utils/sports/types/sports";

interface MatchEventsProps {
  events?: MatchEvent[];
  homeTeamId?: string | number;
  awayTeamId?: string | number;
  homeTeamName?: string;
  awayTeamName?: string;
  loading?: boolean;
  title?: string;
  emptyMessage?: string;
}

type NormalizedEvent = {
  id: string | number;
  type: MatchEventType;
  minute: number;
  extraMinute: number | null;
  teamId?: string | number;
  teamName: string;
  playerName: string;
  assistName: string;
  description: string;
  comments: string;
  playerIn: string;
  playerOut: string;
};

export default function MatchEvents({
  events = [],
  homeTeamId,
  awayTeamId,
  homeTeamName = "Home",
  awayTeamName = "Away",
  loading = false,
  title = "Match Events",
  emptyMessage = "No match events have been recorded yet.",
}: MatchEventsProps) {
  if (loading) {
    return <LoadingState />;
  }

  const normalizedEvents = events
    .map(normalizeEvent)
    .sort((a, b) => {
      const timeA = a.minute * 100 + (a.extraMinute ?? 0);
      const timeB = b.minute * 100 + (b.extraMinute ?? 0);

      return timeA - timeB;
    });

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-5 flex-row items-center gap-2">
        <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
          <Timer size={16} color="#6366f1" />
        </View>

        <View className="flex-1">
          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            {title}
          </Text>

          <Text className="text-sm text-gray-500 dark:text-gray-400">
            Timeline of important match moments
          </Text>
        </View>
      </View>

      {/* Events */}
      <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {normalizedEvents.length === 0 ? (
          <EmptyState message={emptyMessage} />
        ) : (
          <View className="relative p-4">
            {/* Timeline */}
            <View className="absolute bottom-6 left-1/2 top-6 w-px -translate-x-1/2 bg-gray-200 dark:bg-gray-800" />

            <View className="gap-5">
              {normalizedEvents.map((event) => {
                const isHome = sameId(event.teamId, homeTeamId);
                const isAway = sameId(event.teamId, awayTeamId);

                const teamName =
                  event.teamName ||
                  (isHome
                    ? homeTeamName
                    : isAway
                      ? awayTeamName
                      : "Match");

                return (
                  <EventRow
                    key={event.id}
                    event={event}
                    isHome={isHome}
                    isAway={isAway}
                    teamName={teamName}
                  />
                );
              })}
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

/* =====================================================
   NORMALIZE BACKEND + PROVIDER DATA
===================================================== */

function normalizeEvent(
  event: MatchEvent
): NormalizedEvent {
  const provider = event.provider_data;

  const providerPlayer = provider?.player;
  const providerAssist = provider?.assist;

  const player =
    getPersonName(event.player) ||
    getPersonName(providerPlayer);

  const assist =
    getPersonName(event.assist_player) ||
    getPersonName(event.assistPlayer) ||
    getPersonName(providerAssist);

  const teamName =
    event.team?.name ||
    provider?.team?.name ||
    "";

  const teamId =
    event.team?.id ??
    event.teamId ??
    undefined;

  const minute =
    Number(
      event.minute ??
      provider?.time?.elapsed ??
      0
    ) || 0;

  const extraMinute =
    event.extra_minute ??
    event.extraMinute ??
    provider?.time?.extra ??
    null;

  const detail =
    event.detail ||
    provider?.detail ||
    "";

  const providerType = provider?.type || "";

  const type = detectEventType(
    event,
    detail,
    providerType
  );

  const playerOut =
    getPersonName(event.player_out) ||
    (type === "substitution" ? player : "");

  const playerIn =
    getPersonName(event.player_in) ||
    (type === "substitution" ? assist : "");

  return {
    id: event.id,
    type,
    minute,
    extraMinute:
      extraMinute !== null
        ? Number(extraMinute)
        : null,
    teamId,
    teamName,
    playerName: player,
    assistName: assist,
    description: detail,
    comments:
      event.comments ||
      provider?.comments ||
      "",
    playerIn,
    playerOut,
  };
}

function getPersonName(
  person: unknown
): string {
  if (!person) return "";

  if (typeof person === "string") {
    return person;
  }

  if (typeof person === "number") {
    return String(person);
  }

  if (typeof person === "object") {
    const value = person as MatchEventPerson;

    return value.name || "";
  }

  return "";
}

function detectEventType(
  event: MatchEvent,
  detail: string,
  providerType: string
): MatchEventType {
  const normalizedDetail = detail.toLowerCase();

  const backendType =
    (event.event_type || "").toLowerCase();

  const frontendType =
    (event.type || "").toLowerCase();

  const sourceType = providerType.toLowerCase();

  const combined = [
    backendType,
    frontendType,
    sourceType,
    normalizedDetail,
    event.goal_type || "",
    event.card_type || "",
    event.var_type || "",
  ]
    .join(" ")
    .replace(/[_-]+/g, " ")
    .toLowerCase();

  // Substitution
  if (
    event.is_substitution ||
    combined.includes("subst")
  ) {
    return "substitution";
  }

  // VAR
  if (
    event.is_var ||
    combined.includes("var")
  ) {
    return "var";
  }

  // Own goal
  if (
    event.is_own_goal ||
    combined.includes("own goal")
  ) {
    return "own_goal";
  }

  // Penalty
  if (
    combined.includes("missed penalty") ||
    combined.includes("penalty missed") ||
    combined.includes("penalty miss")
  ) {
    return "missed_penalty";
  }

  if (
    event.is_penalty_goal ||
    combined.includes("penalty goal") ||
    combined.includes("penalty scored")
  ) {
    return "penalty_goal";
  }

  // Goals
  if (
    event.is_goal ||
    backendType === "goal" ||
    sourceType === "goal" ||
    frontendType === "goal"
  ) {
    return "goal";
  }

  // Cards
  if (
    combined.includes("second yellow") ||
    combined.includes("second_yellow")
  ) {
    return "second_yellow";
  }

  if (
    combined.includes("yellow card") ||
    event.card_type === "yellow"
  ) {
    return "yellow_card";
  }

  if (
    combined.includes("red card") ||
    event.card_type === "red"
  ) {
    return "red_card";
  }

  // Match periods
  if (
    combined.includes("kick off") ||
    combined.includes("kickoff")
  ) {
    return "kickoff";
  }

  if (
    combined.includes("half time") ||
    combined === "ht"
  ) {
    return "halftime";
  }

  if (
    combined.includes("full time") ||
    combined === "ft"
  ) {
    return "fulltime";
  }

  return "unknown";
}

/* =====================================================
   EVENT ROW
===================================================== */

function EventRow({
  event,
  isHome,
  isAway,
  teamName,
}: {
  event: NormalizedEvent;
  isHome: boolean;
  isAway: boolean;
  teamName: string;
}) {
  const content = (
    <EventContent
      event={event}
      teamName={teamName}
      isHome={isHome}
    />
  );

  return (
    <View className="flex-row items-center gap-2">
      {/* Home side */}
      <View className="min-w-0 flex-1 items-end">
        {isHome ? content : null}
      </View>

      {/* Match time */}
      <View className="z-10 w-10 shrink-0 items-center">
        <View className="h-9 min-w-9 items-center justify-center rounded-full border border-gray-200 bg-white px-2 shadow-sm dark:border-gray-700 dark:bg-gray-900">
          <Text className="text-[11px] font-extrabold text-gray-700 dark:text-gray-300">
            {event.minute}
            {event.extraMinute
              ? `+${event.extraMinute}`
              : ""}
            '
          </Text>
        </View>
      </View>

      {/* Away side */}
      <View className="min-w-0 flex-1 items-start">
        {isAway ? content : null}
      </View>

      {/* Neutral event */}
      {!isHome && !isAway && (
        <View className="absolute left-0 right-0 items-center">
          {content}
        </View>
      )}
    </View>
  );
}

/* =====================================================
   EVENT CONTENT
===================================================== */

function EventContent({
  event,
  teamName,
  isHome,
}: {
  event: NormalizedEvent;
  teamName: string;
  isHome: boolean;
}) {
  const config = getEventConfig(event.type);

  return (
    <View className="max-w-full flex-row items-start gap-2 rounded-xl border border-gray-100 bg-gray-50 px-2.5 py-3 dark:border-gray-800 dark:bg-gray-800/50">
      <EventIcon
        type={event.type}
        icon={config.icon}
        iconColor={config.iconColor}
      />

      <View className="min-w-0 flex-1">
        <Text className="text-[10px] font-extrabold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
          {config.label}
        </Text>

        {/* Goals */}
        {[
          "goal",
          "own_goal",
          "penalty_goal",
          "missed_penalty",
        ].includes(event.type) && (
          <>
            {event.playerName ? (
              <Text className="mt-1 text-xs font-bold text-gray-900 dark:text-white">
                {event.playerName}
              </Text>
            ) : null}

            {event.assistName &&
              event.type !== "own_goal" &&
              event.type !== "missed_penalty" && (
                <Text className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  Assist: {event.assistName}
                </Text>
              )}
          </>
        )}

        {/* Substitution */}
        {event.type === "substitution" && (
          <View className="mt-1 gap-2">
            {event.playerOut ? (
              <View className="flex-row items-center gap-1.5">
                <ArrowDown
                  size={14}
                  color="#ef4444"
                />

                <Text className="flex-1 text-xs text-gray-500 dark:text-gray-400">
                  {event.playerOut}
                </Text>
              </View>
            ) : null}

            {event.playerIn ? (
              <View className="flex-row items-center gap-1.5">
                <ArrowUp
                  size={14}
                  color="#22c55e"
                />

                <Text className="flex-1 text-xs font-bold text-gray-900 dark:text-white">
                  {event.playerIn}
                </Text>
              </View>
            ) : null}

            {!event.playerOut && !event.playerIn && (
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Player substitution
              </Text>
            )}
          </View>
        )}

        {/* Cards */}
        {[
          "yellow_card",
          "red_card",
          "second_yellow",
        ].includes(event.type) && (
          <>
            {event.playerName ? (
              <Text className="mt-1 text-xs font-bold text-gray-900 dark:text-white">
                {event.playerName}
              </Text>
            ) : null}
          </>
        )}

        {/* VAR */}
        {event.type === "var" && (
          <Text className="mt-1 text-xs text-gray-700 dark:text-gray-300">
            {event.description || "VAR review"}
          </Text>
        )}

        {/* Other events */}
        {[
          "kickoff",
          "halftime",
          "fulltime",
          "unknown",
        ].includes(event.type) && (
          <Text className="mt-1 text-xs text-gray-700 dark:text-gray-300">
            {event.description || config.label}
          </Text>
        )}

        {event.comments ? (
          <Text className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
            {event.comments}
          </Text>
        ) : null}

        <Text
          numberOfLines={2}
          className={`mt-2 text-[10px] font-semibold text-gray-400 dark:text-gray-500 ${
            isHome ? "text-right" : "text-left"
          }`}
        >
          {teamName}
        </Text>
      </View>
    </View>
  );
}

/* =====================================================
   EVENT ICONS
===================================================== */

function EventIcon({
  type,
  icon,
  iconColor,
}: {
  type: MatchEventType;
  icon: ReactNode;
  iconColor: string;
}) {
  return (
    <View
      className={`h-7 w-7 shrink-0 items-center justify-center rounded-lg ${getEventIconBackground(
        type
      )}`}
    >
      <View>
        {icon}
      </View>
    </View>
  );
}

function getEventConfig(type: MatchEventType): {
  label: string;
  icon: ReactNode;
  iconColor: string;
} {
  switch (type) {
    case "goal":
      return {
        label: "Goal",
        icon: <Goal size={16} color="#6366f1" />,
        iconColor: "#6366f1",
      };

    case "own_goal":
      return {
        label: "Own Goal",
        icon: <Goal size={16} color="#6b7280" />,
        iconColor: "#6b7280",
      };

    case "penalty_goal":
      return {
        label: "Penalty Goal",
        icon: <Goal size={16} color="#6366f1" />,
        iconColor: "#6366f1",
      };

    case "missed_penalty":
      return {
        label: "Missed Penalty",
        icon: <Goal size={16} color="#6b7280" />,
        iconColor: "#6b7280",
      };

    case "yellow_card":
      return {
        label: "Yellow Card",
        icon: <Square size={16} fill="#eab308" color="#eab308" />,
        iconColor: "#eab308",
      };

    case "second_yellow":
      return {
        label: "Second Yellow Card",
        icon: <Square size={16} fill="#eab308" color="#eab308" />,
        iconColor: "#eab308",
      };

    case "red_card":
      return {
        label: "Red Card",
        icon: <Square size={16} fill="#dc2626" color="#dc2626" />,
        iconColor: "#dc2626",
      };

    case "substitution":
      return {
        label: "Substitution",
        icon: <ArrowRightLeft size={16} color="#6366f1" />,
        iconColor: "#6366f1",
      };

    case "var":
      return {
        label: "VAR Decision",
        icon: <CircleDot size={16} color="#6366f1" />,
        iconColor: "#6366f1",
      };

    case "kickoff":
      return {
        label: "Kick-off",
        icon: <Timer size={16} color="#6366f1" />,
        iconColor: "#6366f1",
      };

    case "halftime":
      return {
        label: "Half-time",
        icon: <Timer size={16} color="#6366f1" />,
        iconColor: "#6366f1",
      };

    case "fulltime":
      return {
        label: "Full-time",
        icon: <Flag size={16} color="#6366f1" />,
        iconColor: "#6366f1",
      };

    default:
      return {
        label: "Match Event",
        icon: <Flag size={16} color="#6b7280" />,
        iconColor: "#6b7280",
      };
  }
}

function getEventIconBackground(type: MatchEventType) {
  switch (type) {
    case "goal":
    case "penalty_goal":
      return "bg-indigo-50 dark:bg-indigo-950/40";

    case "yellow_card":
    case "second_yellow":
      return "bg-yellow-50 dark:bg-yellow-950/30";

    case "red_card":
      return "bg-red-50 dark:bg-red-950/30";

    default:
      return "bg-gray-100 dark:bg-gray-800";
  }
}

function sameId(
  first?: string | number | null,
  second?: string | number | null
) {
  if (
    first === undefined ||
    first === null ||
    second === undefined ||
    second === null
  ) {
    return false;
  }

  return String(first) === String(second);
}

/* =====================================================
   LOADING AND EMPTY STATES
===================================================== */

function LoadingState() {
  return (
    <View className="w-full">
      <View className="mb-5 flex-row items-center gap-2">
        <View className="h-8 w-8 rounded-lg bg-gray-200 dark:bg-gray-800" />

        <View className="gap-2">
          <View className="h-5 w-32 rounded bg-gray-200 dark:bg-gray-800" />
          <View className="h-3 w-48 rounded bg-gray-200 dark:bg-gray-800" />
        </View>
      </View>

      <View className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <View className="gap-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <View
              key={index}
              className="items-center"
            >
              <View className="h-14 w-60 rounded-xl bg-gray-200 dark:bg-gray-800" />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function EmptyState({
  message,
}: {
  message: string;
}) {
  return (
    <View className="items-center px-6 py-12">
      <Timer
        size={40}
        color="#9ca3af"
      />

      <Text className="mt-3 font-semibold text-gray-900 dark:text-white">
        No match events
      </Text>

      <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        {message}
      </Text>
    </View>
  );
}