import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CircleDot,
  Clock3,
  Gamepad2,
  Swords,
  XCircle,
} from "lucide-react-native";

import type { ReactNode } from "react";

import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";

import type {
  HeadToHeadSeasonFixture,
  HeadToHeadGameType,
} from "@/utils/types/challenges";

type SeasonFixtureCardProps = {
  fixture: HeadToHeadSeasonFixture;
  currentUserId?: number;
  onEnter?: (fixture: HeadToHeadSeasonFixture) => void;
  entering?: boolean;
};

const GAME_CONFIG: Record<
  HeadToHeadGameType,
  {
    label: string;
    description: string;
  }
> = {
  signal: {
    label: "Signal",
    description: "Reaction & timing",
  },
  memory: {
    label: "Memory",
    description: "Pattern & recall",
  },
  shift: {
    label: "Shift",
    description: "Strategy & movement",
  },
};

export default function SeasonFixtureCard({
  fixture,
  currentUserId,
  onEnter,
  entering = false,
}: SeasonFixtureCardProps) {
  const { push } = useNavigation();

  const isPlayerOne = fixture.player_one === currentUserId;
  const isPlayerTwo = fixture.player_two === currentUserId;
  const isParticipant = isPlayerOne || isPlayerTwo;

  const opponentId = isPlayerOne
    ? fixture.player_two
    : fixture.player_one;

  const game = GAME_CONFIG[fixture.game_type];

  const scheduledAt = new Date(fixture.scheduled_at);
  const expiresAt = new Date(fixture.expires_at);

  const formatFixtureDateTime = (date: Date) => {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZoneName: "short",
    }).format(date);
  };

  const scheduledLabel = formatFixtureDateTime(scheduledAt);
  const expiresLabel = formatFixtureDateTime(expiresAt);

  const durationHours = Math.round(
    (expiresAt.getTime() - scheduledAt.getTime()) /
      (1000 * 60 * 60),
  );

  const handleAction = () => {
    // Only the two assigned players can enter this fixture.
    if (!isParticipant) return;

    if (fixture.match) {
      push(
        `/challenges/seasons/${fixture.season}/play/${fixture.id}`,
      );
      return;
    }

    onEnter?.(fixture);
  };

  const status = getFixtureStatus(fixture);

  return (
    <View className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      {status.type === "available" && (
        <View
          pointerEvents="none"
          className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-indigo-500/10"
        />
      )}

      <View className="p-5">
        {/* Header */}
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1 flex-row items-center gap-3">
            <View className="h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 dark:border-indigo-400/15 dark:bg-indigo-500/10">
              <Gamepad2 size={20} color="#6366F1" />
            </View>

            <View className="min-w-0 flex-1">
              <Text className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 dark:text-white/25">
                Day {fixture.season_day} · Match{" "}
                {fixture.fixture_number}
              </Text>

              <Text
                numberOfLines={1}
                className="mt-1 text-base font-semibold text-gray-900 dark:text-white"
              >
                {game.label}
              </Text>

              <Text className="mt-0.5 text-xs text-gray-500 dark:text-white/30">
                {game.description}
              </Text>
            </View>
          </View>

          <StatusBadge status={status.type} />
        </View>

        {/* Players */}
        <View className="mt-5 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800">
          <View className="flex-row items-center justify-between gap-3">
            <PlayerSide
              label={
                isPlayerOne
                  ? "You"
                  : fixture.player_one_username ||
                    `Player ${fixture.player_one ?? ""}`
              }
              score={
                fixture.status === "completed"
                  ? fixture.player_one_points
                  : null
              }
              active={isPlayerOne}
            />

            <View className="h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
              <Text className="text-xs font-bold text-gray-400 dark:text-white/35">
                VS
              </Text>
            </View>

            <PlayerSide
              label={
                isPlayerTwo
                  ? "You"
                  : fixture.player_two_username ||
                    `Player ${fixture.player_two ?? ""}`
              }
              score={
                fixture.status === "completed"
                  ? fixture.player_two_points
                  : null
              }
              active={isPlayerTwo}
              align="right"
            />
          </View>
        </View>

        {/* Winner */}
        {fixture.status === "completed" &&
          fixture.winner_username && (
            <View className="mt-3 flex-row items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 dark:border-emerald-400/15 dark:bg-emerald-400/10">
              <CheckCircle2 size={16} color="#059669" />

              <Text className="flex-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                Winner: {fixture.winner_username}
              </Text>
            </View>
          )}

        {/* Schedule information */}
        <View className="mt-4 gap-2">
          <Info
            icon={<CalendarClock size={14} color="#9CA3AF" />}
            label="Opens"
            value={scheduledLabel}
          />

          <Info
            icon={<Clock3 size={14} color="#9CA3AF" />}
            label="Closes"
            value={expiresLabel}
          />

          <View className="flex-row items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 dark:border-indigo-400/15 dark:bg-indigo-500/10">
            <View className="flex-row items-center gap-1.5">
              <Clock3 size={14} color="#6366F1" />

              <Text className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                Fixture window
              </Text>
            </View>

            <Text className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
              {durationHours} hours
            </Text>
          </View>
        </View>

        {/* Footer */}
        <View className="mt-4 flex-row items-center justify-between gap-3 border-t border-gray-200 pt-4 dark:border-gray-800">
          <View className="min-w-0 flex-1 flex-row items-center gap-2">
            <Swords size={14} color="#9CA3AF" />

            <Text
              numberOfLines={1}
              className="flex-1 text-xs text-gray-500 dark:text-white/30"
            >
              {isParticipant
                ? `Opponent · ${
                    isPlayerOne
                      ? fixture.player_two_username ||
                        `Player ${opponentId}`
                      : fixture.player_one_username ||
                        `Player ${opponentId}`
                  }`
                : "Season fixture"}
            </Text>
          </View>

          {renderAction({
            fixture,
            status: status.type,
            entering,
            isParticipant,
            onClick: handleAction,
          })}
        </View>
      </View>
    </View>
  );
}

