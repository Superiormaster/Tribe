import {
  useState,
} from "react";

import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Flag,
  Lock,
  Play,
  Shield,
  XCircle,
} from "lucide-react-native";

import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import type { ReactNode } from "react";

import type {
  HeadToHeadSeason,
} from "@/utils/types/challenges";

import SeasonStatus from "./SeasonStatus";

type SeasonManagementProps = {
  season: HeadToHeadSeason;
  currentUserId?: number;

  onOpen?: () => Promise<void> | void;
  onLock?: () => Promise<void> | void;
  onStart?: () => Promise<void> | void;
  onComplete?: () => Promise<void> | void;
  onCancel?: () => Promise<void> | void;

  loading?: boolean;
};

type SeasonAction =
  | "open"
  | "lock"
  | "start"
  | "complete"
  | "cancel"
  | null;

export default function SeasonManagement({
  season,
  currentUserId,
  onOpen,
  onLock,
  onStart,
  onComplete,
  onCancel,
  loading = false,
}: SeasonManagementProps) {
  const [action, setAction] = useState<SeasonAction>(null);
  const [error, setError] = useState<string | null>(null);

  const isCreator =
    currentUserId !== undefined &&
    season.created_by === currentUserId;

  if (!isCreator) {
    return null;
  }

  const runAction = async (
    actionName: Exclude<SeasonAction, null>,
    callback?: () => Promise<void> | void,
  ) => {
    if (!callback || action || loading) return;

    setError(null);
    setAction(actionName);

    try {
      await callback();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setAction(null);
    }
  };

  return (
    <View className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <View className="border-b border-gray-200 px-5 py-5 dark:border-gray-800">
        <View className="flex-row items-start justify-between gap-4">
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Shield size={16} color="#4F46E5" />

              <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                Season Management
              </Text>
            </View>

            <Text className="mt-1.5 max-w-md text-xs leading-5 text-gray-500 dark:text-white/40">
              Manage the lifecycle of your season. Player results,
              fixture generation and settlement remain server-controlled.
            </Text>
          </View>

          <SeasonStatus status={season.status} size="sm" />
        </View>
      </View>

      <View className="p-5">
        <Lifecycle
          season={season}
          action={action}
          disabled={loading}
          onOpen={() => runAction("open", onOpen)}
          onLock={() => runAction("lock", onLock)}
          onStart={() => runAction("start", onStart)}
          onComplete={() => runAction("complete", onComplete)}
        />

        {error && (
          <View className="mt-4 flex-row items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-400/15 dark:bg-red-400/10">
            <AlertTriangle
              size={16}
              color="#DC2626"
              style={{ marginTop: 2 }}
            />

            <View className="flex-1">
              <Text className="text-xs font-semibold text-red-600 dark:text-red-300">
                Action failed
              </Text>

              <Text className="mt-1 text-xs leading-5 text-red-500 dark:text-red-300/60">
                {error}
              </Text>
            </View>
          </View>
        )}

        <DangerZone
          season={season}
          loading={loading || action !== null}
          cancelling={action === "cancel"}
          onCancel={() => runAction("cancel", onCancel)}
        />
      </View>
    </View>
  );
}

