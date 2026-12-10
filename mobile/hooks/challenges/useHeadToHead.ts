import { useCallback, useEffect, useState } from "react";

import {
  createHeadToHead,
  getHeadToHeadMatch,
  startHeadToHead,
  submitHeadToHeadAction,
  heartbeatHeadToHead,
} from "@/lib/challenges/headToHead";

import type {
  CreateHeadToHeadPayload,
} from "@/lib/challenges/headToHead";

import type {
  HeadToHeadActionResult,
  HeadToHeadHeartbeatResponse,
  HeadToHeadMatch,
} from "@/utils/types/challenges";

type UseHeadToHeadOptions = {
  matchId?: number | null;
  enabled?: boolean;
};

type UseHeadToHeadResult = {
  match: HeadToHeadMatch | null;
  loading: boolean;
  submitting: boolean;
  error: string | null;

  create: (
    payload: CreateHeadToHeadPayload
  ) => Promise<HeadToHeadMatch>;

  start: () => Promise<HeadToHeadMatch>;

  submitAction: (
    roundId: number,
    action: string,
    value?: unknown,
    requestId?: string
  ) => Promise<HeadToHeadActionResult>;

  heartbeat: () => Promise<HeadToHeadHeartbeatResponse>;

  refetch: () => Promise<void>;
};

export function useHeadToHead(
  options: UseHeadToHeadOptions = {}
): UseHeadToHeadResult {
  const {
    matchId = null,
    enabled = true,
  } = options;

  const [match, setMatch] =
    useState<HeadToHeadMatch | null>(null);

  const [loading, setLoading] =
    useState(enabled && matchId !== null);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const refetch = useCallback(async () => {
    if (!enabled || matchId === null) {
      setMatch(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await getHeadToHeadMatch(matchId);

      setMatch(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load head-to-head match.";

      setError(message);
      setMatch(null);
    } finally {
      setLoading(false);
    }
  }, [enabled, matchId]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const create = async (
    payload: CreateHeadToHeadPayload
  ): Promise<HeadToHeadMatch> => {
    try {
      setSubmitting(true);
      setError(null);

      const data = await createHeadToHead(payload);

      setMatch(data);

      return data;
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to create head-to-head match.";

      setError(message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const start = async (): Promise<HeadToHeadMatch> => {
    const activeMatchId = match?.id ?? matchId;

    if (activeMatchId === null) {
      throw new Error("A match ID is required.");
    }

    try {
      setSubmitting(true);
      setError(null);

      const data = await startHeadToHead(activeMatchId);

      setMatch(data);

      return data;
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to start head-to-head match.";

      setError(message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const submitAction = async (
    roundId: number,
    action: string,
    value?: unknown,
    requestId?: string
  ): Promise<HeadToHeadActionResult> => {
    const activeMatchId = match?.id ?? matchId;

    if (activeMatchId === null) {
      throw new Error("A match ID is required.");
    }

    try {
      setSubmitting(true);
      setError(null);

      const data = await submitHeadToHeadAction(
        activeMatchId,
        roundId,
        action,
        value,
        requestId
      );

      await refetch();

      return data;
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to submit head-to-head action.";

      setError(message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const heartbeat = useCallback(
    async (): Promise<HeadToHeadHeartbeatResponse> => {
      try {
        const data = await heartbeatHeadToHead();

        const heartbeatMatch = data.match;
        const heartbeatRound = data.match?.round ?? null;

        if (heartbeatMatch) {
          setMatch((previous) => {
            if (
              !previous ||
              previous.id !== heartbeatMatch.id
            ) {
              return previous;
            }

            let updatedRounds = [
              ...(previous.rounds ?? []),
            ];

            if (heartbeatRound) {
              const roundIndex = updatedRounds.findIndex(
                (round) => round.id === heartbeatRound.id
              );

              if (roundIndex >= 0) {
                updatedRounds[roundIndex] = {
                  ...updatedRounds[roundIndex],
                  ...heartbeatRound,
                };
              } else {
                updatedRounds = updatedRounds.map((round) => {
                  if (
                    round.status === "active" &&
                    round.round_number <
                      heartbeatRound.round_number
                  ) {
                    return {
                      ...round,
                      status: "completed" as const,
                    };
                  }

                  return round;
                });

                updatedRounds.push(heartbeatRound);
              }
            }

            return {
              ...previous,
              current_round: heartbeatMatch.current_round,
              rounds: updatedRounds,
            };
          });
        }

        return data;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Match heartbeat failed.";

        setError(message);
        throw err;
      }
    },
    []
  );

  return {
    match,
    loading,
    submitting,
    error,
    create,
    start,
    submitAction,
    heartbeat,
    refetch,
  };
}