"use client";

import {
  ArrowDown,
  ArrowUp,
  CircleDot,
  Flag,
  Goal,
  Square,
  Timer,
  ArrowRightLeft,
} from "lucide-react";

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
      const timeA =
        a.minute * 100 + (a.extraMinute ?? 0);

      const timeB =
        b.minute * 100 + (b.extraMinute ?? 0);

      return timeA - timeB;
    });

  return (
    <section className="w-full">
      {/* Header */}
      <div className="mb-5 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
          <Timer className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
        </div>

        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white sm:text-xl">
            {title}
          </h2>

          <p className="text-sm text-gray-500 dark:text-gray-400">
            Timeline of important match moments
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {normalizedEvents.length === 0 ? (
          <EmptyState message={emptyMessage} />
        ) : (
          <div className="relative p-4 sm:p-6">
            {/* Timeline */}
            <div className="absolute bottom-6 left-1/2 top-6 hidden w-px -translate-x-1/2 bg-gray-200 sm:block dark:bg-gray-800" />

            <div className="space-y-5">
              {normalizedEvents.map((event) => {
                const isHome =
                  sameId(event.teamId, homeTeamId);

                const isAway =
                  sameId(event.teamId, awayTeamId);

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
                    homeTeamName={homeTeamName}
                    awayTeamName={awayTeamName}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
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

  const providerType =
    provider?.type || "";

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
  const normalizedDetail =
    detail.toLowerCase();

  const backendType =
    (event.event_type || "").toLowerCase();

  const frontendType =
    (event.type || "").toLowerCase();

  const sourceType =
    providerType.toLowerCase();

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
  homeTeamName: string;
  awayTeamName: string;
}) {
  const content = (
    <EventContent
      event={event}
      teamName={teamName}
      isHome={isHome}
    />
  );

  return (
    <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
      {/* Home side */}
      <div className="flex justify-end text-right">
        {isHome ? content : null}
      </div>

      {/* Time */}
      <div className="relative z-10 flex flex-col items-center">
        <span className="flex h-9 min-w-9 items-center justify-center rounded-full border border-gray-200 bg-white px-2 text-[11px] font-extrabold text-gray-700 shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
          {event.minute}
          {event.extraMinute
            ? `+${event.extraMinute}`
            : ""}
          <span className="ml-0.5">'</span>
        </span>
      </div>

      {/* Away side */}
      <div className="flex justify-start">
        {isAway ? content : null}
      </div>

      {/* Neutral event */}
      {!isHome && !isAway && (
        <div className="col-span-3 flex justify-center">
          {content}
        </div>
      )}
    </div>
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
    <div className="inline-flex max-w-full min-w-0 items-start gap-2 rounded-xl border border-gray-100 bg-gray-50 px-3 py-3 dark:border-gray-800 dark:bg-gray-800/50">
      <EventIcon
        type={event.type}
        icon={config.icon}
        iconClassName={config.iconClassName}
      />

      <div className="min-w-0">
        <p className="text-[10px] font-extrabold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
          {config.label}
        </p>

        {/* Goal */}
        {[
          "goal",
          "own_goal",
          "penalty_goal",
          "missed_penalty",
        ].includes(event.type) && (
          <>
            {event.playerName && (
              <p className="mt-1 break-words text-xs font-bold text-gray-900 dark:text-white">
                {event.playerName}
              </p>
            )}

            {event.assistName &&
              event.type !== "own_goal" &&
              event.type !== "missed_penalty" && (
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  Assist: {event.assistName}
                </p>
              )}
          </>
        )}

        {/* Substitution */}
        {event.type === "substitution" && (
          <div className="mt-1 space-y-2">
            {event.playerOut && (
              <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                <ArrowDown className="h-3.5 w-3.5 shrink-0 text-red-500" />

                <span className="break-words">
                  {event.playerOut}
                </span>
              </div>
            )}

            {event.playerIn && (
              <div className="flex items-center gap-1.5 text-xs font-bold text-gray-900 dark:text-white">
                <ArrowUp className="h-3.5 w-3.5 shrink-0 text-green-500" />

                <span className="break-words">
                  {event.playerIn}
                </span>
              </div>
            )}

            {!event.playerOut &&
              !event.playerIn && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Player substitution
                </p>
              )}
          </div>
        )}

        {/* Cards */}
        {[
          "yellow_card",
          "red_card",
          "second_yellow",
        ].includes(event.type) && (
          <>
            {event.playerName && (
              <p className="mt-1 text-xs font-bold text-gray-900 dark:text-white">
                {event.playerName}
              </p>
            )}
          </>
        )}

        {/* VAR */}
        {event.type === "var" && (
          <p className="mt-1 text-xs text-gray-700 dark:text-gray-300">
            {event.description || "VAR review"}
          </p>
        )}

        {/* Other events */}
        {[
          "kickoff",
          "halftime",
          "fulltime",
          "unknown",
        ].includes(event.type) && (
          <p className="mt-1 text-xs text-gray-700 dark:text-gray-300">
            {event.description || config.label}
          </p>
        )}

        {event.comments && (
          <p className="mt-1 break-words text-[11px] text-gray-500 dark:text-gray-400">
            {event.comments}
          </p>
        )}

        <p
          className={`mt-2 text-[10px] font-semibold text-gray-400 dark:text-gray-500 ${
            isHome ? "text-right" : "text-left"
          }`}
        >
          {teamName}
        </p>
      </div>
    </div>
  );
}

/* =====================================================
   EVENT ICONS
===================================================== */

function EventIcon({
  type,
  icon,
  iconClassName,
}: {
  type: MatchEventType;
  icon: React.ReactNode;
  iconClassName: string;
}) {
  return (
    <span
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${getEventIconBackground(
        type
      )} ${iconClassName}`}
    >
      {icon}
    </span>
  );
}

function getEventConfig(type: MatchEventType) {
  switch (type) {
    case "goal":
      return {
        label: "Goal",
        icon: <Goal className="h-4 w-4" />,
        iconClassName:
          "text-indigo-600 dark:text-indigo-400",
      };

    case "own_goal":
      return {
        label: "Own Goal",
        icon: <Goal className="h-4 w-4" />,
        iconClassName:
          "text-gray-600 dark:text-gray-300",
      };

    case "penalty_goal":
      return {
        label: "Penalty Goal",
        icon: <Goal className="h-4 w-4" />,
        iconClassName:
          "text-indigo-600 dark:text-indigo-400",
      };

    case "missed_penalty":
      return {
        label: "Missed Penalty",
        icon: <Goal className="h-4 w-4" />,
        iconClassName:
          "text-gray-500 dark:text-gray-400",
      };

    case "yellow_card":
      return {
        label: "Yellow Card",
        icon: <Square className="h-4 w-4 fill-current" />,
        iconClassName:
          "text-yellow-500 dark:text-yellow-400",
      };

    case "second_yellow":
      return {
        label: "Second Yellow Card",
        icon: <Square className="h-4 w-4 fill-current" />,
        iconClassName:
          "text-yellow-500 dark:text-yellow-400",
      };

    case "red_card":
      return {
        label: "Red Card",
        icon: <Square className="h-4 w-4 fill-current" />,
        iconClassName:
          "text-red-600 dark:text-red-400",
      };

    case "substitution":
      return {
        label: "Substitution",
        icon: <ArrowRightLeft className="h-4 w-4" />,
        iconClassName:
          "text-indigo-600 dark:text-indigo-400",
      };

    case "var":
      return {
        label: "VAR Decision",
        icon: <CircleDot className="h-4 w-4" />,
        iconClassName:
          "text-indigo-600 dark:text-indigo-400",
      };

    case "kickoff":
      return {
        label: "Kick-off",
        icon: <Timer className="h-4 w-4" />,
        iconClassName:
          "text-indigo-600 dark:text-indigo-400",
      };

    case "halftime":
      return {
        label: "Half-time",
        icon: <Timer className="h-4 w-4" />,
        iconClassName:
          "text-indigo-600 dark:text-indigo-400",
      };

    case "fulltime":
      return {
        label: "Full-time",
        icon: <Flag className="h-4 w-4" />,
        iconClassName:
          "text-indigo-600 dark:text-indigo-400",
      };

    default:
      return {
        label: "Match Event",
        icon: <Flag className="h-4 w-4" />,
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
    <section className="w-full">
      <div className="mb-5 flex items-center gap-2">
        <div className="h-8 w-8 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800" />

        <div className="space-y-2">
          <div className="h-5 w-32 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
          <div className="h-3 w-48 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <div className="space-y-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="flex animate-pulse justify-center"
            >
              <div className="h-14 w-60 rounded-xl bg-gray-200 dark:bg-gray-800" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function EmptyState({
  message,
}: {
  message: string;
}) {
  return (
    <div className="px-6 py-12 text-center">
      <Timer className="mx-auto h-10 w-10 text-gray-300 dark:text-gray-600" />

      <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">
        No match events
      </h3>

      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        {message}
      </p>
    </div>
  );
}