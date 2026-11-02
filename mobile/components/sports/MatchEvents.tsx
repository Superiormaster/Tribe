// src/components/sports/MatchEvents.tsx

import React from "react";

import {
  ArrowRightLeft,
  CircleDot,
  Flag,
  Goal,
  Square,
  Timer,
} from "lucide-react-native";

import {
  Text,
  View,
} from "react-native";

import type {
  MatchEvent,
  MatchEventType,
} from "@/utils/sports/types/sports";

interface MatchEventsProps {
  events?: MatchEvent[];
  homeTeamId?: string;
  awayTeamId?: string;
  homeTeamName?: string;
  awayTeamName?: string;
  loading?: boolean;
  title?: string;
  emptyMessage?: string;
}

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

  const sortedEvents = [...events].sort((a, b) => {
    const minuteA =
      a.minute * 100 + (a.extraMinute ?? 0);

    const minuteB =
      b.minute * 100 + (b.extraMinute ?? 0);

    return minuteA - minuteB;
  });

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-5 flex-row items-center gap-2">
        <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
          <Timer
            size={16}
            color="#4f46e5"
          />
        </View>

        <View>
          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            {title}
          </Text>

          <Text className="text-sm text-gray-500 dark:text-gray-400">
            Timeline of important match moments
          </Text>
        </View>
      </View>

      <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {sortedEvents.length === 0 ? (
          <EmptyState message={emptyMessage} />
        ) : (
          <View className="relative p-4">
            {/* Timeline */}
            <View className="absolute bottom-6 left-1/2 top-6 w-px -translate-x-1/2 bg-gray-200 dark:bg-gray-800" />

            <View className="gap-5">
              {sortedEvents.map((event, index) => {
                const isHome =
                  event.teamId === homeTeamId;

                const isAway =
                  event.teamId === awayTeamId;

                return (
                  <EventRow
                    key={
                      event.id ??
                      `${event.minute}-${event.type}-${index}`
                    }
                    event={event}
                    isHome={isHome}
                    isAway={isAway}
                    homeTeamName={homeTeamName}
                    awayTeamName={awayTeamName}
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

function EventRow({
  event,
  isHome,
  isAway,
  homeTeamName,
  awayTeamName,
}: {
  event: MatchEvent;
  isHome: boolean;
  isAway: boolean;
  homeTeamName: string;
  awayTeamName: string;
}) {
  const teamName = isHome
    ? homeTeamName
    : isAway
      ? awayTeamName
      : "Match";

  const content = (
    <EventContent
      event={event}
      teamName={teamName}
      isHome={isHome}
      isAway={isAway}
    />
  );

  return (
    <View className="relative min-h-[52px] flex-row items-center gap-3">
      {/* Home side */}
      <View className="min-w-0 flex-1 items-end">
        {isHome ? content : null}
      </View>

      {/* Center */}
      <View className="z-10 flex-col items-center">
        <View className="min-w-[36px] flex-row items-center justify-center rounded-full border border-gray-200 bg-white px-2 py-2 shadow-sm dark:border-gray-700 dark:bg-gray-900">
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

function EventContent({
  event,
  teamName,
  isHome,
  isAway,
}: {
  event: MatchEvent;
  teamName: string;
  isHome: boolean;
  isAway: boolean;
}) {
  const config = getEventConfig(event.type);

  return (
    <View
      className={[
        "max-w-full flex-row items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 dark:border-gray-800 dark:bg-gray-800/50",
        isHome
          ? "justify-end"
          : isAway
            ? "justify-start"
            : "justify-center",
      ].join(" ")}
    >
      {isAway && (
        <EventIcon
          type={event.type}
          icon={config.icon}
          iconClassName={config.iconClassName}
        />
      )}

      <View
        className={[
          "min-w-0",
          isHome
            ? "items-end"
            : "items-start",
        ].join(" ")}
      >
        <View
          className={[
            "flex-row items-center gap-1.5",
            isHome ? "justify-end" : "justify-start",
          ].join(" ")}
        >
          {isHome && (
            <EventIcon
              type={event.type}
              icon={config.icon}
              iconClassName={config.iconClassName}
            />
          )}

          <Text
            numberOfLines={1}
            className="shrink text-xs font-bold text-gray-900 dark:text-white"
          >
            {getEventTitle(event)}
          </Text>
        </View>

        {event.description && (
          <Text
            numberOfLines={2}
            className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400"
          >
            {event.description}
          </Text>
        )}

        {event.assistPlayer && (
          <Text
            numberOfLines={1}
            className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400"
          >
            Assist: {event.assistPlayer.name}
          </Text>
        )}

        <Text className="mt-1 text-[10px] font-medium text-gray-400 dark:text-gray-500">
          {teamName}
        </Text>
      </View>
    </View>
  );
}

function EventIcon({
  type,
  icon,
  iconClassName,
}: {
  type: MatchEventType;
  icon: React.ReactNode;
  iconClassName: string;
}) {
  const iconColor =
    getIconColor(iconClassName);

  return (
    <View
      className={[
        "h-6 w-6 shrink-0 items-center justify-center rounded-md",
        getEventIconBackground(type),
      ].join(" ")}
    >
      {React.isValidElement(icon)
        ? React.cloneElement(
            icon as React.ReactElement<any>,
            {
              size: 14,
              color: iconColor,
            }
          )
        : icon}
    </View>
  );
}

function getIconColor(iconClassName: string) {
  if (iconClassName.includes("yellow")) {
    return "#eab308";
  }

  if (iconClassName.includes("red")) {
    return "#dc2626";
  }

  if (iconClassName.includes("indigo")) {
    return "#4f46e5";
  }

  if (iconClassName.includes("gray-600")) {
    return "#4b5563";
  }

  if (iconClassName.includes("gray-500")) {
    return "#6b7280";
  }

  return "#6b7280";
}

function getEventTitle(event: MatchEvent) {
  const playerName =
    event.player?.name ?? "Unknown player";

  switch (event.type) {
    case "goal":
      return playerName;

    case "own_goal":
      return `${playerName} — Own Goal`;

    case "penalty_goal":
      return `${playerName} — Penalty`;

    case "missed_penalty":
      return `${playerName} — Missed Penalty`;

    case "yellow_card":
      return `${playerName} — Yellow Card`;

    case "red_card":
      return `${playerName} — Red Card`;

    case "second_yellow":
      return `${playerName} — Second Yellow`;

    case "substitution":
      return event.assistPlayer
        ? `${playerName} ↔ ${event.assistPlayer.name}`
        : `${playerName} — Substitution`;

    case "var":
      return "VAR Decision";

    case "kickoff":
      return "Kick-off";

    case "halftime":
      return "Half-time";

    case "fulltime":
      return "Full-time";

    default:
      return (
        event.description ||
        "Match event"
      );
  }
}

function getEventConfig(type: MatchEventType) {
  switch (type) {
    case "goal":
      return {
        icon: <Goal />,
        iconClassName:
          "text-indigo-600 dark:text-indigo-400",
      };

    case "own_goal":
      return {
        icon: <Goal />,
        iconClassName:
          "text-gray-600 dark:text-gray-300",
      };

    case "penalty_goal":
      return {
        icon: <Goal />,
        iconClassName:
          "text-indigo-600 dark:text-indigo-400",
      };

    case "missed_penalty":
      return {
        icon: <Goal />,
        iconClassName:
          "text-gray-500 dark:text-gray-400",
      };

    case "yellow_card":
      return {
        icon: <Square />,
        iconClassName:
          "text-yellow-500 dark:text-yellow-400",
      };

    case "second_yellow":
      return {
        icon: <Square />,
        iconClassName:
          "text-yellow-500 dark:text-yellow-400",
      };

    case "red_card":
      return {
        icon: <Square />,
        iconClassName:
          "text-red-600 dark:text-red-400",
      };

    case "substitution":
      return {
        icon: <ArrowRightLeft />,
        iconClassName:
          "text-indigo-600 dark:text-indigo-400",
      };

    case "var":
      return {
        icon: <CircleDot />,
        iconClassName:
          "text-indigo-600 dark:text-indigo-400",
      };

    case "kickoff":
    case "halftime":
    case "fulltime":
      return {
        icon: <Timer />,
        iconClassName:
          "text-indigo-600 dark:text-indigo-400",
      };

    default:
      return {
        icon: <Flag />,
        iconClassName:
          "text-gray-500 dark:text-gray-400",
      };
  }
}

function getEventIconBackground(
  type: MatchEventType
) {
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

function LoadingState() {
  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-5 flex-row items-center gap-2">
        <View className="h-8 w-8 rounded-lg bg-gray-200 dark:bg-gray-800" />

        <View className="gap-2">
          <View className="h-5 w-32 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="h-3 w-48 rounded bg-gray-200 dark:bg-gray-800" />
        </View>
      </View>

      <View className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <View className="gap-6">
          {Array.from({ length: 6 }).map(
            (_, index) => (
              <View
                key={index}
                className={[
                  "flex-row",
                  index % 2 === 0
                    ? "justify-start"
                    : "justify-end",
                ].join(" ")}
              >
                <View className="h-12 w-52 rounded-xl bg-gray-200 dark:bg-gray-800" />
              </View>
            )
          )}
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
        color="#d1d5db"
      />

      <Text className="mt-3 text-center font-semibold text-gray-900 dark:text-white">
        No match events
      </Text>

      <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        {message}
      </Text>
    </View>
  );
}