function Lifecycle({
  season,
  action,
  disabled,
  onOpen,
  onLock,
  onStart,
  onComplete,
}: {
  season: HeadToHeadSeason;
  action: SeasonAction;
  disabled: boolean;
  onOpen: () => void;
  onLock: () => void;
  onStart: () => void;
  onComplete: () => void;
}) {
  const registrationLocked =
    season.metadata?.registration_locked === true;

  if (season.status === "draft") {
    return (
      <View className="gap-3">
        <ManagementStep
          icon={<CircleDot size={16} color="#4F46E5" />}
          title="Registration"
          description="Make the season available for players to join."
          state="current"
          action={
            <ActionButton
              label="Open Registration"
              icon={<Play size={14} />}
              onPress={onOpen}
              loading={action === "open"}
              disabled={disabled}
            />
          }
        />

        <LifecycleHint>
          Players cannot join while the season is still a draft.
        </LifecycleHint>
      </View>
    );
  }

  if (season.status === "open" && !registrationLocked) {
    return (
      <View className="gap-3">
        <ManagementStep
          icon={<CircleDot size={16} color="#059669" />}
          title="Registration is open"
          description="Players can currently join the season."
          state="complete"
        />

        <ManagementStep
          icon={<Lock size={16} color="#4F46E5" />}
          title="Lock registration"
          description="Validate the final player list and prevent further registrations."
          state="current"
          action={
            <ActionButton
              label="Lock Registration"
              icon={<Lock size={14} />}
              onPress={onLock}
              loading={action === "lock"}
              disabled={disabled}
              variant="secondary"
            />
          }
        />

        <LifecycleHint>
          After registration is locked, you can start the season and generate fixtures.
        </LifecycleHint>
      </View>
    );
  }

  if (season.status === "open" && registrationLocked) {
    return (
      <View className="gap-3">
        <ManagementStep
          icon={<CheckCircle2 size={16} color="#059669" />}
          title="Registration locked"
          description={
            `${season.metadata?.locked_player_count ?? "Final"} players registered. ` +
            "New players can no longer join."
          }
          state="complete"
        />

        <ManagementStep
          icon={<Play size={16} color="#4F46E5" />}
          title="Ready to start"
          description="Generate the season fixtures and begin the competition."
          state="current"
          action={
            <ActionButton
              label="Start Season"
              icon={<Play size={14} />}
              onPress={onStart}
              loading={action === "start"}
              disabled={disabled}
            />
          }
        />

        <LifecycleHint>
          Starting the season generates the fixture schedule before the season goes live.
        </LifecycleHint>
      </View>
    );
  }

  if (season.status === "live") {
    return (
      <View className="gap-3">
        <ManagementStep
          icon={<CheckCircle2 size={16} color="#059669" />}
          title="Season is live"
          description="Players are competing according to the generated schedule."
          state="current"
        />

        <ManagementStep
          icon={<Flag size={16} color="#4F46E5" />}
          title="Complete season"
          description="Finalize the season after its competition period has ended."
          state="current"
          action={
            <ActionButton
              label="Complete Season"
              icon={<Flag size={14} />}
              onPress={onComplete}
              loading={action === "complete"}
              disabled={disabled}
              variant="secondary"
            />
          }
        />

        <LifecycleHint>
          Completion should only be used when the season is ready for
          final settlement.
        </LifecycleHint>
      </View>
    );
  }

  if (season.status === "completed") {
    return (
      <View className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-400/15 dark:bg-emerald-400/10">
        <View className="flex-row items-start gap-3">
          <CheckCircle2
            size={20}
            color="#059669"
            style={{ marginTop: 2 }}
          />

          <View className="flex-1">
            <Text className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              Season completed
            </Text>

            <Text className="mt-1 text-xs leading-5 text-emerald-600 dark:text-emerald-300/60">
              The season lifecycle is closed. Final standings and rewards
              are handled by the backend settlement flow.
            </Text>
          </View>
        </View>
      </View>
    );
  }

  if (season.status === "cancelled") {
    return (
      <View className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-400/15 dark:bg-red-400/10">
        <View className="flex-row items-start gap-3">
          <XCircle
            size={20}
            color="#DC2626"
            style={{ marginTop: 2 }}
          />

          <View className="flex-1">
            <Text className="text-sm font-semibold text-red-700 dark:text-red-300">
              Season cancelled
            </Text>

            <Text className="mt-1 text-xs leading-5 text-red-600 dark:text-red-300/60">
              This season can no longer accept players or matches.
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return null;
}

function ManagementStep({
  icon,
  title,
  description,
  state,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  state: "current" | "complete";
  action?: ReactNode;
}) {
  const isCurrent = state === "current";

  return (
    <View
      className={[
        "rounded-2xl border p-4",
        isCurrent
          ? "border-indigo-200 bg-indigo-50 dark:border-indigo-400/15 dark:bg-indigo-500/10"
          : "border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-800",
      ].join(" ")}
    >
      <View className="flex-row items-start gap-3">
        <View
          className={[
            "h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
            isCurrent
              ? "border-indigo-200 bg-indigo-100 dark:border-indigo-400/15 dark:bg-indigo-500/10"
              : "border-emerald-200 bg-emerald-50 dark:border-emerald-400/15 dark:bg-emerald-400/10",
          ].join(" ")}
        >
          {icon}
        </View>

        <View className="min-w-0 flex-1">
          <Text className="text-sm font-medium text-gray-800 dark:text-white/80">
            {title}
          </Text>

          <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/35">
            {description}
          </Text>
        </View>

        {action && (
          <View className="shrink-0">
            {action}
          </View>
        )}
      </View>
    </View>
  );
}

function ActionButton({
  label,
  icon,
  onPress,
  loading,
  disabled,
  variant = "primary",
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary";
}) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      className={[
        "flex-row items-center gap-2 rounded-xl px-3 py-2",
        variant === "primary"
          ? "bg-indigo-600 dark:bg-indigo-500/20"
          : "border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800",
        isDisabled ? "opacity-50" : "active:opacity-80",
      ].join(" ")}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === "primary" ? "#FFFFFF" : "#6B7280"}
        />
      ) : (
        icon
      )}

      <Text
        className={[
          "text-xs font-semibold",
          variant === "primary"
            ? "text-white dark:text-indigo-300"
            : "text-gray-600 dark:text-white/60",
        ].join(" ")}
      >
        {loading ? "Working..." : label}
      </Text>

      {!loading && (
        <ChevronRight
          size={14}
          color={variant === "primary" ? "#FFFFFF" : "#9CA3AF"}
          style={{ opacity: 0.5 }}
        />
      )}
    </Pressable>
  );
}

function LifecycleHint({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Text className="px-1 text-[10px] leading-5 text-gray-400 dark:text-white/25">
      {children}
    </Text>
  );
}

function DangerZone({
  season,
  loading,
  cancelling,
  onCancel,
}: {
  season: HeadToHeadSeason;
  loading: boolean;
  cancelling: boolean;
  onCancel: () => void;
}) {
  const canCancel =
    season.status === "draft" ||
    season.status === "open" ||
    season.status === "live";

  if (!canCancel) {
    return null;
  }

  return (
    <View className="mt-7 border-t border-red-200 pt-5 dark:border-red-400/10">
      <View className="mb-3">
        <Text className="text-[10px] font-semibold uppercase tracking-widest text-red-500/70 dark:text-red-300/50">
          Danger Zone
        </Text>

        <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/25">
          Cancelling permanently ends this season lifecycle.
        </Text>
      </View>

      <Pressable
        disabled={loading}
        onPress={onCancel}
        accessibilityRole="button"
        className={[
          "flex-row items-center gap-2 self-start rounded-xl border px-3.5 py-2.5",
          "border-red-200 bg-red-50 dark:border-red-400/15 dark:bg-red-400/10",
          loading ? "opacity-40" : "active:opacity-70",
        ].join(" ")}
      >
        {cancelling ? (
          <ActivityIndicator size="small" color="#DC2626" />
        ) : (
          <XCircle size={16} color="#DC2626" />
        )}

        <Text className="text-xs font-semibold text-red-600 dark:text-red-300">
          {cancelling ? "Cancelling..." : "Cancel Season"}
        </Text>
      </Pressable>
    </View>
  );
}