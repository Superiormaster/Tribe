"use client";

import { useCallback, useEffect, useState } from "react";

import {
  createHeadToHead,
  getHeadToHeadMatch,
  startHeadToHead,
  submitHeadToHeadAction,
  heartbeatHeadToHead,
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

  create: (challengeId: number) => Promise<HeadToHeadMatch>;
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
    } catch (err) {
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
    challengeId: number
  ): Promise<HeadToHeadMatch> => {
    try {
      setSubmitting(true);
      setError(null);

      const data = await createHeadToHead(challengeId);

      setMatch(data);

      return data;
    } catch (err) {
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
    if (matchId === null) {
      throw new Error("A match ID is required.");
    }

    try {
      setSubmitting(true);
      setError(null);

      const data = await startHeadToHead(matchId);

      setMatch(data);

      return data;
    } catch (err) {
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
    if (matchId === null) {
      throw new Error("A match ID is required.");
    }

    try {
      setSubmitting(true);
      setError(null);

      const data = await submitHeadToHeadAction(
        matchId,
        roundId,
        action,
        value,
        requestId
      );

      await refetch();

      return data;
    } catch (err) {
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

  const heartbeat = async (): Promise<HeadToHeadHeartbeatResponse> => {
    try {
      const data = await heartbeatHeadToHead();
  
      if (data.match) {
        setMatch((previous) => {
          if (!previous || previous.id !== data.match.id) {
            return previous;
          }
  
          return {
            ...previous,
            ...data.match,
            rounds:
              data.match.rounds?.length
                ? data.match.rounds
                : previous.rounds ?? [],
          };
        });
      }
  
      return data;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Match heartbeat failed.";
  
      setError(message);
      throw err;
    }
  };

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