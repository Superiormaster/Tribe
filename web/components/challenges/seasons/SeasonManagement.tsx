"use client";

import { useState } from "react";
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
} from "lucide-react";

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
  const [action, setAction] = useState<
    "open" | "lock" | "start" | "complete" | "cancel" | null
  >(null);

  const [error, setError] = useState<string | null>(null);

  const isCreator =
    currentUserId !== undefined &&
    season.created_by === currentUserId;

  if (!isCreator) {
    return null;
  }

  const runAction = async (
    actionName: Exclude<typeof action, null>,
    callback?: () => Promise<void> | void,
  ) => {
    if (!callback || action || loading) return;

    setError(null);
    setAction(actionName);

    try {
      await callback();
    } catch (err) {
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
    <section
      className="
        overflow-hidden rounded-3xl
        border border-gray-200 bg-white

        dark:border-gray-800
        dark:bg-gray-900
      "
    >
      <div
        className="
          border-b border-gray-200
          px-5 py-5

          dark:border-gray-800
        "
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Shield
                className="
                  h-4 w-4
                  text-indigo-600
                  dark:text-indigo-300
                "
              />

              <h2
                className="
                  text-sm font-semibold
                  text-gray-900
                  dark:text-white
                "
              >
                Season Management
              </h2>
            </div>

            <p
              className="
                mt-1.5 max-w-md text-xs leading-5
                text-gray-500
                dark:text-white/40
              "
            >
              Manage the lifecycle of your season. Player results,
              fixture generation and settlement remain server-controlled.
            </p>
          </div>

          <SeasonStatus status={season.status} size="sm" />
        </div>
      </div>

      <div className="p-5">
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
          <div
            className="
              mt-4 flex items-start gap-3 rounded-2xl
              border border-red-200 bg-red-50 p-4

              dark:border-red-400/15
              dark:bg-red-400/[0.06]
            "
          >
            <AlertTriangle
              className="
                mt-0.5 h-4 w-4 shrink-0
                text-red-600
                dark:text-red-300
              "
            />

            <div>
              <p
                className="
                  text-xs font-semibold
                  text-red-600
                  dark:text-red-300
                "
              >
                Action failed
              </p>

              <p
                className="
                  mt-1 text-xs leading-5
                  text-red-500
                  dark:text-red-300/60
                "
              >
                {error}
              </p>
            </div>
          </div>
        )}

        <DangerZone
          season={season}
          loading={loading || action !== null}
          cancelling={action === "cancel"}
          onCancel={() => runAction("cancel", onCancel)}
        />
      </div>
    </section>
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
  action: "open" | "lock" | "start" | "complete" | "cancel" | null;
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
      <div className="space-y-3">
        <ManagementStep
          icon={<CircleDot className="h-4 w-4" />}
          title="Registration"
          description="Make the season available for players to join."
          state="current"
          action={
            <ActionButton
              label="Open Registration"
              icon={<Play className="h-4 w-4" />}
              onClick={onOpen}
              loading={action === "open"}
              disabled={disabled}
            />
          }
        />

        <LifecycleHint>
          Players cannot join while the season is still a draft.
        </LifecycleHint>
      </div>
    );
  }

  if (season.status === "open" && !registrationLocked) {
    return (
      <div className="space-y-3">
        <ManagementStep
          icon={<CircleDot className="h-4 w-4" />}
          title="Registration is open"
          description="Players can currently join the season."
          state="complete"
        />
  
        <ManagementStep
          icon={<Lock className="h-4 w-4" />}
          title="Lock registration"
          description="Validate the final player list and prevent further registrations."
          state="current"
          action={
            <ActionButton
              label="Lock Registration"
              icon={<Lock className="h-4 w-4" />}
              onClick={onLock}
              loading={action === "lock"}
              disabled={disabled}
              variant="secondary"
            />
          }
        />
  
        <LifecycleHint>
          After registration is locked, you can start the season and generate fixtures.
        </LifecycleHint>
      </div>
    );
  }
  
  if (season.status === "open" && registrationLocked) {
    return (
      <div className="space-y-3">
        <ManagementStep
          icon={<CheckCircle2 className="h-4 w-4" />}
          title="Registration locked"
          description={
            `${season.metadata?.locked_player_count ?? "Final"} players registered. ` +
            "New players can no longer join."
          }
          state="complete"
        />
  
        <ManagementStep
          icon={<Play className="h-4 w-4" />}
          title="Ready to start"
          description="Generate the season fixtures and begin the competition."
          state="current"
          action={
            <ActionButton
              label="Start Season"
              icon={<Play className="h-4 w-4" />}
              onClick={onStart}
              loading={action === "start"}
              disabled={disabled}
            />
          }
        />
  
        <LifecycleHint>
          Starting the season generates the fixture schedule before the season goes live.
        </LifecycleHint>
      </div>
    );
  }

  if (season.status === "live") {
    return (
      <div className="space-y-3">
        <ManagementStep
          icon={<CheckCircle2 className="h-4 w-4" />}
          title="Season is live"
          description="Players are competing according to the generated schedule."
          state="current"
        />

        <ManagementStep
          icon={<Flag className="h-4 w-4" />}
          title="Complete season"
          description="Finalize the season after its competition period has ended."
          state="current"
          action={
            <ActionButton
              label="Complete Season"
              icon={<Flag className="h-4 w-4" />}
              onClick={onComplete}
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
      </div>
    );
  }

  if (season.status === "completed") {
    return (
      <div
        className="
          rounded-2xl border
          border-emerald-200 bg-emerald-50 p-4

          dark:border-emerald-400/15
          dark:bg-emerald-400/[0.05]
        "
      >
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="
              mt-0.5 h-5 w-5 shrink-0
              text-emerald-600
              dark:text-emerald-300
            "
          />

          <div>
            <p
              className="
                text-sm font-semibold
                text-emerald-700
                dark:text-emerald-300
              "
            >
              Season completed
            </p>

            <p
              className="
                mt-1 text-xs leading-5
                text-emerald-600
                dark:text-emerald-300/50
              "
            >
              The season lifecycle is closed. Final standings and rewards
              are handled by the backend settlement flow.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (season.status === "cancelled") {
    return (
      <div
        className="
          rounded-2xl border
          border-red-200 bg-red-50 p-4

          dark:border-red-400/15
          dark:bg-red-400/[0.05]
        "
      >
        <div className="flex items-start gap-3">
          <XCircle
            className="
              mt-0.5 h-5 w-5 shrink-0
              text-red-600
              dark:text-red-300
            "
          />

          <div>
            <p
              className="
                text-sm font-semibold
                text-red-700
                dark:text-red-300
              "
            >
              Season cancelled
            </p>

            <p
              className="
                mt-1 text-xs leading-5
                text-red-600
                dark:text-red-300/50
              "
            >
              This season can no longer accept players or matches.
            </p>
          </div>
        </div>
      </div>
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
  icon: React.ReactNode;
  title: string;
  description: string;
  state: "current" | "complete";
  action?: React.ReactNode;
}) {
  return (
    <div
      className={[
        "rounded-2xl border p-4",
        state === "current"
          ? [
              "border-indigo-200 bg-indigo-50",
              "dark:border-indigo-400/15 dark:bg-indigo-500/[0.045]",
            ].join(" ")
          : [
              "border-gray-200 bg-gray-50",
              "dark:border-gray-800 dark:bg-gray-800",
            ].join(" "),
      ].join(" ")}
    >
      <div className="flex items-start gap-3">
        <div
          className={[
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
            state === "current"
              ? [
                  "border-indigo-200 bg-indigo-100 text-indigo-600",
                  "dark:border-indigo-400/15 dark:bg-indigo-500/10 dark:text-indigo-300",
                ].join(" ")
              : [
                  "border-emerald-200 bg-emerald-50 text-emerald-600",
                  "dark:border-emerald-400/15 dark:bg-emerald-400/10 dark:text-emerald-300",
                ].join(" "),
          ].join(" ")}
        >
          {icon}
        </div>

        <div className="min-w-0 flex-1">
          <p
            className="
              text-sm font-medium
              text-gray-800
              dark:text-white/80
            "
          >
            {title}
          </p>

          <p
            className="
              mt-1 text-xs leading-5
              text-gray-500
              dark:text-white/35
            "
          >
            {description}
          </p>
        </div>

        {action && (
          <div className="shrink-0">
            {action}
          </div>
        )}
      </div>
    </div>
  );
}

function ActionButton({
  label,
  icon,
  onClick,
  loading,
  disabled,
  variant = "primary",
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary";
}) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={onClick}
      className={[
        "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition active:scale-[0.98]",

        variant === "primary"
          ? [
              "bg-indigo-600 text-white",
              "hover:bg-indigo-700",
              "dark:bg-indigo-500/15 dark:text-indigo-300",
              "dark:hover:bg-indigo-500/25 dark:hover:text-indigo-200",
            ].join(" ")
          : [
              "border border-gray-200 bg-gray-50 text-gray-600",
              "hover:bg-gray-100 hover:text-gray-900",
              "dark:border-gray-700 dark:bg-gray-800",
              "dark:text-white/60 dark:hover:bg-gray-700 dark:hover:text-white",
            ].join(" "),

        disabled || loading
          ? "cursor-not-allowed opacity-50"
          : "",
      ].join(" ")}
    >
      {loading ? (
        <span
          className="
            h-3.5 w-3.5 animate-spin rounded-full
            border border-current/30 border-t-current
          "
        />
      ) : (
        icon
      )}

      {loading ? "Working..." : label}

      {!loading && (
        <ChevronRight className="h-3.5 w-3.5 opacity-40" />
      )}
    </button>
  );
}

function LifecycleHint({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="
        px-1 text-[10px] leading-5
        text-gray-400
        dark:text-white/25
      "
    >
      {children}
    </div>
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
    <div
      className="
        mt-7 border-t border-red-200 pt-5
        dark:border-red-400/[0.08]
      "
    >
      <div className="mb-3">
        <p
          className="
            text-[10px] font-semibold uppercase tracking-[0.18em]
            text-red-500/70
            dark:text-red-300/50
          "
        >
          Danger Zone
        </p>

        <p
          className="
            mt-1 text-xs leading-5
            text-gray-500
            dark:text-white/25
          "
        >
          Cancelling permanently ends this season lifecycle.
        </p>
      </div>

      <button
        type="button"
        disabled={loading}
        onClick={onCancel}
        className="
          inline-flex items-center gap-2 rounded-xl
          border px-3.5 py-2.5
          text-xs font-semibold transition

          border-red-200 bg-red-50
          text-red-600
          hover:border-red-300 hover:bg-red-100 hover:text-red-700

          dark:border-red-400/15
          dark:bg-red-400/[0.04]
          dark:text-red-300/70
          dark:hover:border-red-400/25
          dark:hover:bg-red-400/[0.08]
          dark:hover:text-red-300

          disabled:cursor-not-allowed
          disabled:opacity-40
        "
      >
        {cancelling ? (
          <span
            className="
              h-3.5 w-3.5 animate-spin rounded-full
              border border-red-300/30 border-t-red-300
            "
          />
        ) : (
          <XCircle className="h-4 w-4" />
        )}

        {cancelling ? "Cancelling..." : "Cancel Season"}
      </button>
    </div>
  );
}