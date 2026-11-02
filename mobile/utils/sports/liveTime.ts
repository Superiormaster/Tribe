export interface LiveTimeInput {
  status?: string | null;
  elapsed_minutes?: number | null;
  elapsed_extra?: number | null;

  /**
   * When the provider snapshot was synchronized.
   *
   * This should be an ISO timestamp such as:
   * 2026-10-01T00:40:00+01:00
   */
  last_provider_sync?: string | null;
}

const RUNNING_STATUSES = new Set([
  "live",
  "1h",
  "2h",
  "first_half",
  "second_half",
  "extra_time",
  "overtime",
]);

const STOPPED_STATUSES = new Set([
  "halftime",
  "ht",
  "break",
  "finished",
  "ft",
  "postponed",
  "cancelled",
]);

export function getLiveElapsed(
  match: LiveTimeInput,
  now = Date.now()
): {
  minutes: number | null;
  extra: number | null;
  label: string;
} {
  const baseMinutes = match.elapsed_minutes;

  if (
    baseMinutes === undefined ||
    baseMinutes === null
  ) {
    return {
      minutes: null,
      extra: null,
      label: "LIVE",
    };
  }

  const status = String(
    match.status ?? ""
  ).toLowerCase();

  // Halftime/break/finished matches must NOT keep
  // increasing locally.
  if (STOPPED_STATUSES.has(status)) {
    return {
      minutes: baseMinutes,
      extra: match.elapsed_extra ?? null,
      label:
        status === "halftime" ||
        status === "ht" ||
        status === "break"
          ? "HT"
          : `${baseMinutes}${match.elapsed_extra ? `+${match.elapsed_extra}` : ""}'`,
    };
  }

  // If the backend has not supplied a sync timestamp,
  // safely use the provider's last known value.
  if (!match.last_provider_sync) {
    return {
      minutes: baseMinutes,
      extra: match.elapsed_extra ?? null,
      label: `${baseMinutes}${match.elapsed_extra ? `+${match.elapsed_extra}` : ""}'`,
    };
  }

  // Only advance the clock when the match is actually
  // in a running state.
  if (
    status &&
    !RUNNING_STATUSES.has(status)
  ) {
    return {
      minutes: baseMinutes,
      extra: match.elapsed_extra ?? null,
      label: `${baseMinutes}${match.elapsed_extra ? `+${match.elapsed_extra}` : ""}'`,
    };
  }

  const syncedAt = new Date(
    match.last_provider_sync
  ).getTime();

  if (Number.isNaN(syncedAt)) {
    return {
      minutes: baseMinutes,
      extra: match.elapsed_extra ?? null,
      label: `${baseMinutes}${match.elapsed_extra ? `+${match.elapsed_extra}` : ""}'`,
    };
  }

  const elapsedSeconds = Math.max(
    0,
    Math.floor(
      (now - syncedAt) / 1000
    )
  );

  const additionalMinutes =
    Math.floor(elapsedSeconds / 60);

  const minutes =
    baseMinutes + additionalMinutes;

  return {
    minutes,
    extra: match.elapsed_extra ?? null,
    label: `${minutes}'`,
  };
}