function renderAction({
  fixture,
  status,
  entering,
  isParticipant,
  onClick,
}: {
  fixture: HeadToHeadSeasonFixture;
  status: FixtureDisplayStatus;
  entering: boolean;
  isParticipant: boolean;
  onClick: () => void;
}) {
  // Users who are not assigned to this fixture cannot enter it.
  if (!isParticipant) {
    return (
      <View className="rounded-xl border border-gray-200 bg-gray-100 px-3.5 py-2 dark:border-gray-700 dark:bg-gray-800">
        <Text className="text-xs font-semibold text-gray-400 dark:text-white/30">
          Not a participant
        </Text>
      </View>
    );
  }

  if (status === "completed") {
    return (
      <Pressable
        onPress={onClick}
        accessibilityRole="button"
        className="flex-row items-center gap-1.5"
      >
        <Text className="text-xs font-medium text-gray-500 dark:text-white/50">
          View match
        </Text>

        <ArrowRight size={14} color="#9CA3AF" />
      </Pressable>
    );
  }

  if (status === "missed" || status === "cancelled") {
    return (
      <Text className="text-xs text-gray-400 dark:text-white/25">
        No longer available
      </Text>
    );
  }

  // The fixture is not available yet.
  if (status !== "available") {
    return (
      <View className="flex-row items-center gap-2 rounded-xl border border-gray-200 bg-gray-100 px-3.5 py-2 dark:border-gray-700 dark:bg-gray-800">
        <Text className="text-xs font-semibold text-gray-400 dark:text-white/30">
          Enter
        </Text>

        <ArrowRight size={14} color="#9CA3AF" />
      </View>
    );
  }

  // Available, but an entry operation is already in progress.
  if (entering) {
    return (
      <View className="flex-row items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 dark:border-indigo-400/15 dark:bg-indigo-500/10">
        <ActivityIndicator size="small" color="#6366F1" />

        <Text className="text-xs font-semibold text-indigo-400 dark:text-indigo-300/50">
          Entering...
        </Text>
      </View>
    );
  }

  // An available fixture with an existing match can be opened directly.
  if (fixture.match) {
    return (
      <Pressable
        onPress={onClick}
        accessibilityRole="button"
        className="flex-row items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 active:opacity-80 dark:bg-indigo-500/15"
      >
        <Text className="text-xs font-semibold text-white dark:text-indigo-300">
          Enter Match
        </Text>

        <ArrowRight size={14} color="#FFFFFF" />
      </Pressable>
    );
  }

  // Available, but no match has been created yet.
  return (
    <Pressable
      onPress={onClick}
      accessibilityRole="button"
      className="flex-row items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 active:opacity-80 dark:bg-indigo-500/15"
    >
      <Text className="text-xs font-semibold text-white dark:text-indigo-300">
        Enter
      </Text>

      <ArrowRight size={14} color="#FFFFFF" />
    </Pressable>
  );
}

