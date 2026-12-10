"use client";

import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CircleDot,
  Clock3,
  Gamepad2,
  Swords,
  XCircle,
} from "lucide-react";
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
    <article
      className="
        relative overflow-hidden rounded-3xl
        border border-gray-200 bg-white

        dark:border-gray-800
        dark:bg-gray-900
      "
    >
      {status.type === "available" && (
        <div
          className="
            pointer-events-none absolute -right-16 -top-16
            h-40 w-40 rounded-full
            bg-indigo-500/[0.06] blur-3xl

            dark:bg-indigo-500/[0.09]
          "
        />
      )}

      <div className="relative p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="
                flex h-11 w-11 shrink-0 items-center justify-center
                rounded-2xl border
                border-indigo-200 bg-indigo-50
                text-indigo-600

                dark:border-indigo-400/15
                dark:bg-indigo-500/10
                dark:text-indigo-300
              "
            >
              <Gamepad2 className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <p
                className="
                  text-[10px] font-semibold uppercase tracking-[0.18em]
                  text-gray-400

                  dark:text-white/25
                "
              >
                Day {fixture.season_day} · Match{" "}
                {fixture.fixture_number}
              </p>

              <h3
                className="
                  mt-1 truncate text-base font-semibold
                  text-gray-900

                  dark:text-white
                "
              >
                {game.label}
              </h3>

              <p
                className="
                  mt-0.5 text-xs
                  text-gray-500

                  dark:text-white/30
                "
              >
                {game.description}
              </p>
            </div>
          </div>

          <StatusBadge status={status.type} />
        </div>

        <div
          className="
            mt-5 rounded-2xl border
            border-gray-200 bg-gray-50
            p-4

            dark:border-gray-800
            dark:bg-gray-800
          "
        >
          <div className="flex items-center justify-between gap-4">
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

            <div className="flex shrink-0 flex-col items-center">
              <div
                className="
                  flex h-9 w-9 items-center justify-center
                  rounded-xl border
                  border-gray-200 bg-white
                  text-xs font-bold text-gray-400

                  dark:border-gray-700
                  dark:bg-gray-900
                  dark:text-white/35
                "
              >
                VS
              </div>
            </div>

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
          </div>
        </div>

        {fixture.status === "completed" && fixture.winner_username && (
          <div
            className="
              mt-3 flex items-center gap-2
              rounded-xl border
              border-emerald-200 bg-emerald-50
              px-3 py-2.5
        
              dark:border-emerald-400/15
              dark:bg-emerald-400/10
            "
          >
            <CheckCircle2
              className="
                h-4 w-4 shrink-0
                text-emerald-600
        
                dark:text-emerald-300
              "
            />
        
            <p
              className="
                text-xs font-medium
                text-emerald-700
        
                dark:text-emerald-300
              "
            >
              Winner: {fixture.winner_username}
            </p>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-2">

          <Info
            icon={<CalendarClock className="h-3.5 w-3.5" />}
            label="Opens"
            value={scheduledLabel}
          />
        
          <Info
            icon={<Clock3 className="h-3.5 w-3.5" />}
            label="Closes"
            value={expiresLabel}
          />
        
          <div
            className="
              flex items-center justify-between
              rounded-xl border
              border-indigo-200 bg-indigo-50
              px-3 py-2.5
        
              dark:border-indigo-400/15
              dark:bg-indigo-500/10
            "
          >
            <div
              className="
                flex items-center gap-1.5
                text-[10px] font-semibold uppercase tracking-wider
                text-indigo-600
        
                dark:text-indigo-300
              "
            >
              <Clock3 className="h-3.5 w-3.5" />
        
              Fixture window
            </div>
        
            <span
              className="
                text-xs font-bold
                text-indigo-700
        
                dark:text-indigo-300
              "
            >
              {durationHours} hours
            </span>
          </div>
        
        </div>

        <div
          className="
            mt-4 flex items-center justify-between
            border-t border-gray-200
            pt-4

            dark:border-gray-800
          "
        >
          <div
            className="
              flex items-center gap-2 text-xs
              text-gray-500

              dark:text-white/30
            "
          >
            <Swords className="h-3.5 w-3.5" />

            {isParticipant
              ? `Opponent · ${
                  isPlayerOne
                    ? fixture.player_two_username || `Player ${opponentId}`
                    : fixture.player_one_username || `Player ${opponentId}`
                }`
              : "Season fixture"}
          </div>

          {renderAction({
            fixture,
            status: status.type,
            entering,
            isParticipant,
            onClick: handleAction,
          })}
        </div>
      </div>
    </article>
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
      <button
        type="button"
        disabled
        className="
          inline-flex cursor-not-allowed items-center gap-2
          rounded-xl border
          border-gray-200 bg-gray-100
          px-3.5 py-2
          text-xs font-semibold
          text-gray-400 opacity-60

          dark:border-gray-700
          dark:bg-gray-800
          dark:text-white/30
        "
      >
        Not a participant
      </button>
    );
  }
  
  if (status === "completed") {
    return (
      <button
        type="button"
        onClick={onClick}
        className="
          inline-flex items-center gap-1.5
          text-xs font-medium
          text-gray-500
          transition hover:text-gray-900

          dark:text-white/50
          dark:hover:text-white
        "
      >
        View match
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    );
  }

  if (status === "missed" || status === "cancelled") {
    return (
      <span
        className="
          text-xs
          text-gray-400
          dark:text-white/25
        "
      >
        No longer available
      </span>
    );
  }

  // The fixture is not available yet.
  if (status !== "available") {
    return (
      <button
        type="button"
        disabled
        className="
          inline-flex cursor-not-allowed items-center gap-2
          rounded-xl border
          border-gray-200 bg-gray-100
          px-3.5 py-2
          text-xs font-semibold
          text-gray-400 opacity-60

          dark:border-gray-700
          dark:bg-gray-800
          dark:text-white/30
          dark:opacity-50
        "
      >
        Enter
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    );
  }

  // Available, but an entry operation is already in progress.
  if (entering) {
    return (
      <button
        type="button"
        disabled
        className="
          inline-flex cursor-wait items-center gap-2
          rounded-xl border
          border-indigo-200 bg-indigo-50
          px-3.5 py-2
          text-xs font-semibold
          text-indigo-400 opacity-70

          dark:border-indigo-400/15
          dark:bg-indigo-500/10
          dark:text-indigo-300/50
        "
      >
        <span
          className="
            h-3 w-3 animate-spin rounded-full
            border border-current
            border-t-transparent
          "
        />

        Entering...
      </button>
    );
  }

  // An available fixture with an existing match can be opened directly.
  if (fixture.match) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="
          inline-flex items-center gap-2
          rounded-xl px-3.5 py-2
          text-xs font-semibold
          transition active:scale-[0.98]

          bg-indigo-600 text-white
          hover:bg-indigo-700

          dark:bg-indigo-500/15
          dark:text-indigo-300
          dark:hover:bg-indigo-500/25
        "
      >
        Enter Match
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    );
  }

  // Available, but no match has been created yet.
  return (
    <button
      type="button"
      onClick={onClick}
      className="
        inline-flex items-center gap-2
        rounded-xl px-3.5 py-2
        text-xs font-semibold
        transition active:scale-[0.98]

        bg-indigo-600 text-white
        hover:bg-indigo-700

        dark:bg-indigo-500/15
        dark:text-indigo-300
        dark:hover:bg-indigo-500/25
      "
    >
      Enter
      <ArrowRight className="h-3.5 w-3.5" />
    </button>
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
      className: string;
      icon: typeof CheckCircle2;
    }
  > = {
    available: {
      label: "Available",
      className: `
        border-emerald-200 bg-emerald-50 text-emerald-700
        dark:border-emerald-400/20
        dark:bg-emerald-400/10
        dark:text-emerald-300
      `,
      icon: CircleDot,
    },

    scheduled: {
      label: "Scheduled",
      className: `
        border-gray-200 bg-gray-50 text-gray-500
        dark:border-gray-700
        dark:bg-gray-800
        dark:text-white/40
      `,
      icon: Clock3,
    },

    completed: {
      label: "Completed",
      className: `
        border-indigo-200 bg-indigo-50 text-indigo-700
        dark:border-indigo-400/20
        dark:bg-indigo-400/10
        dark:text-indigo-300
      `,
      icon: CheckCircle2,
    },

    missed: {
      label: "Missed",
      className: `
        border-amber-200 bg-amber-50 text-amber-700
        dark:border-amber-400/20
        dark:bg-amber-400/10
        dark:text-amber-300
      `,
      icon: XCircle,
    },

    cancelled: {
      label: "Cancelled",
      className: `
        border-red-200 bg-red-50 text-red-700
        dark:border-red-400/20
        dark:bg-red-400/10
        dark:text-red-300
      `,
      icon: XCircle,
    },
  };

  const item = config[status];
  const Icon = item.icon;

  return (
    <span
      className={[
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-medium",
        item.className,
      ].join(" ")}
    >
      <Icon className="h-3 w-3" />
      {item.label}
    </span>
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
    <div
      className={[
        "min-w-0 flex-1",
        align === "right" ? "text-right" : "",
      ].join(" ")}
    >
      <p
        className={[
          "truncate text-sm font-medium",
          active
            ? "text-indigo-600 dark:text-indigo-300"
            : "text-gray-600 dark:text-white/60",
        ].join(" ")}
      >
        {label}
      </p>

      {score !== null && (
        <p
          className="
            mt-1 text-lg font-bold
            text-gray-900

            dark:text-white
          "
        >
          {score}
        </p>
      )}
    </div>
  );
}

function Info({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div
      className="
        rounded-xl border
        border-gray-200 bg-gray-50
        px-3 py-2.5

        dark:border-gray-800
        dark:bg-gray-800
      "
    >
      <div
        className="
          flex items-center gap-1.5
          text-[9px] uppercase tracking-wider
          text-gray-400

          dark:text-white/25
        "
      >
        {icon}
        {label}
      </div>

      <p
        className="
          mt-1 text-xs font-medium
          text-gray-700

          dark:text-white/60
        "
      >
        {value}
      </p>
    </div>
  );
}