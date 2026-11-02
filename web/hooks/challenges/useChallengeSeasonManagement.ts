"use client";

import { useState } from "react";

import {
  openChallengeSeason,
  lockChallengeSeason,
  startChallengeSeason,
  completeChallengeSeason,
  cancelChallengeSeason,
} from "@/lib/challenges/seasons";

import type {
  HeadToHeadSeason,
} from "@/utils/types/challenges";

type UseChallengeSeasonManagementResult = {
  loading: boolean;
  error: string | null;

  open: () => Promise<HeadToHeadSeason>;
  lock: () => Promise<HeadToHeadSeason>;
  start: () => Promise<HeadToHeadSeason>;
  complete: () => Promise<HeadToHeadSeason>;
  cancel: (reason?: string) => Promise<HeadToHeadSeason>;

  clearError: () => void;
};

export function useChallengeSeasonManagement(
  seasonId: number
): UseChallengeSeasonManagementResult {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (
    action: () => Promise<HeadToHeadSeason>
  ): Promise<HeadToHeadSeason> => {
    try {
      setLoading(true);
      setError(null);

      return await action();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to manage challenge season.";

      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const open = () =>
    run(() => openChallengeSeason(seasonId));

  const lock = () =>
    run(() => lockChallengeSeason(seasonId));

  const start = () =>
    run(() => startChallengeSeason(seasonId));

  const complete = () =>
    run(() => completeChallengeSeason(seasonId));

  const cancel = (reason?: string) =>
    run(() => cancelChallengeSeason(seasonId, reason));

  const clearError = () => {
    setError(null);
  };

  return {
    loading,
    error,
    open,
    lock,
    start,
    complete,
    cancel,
    clearError,
  };
}