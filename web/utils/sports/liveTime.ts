export interface LiveClock {
  running?: boolean;
  minute?: number | null;
  extra?: number | null;
  synced_at?: string | null;
}

export interface LiveTimeInput {
  live_clock?: LiveClock;

  // Fallback fields
  status?: string | null;
  elapsed_minutes?: number | null;
  elapsed_extra?: number | null;
  last_provider_sync?: string | null;
}

const STOPPED_STATUSES = new Set([
  "half_time",
  "halftime",
  "ht",
  "break",
  "finished",
  "ft",
  "postponed",
  "cancelled",
  "suspended",
  "abandoned",
]);

export function getLiveElapsed(
  match: LiveTimeInput,
  now = Date.now()
) {
  const clock = match.live_clock;

  const minute =
    clock?.minute ??
    match.elapsed_minutes ??
    null;

  const extra =
    clock?.extra ??
    match.elapsed_extra ??
    null;

  const syncedAt =
    clock?.synced_at ??
    match.last_provider_sync ??
    null;

  if (
    minute === null ||
    minute === undefined
  ) {
    return {
      minutes: null,
      seconds: 0,
      extra,
      label: "LIVE",
    };
  }

  const status = String(
    match.status ?? ""
  ).toLowerCase();

  /*
   * Backend is the authority.
   *
   * If live_clock.running exists,
   * use it directly.
   */
  const running =
    clock?.running !== undefined
      ? clock.running
      : !STOPPED_STATUSES.has(status);

  /*
   * Match is stopped.
   *
   * Especially halftime.
   */
  if (!running) {
    if (
      status === "half_time" ||
      status === "halftime" ||
      status === "ht" ||
      status === "break"
    ) {
      return {
        minutes: minute,
        seconds: 0,
        extra,
        label: "HT",
      };
    }

    return {
      minutes: minute,
      seconds: 0,
      extra,
      label: formatNormalTime(
        minute,
        0
      ),
    };
  }

  /*
   * We cannot continue the clock without
   * knowing when the backend snapshot was taken.
   */
  if (!syncedAt) {
    return {
      minutes: minute,
      seconds: 0,
      extra,
      label: formatNormalTime(
        minute,
        0
      ),
    };
  }

  const syncedTimestamp =
    new Date(syncedAt).getTime();

  if (
    Number.isNaN(syncedTimestamp)
  ) {
    return {
      minutes: minute,
      seconds: 0,
      extra,
      label: formatNormalTime(
        minute,
        0
      ),
    };
  }

  /*
   * Seconds since the backend/provider snapshot.
   */
  const secondsSinceSync = Math.max(
    0,
    Math.floor(
      (now - syncedTimestamp) / 1000
    )
  );

  /*
   * IMPORTANT:
   *
   * minute is already the provider's
   * match minute.
   *
   * extra is NOT added here.
   */
  const totalSeconds =
    minute * 60 +
    secondsSinceSync;

  const currentMinute =
    Math.floor(
      totalSeconds / 60
    );

  const currentSeconds =
    totalSeconds % 60;

  return {
    minutes: currentMinute,
    seconds: currentSeconds,
    extra,
    label: formatNormalTime(
      currentMinute,
      currentSeconds
    ),
  };
}

function formatNormalTime(
  minutes: number,
  seconds: number
) {
  return `${minutes}:${String(
    seconds
  ).padStart(2, "0")}`;
}