type FixtureDisplayStatus =
  | "available"
  | "scheduled"
  | "completed"
  | "missed"
  | "cancelled";

function getFixtureStatus(
  fixture: HeadToHeadSeasonFixture,
): {
  type: FixtureDisplayStatus;
} {
  switch (fixture.status) {
    case "completed":
      return { type: "completed" };

    case "missed":
      return { type: "missed" };

    case "cancelled":
      return { type: "cancelled" };

    case "ready":
      return { type: "available" };

    case "scheduled": {
      const now = Date.now();
      const start = new Date(fixture.scheduled_at).getTime();
      const end = new Date(fixture.expires_at).getTime();

      if (now >= start && now <= end) {
        return { type: "available" };
      }

      return { type: "scheduled" };
    }

    default:
      return { type: "scheduled" };
  }
}

function StatusBadge({
  status,
}: {
  status: FixtureDisplayStatus;
}) {
  const config: Record<
    FixtureDisplayStatus,
    {
      label: string;
      color: string;
      backgroundColor: string;
      borderColor: string;
      icon: typeof CheckCircle2;
    }
  > = {
    available: {
      label: "Available",
      color: "#047857",
      backgroundColor: "#ECFDF5",
      borderColor: "#A7F3D0",
      icon: CircleDot,
    },

    scheduled: {
      label: "Scheduled",
      color: "#6B7280",
      backgroundColor: "#F9FAFB",
      borderColor: "#E5E7EB",
      icon: Clock3,
    },

    completed: {
      label: "Completed",
      color: "#4338CA",
      backgroundColor: "#EEF2FF",
      borderColor: "#C7D2FE",
      icon: CheckCircle2,
    },

    missed: {
      label: "Missed",
      color: "#B45309",
      backgroundColor: "#FFFBEB",
      borderColor: "#FDE68A",
      icon: XCircle,
    },

    cancelled: {
      label: "Cancelled",
      color: "#B91C1C",
      backgroundColor: "#FEF2F2",
      borderColor: "#FECACA",
      icon: XCircle,
    },
  };

  const item = config[status];
  const Icon = item.icon;

  return (
    <View
      className="shrink-0 flex-row items-center gap-1.5 rounded-full border px-2.5 py-1.5"
      style={{
        backgroundColor: item.backgroundColor,
        borderColor: item.borderColor,
      }}
    >
      <Icon size={12} color={item.color} />

      <Text
        className="text-[10px] font-medium"
        style={{ color: item.color }}
      >
        {item.label}
      </Text>
    </View>
  );
}

function PlayerSide({
  label,
  score,
  active,
  align = "left",
}: {
  label: string;
  score: number | null;
  active?: boolean;
  align?: "left" | "right";
}) {
  return (
    <View
      className={[
        "min-w-0 flex-1",
        align === "right" ? "items-end" : "items-start",
      ].join(" ")}
    >
      <Text
        numberOfLines={1}
        className={[
          "text-sm font-medium",
          active
            ? "text-indigo-600 dark:text-indigo-300"
            : "text-gray-600 dark:text-white/60",
        ].join(" ")}
      >
        {label}
      </Text>

      {score !== null && (
        <Text className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
          {score}
        </Text>
      )}
    </View>
  );
}

function Info({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 dark:border-gray-800 dark:bg-gray-800">
      <View className="flex-row items-center gap-1.5">
        {icon}

        <Text className="text-[9px] uppercase tracking-wider text-gray-400 dark:text-white/25">
          {label}
        </Text>
      </View>

      <Text className="mt-1 text-xs font-medium text-gray-700 dark:text-white/60">
        {value}
      </Text>
    </View>
  );
}