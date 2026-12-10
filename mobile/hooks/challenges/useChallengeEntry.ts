import { useCallback, useEffect, useState } from "react";

import {
  enterChallenge,
  withdrawFromChallenge,
  getMyChallengeEntries,
  getMyChallengeEntry,
} from "@/lib/challenges/entries";

import type { ChallengeEntry } from "@/utils/types/challenges";

type UseChallengeEntryOptions = {
  entryId?: number | null;
  enabled?: boolean;
};

type UseChallengeEntryResult = {
  entry: ChallengeEntry | null;
  entries: ChallengeEntry[];

  loading: boolean;
  entering: boolean;
  withdrawing: boolean;

  error: string | null;

  enter: (
    challengeId: number
  ) => Promise<ChallengeEntry | null>;

  withdraw: (
    challengeId: number
  ) => Promise<ChallengeEntry | null>;

  refetch: () => Promise<void>;
  refetchEntries: () => Promise<void>;
};

export function useChallengeEntry(
  options: UseChallengeEntryOptions = {}
): UseChallengeEntryResult {
  const {
    entryId = null,
    enabled = true,
  } = options;

  const [entry, setEntry] =
    useState<ChallengeEntry | null>(null);

  const [entries, setEntries] =
    useState<ChallengeEntry[]>([]);

  const [loading, setLoading] =
    useState<boolean>(false);

  const [entering, setEntering] =
    useState<boolean>(false);

  const [withdrawing, setWithdrawing] =
    useState<boolean>(false);

  const [error, setError] =
    useState<string | null>(null);

  const fetchEntry = useCallback(async () => {
    if (!enabled || entryId === null) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await getMyChallengeEntry(entryId);

      setEntry(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load challenge entry.";

      setError(message);
      setEntry(null);
    } finally {
      setLoading(false);
    }
  }, [entryId, enabled]);

  const fetchEntries = useCallback(async () => {
    if (!enabled) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await getMyChallengeEntries();

      setEntries(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load challenge entries.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  const handleEnter = useCallback(
    async (
      challengeId: number
    ): Promise<ChallengeEntry | null> => {
      if (entering) {
        return null;
      }

      try {
        setEntering(true);
        setError(null);

        const data = await enterChallenge(challengeId);

        setEntry(data);

        setEntries((current) => {
          const exists = current.some(
            (item) => item.id === data.id
          );

          if (exists) {
            return current.map((item) =>
              item.id === data.id ? data : item
            );
          }

          return [data, ...current];
        });

        return data;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to enter challenge.";

        setError(message);

        return null;
      } finally {
        setEntering(false);
      }
    },
    [entering]
  );

  const handleWithdraw = useCallback(
    async (
      challengeId: number
    ): Promise<ChallengeEntry | null> => {
      if (withdrawing) {
        return null;
      }

      try {
        setWithdrawing(true);
        setError(null);

        const data =
          await withdrawFromChallenge(challengeId);

        setEntry(data);

        setEntries((current) =>
          current.map((item) =>
            item.id === data.id ? data : item
          )
        );

        return data;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to withdraw from challenge.";

        setError(message);

        return null;
      } finally {
        setWithdrawing(false);
      }
    },
    [withdrawing]
  );

  useEffect(() => {
    if (entryId !== null) {
      void fetchEntry();
    }
  }, [entryId, fetchEntry]);

  return {
    entry,
    entries,

    loading,
    entering,
    withdrawing,

    error,

    enter: handleEnter,
    withdraw: handleWithdraw,

    refetch: fetchEntry,
    refetchEntries: fetchEntries,
  };
}