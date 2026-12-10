"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  createPracticeMatch,
  getPracticeMatch,
  submitPracticeAction,
} from "@/lib/challenges/practice";

import type {
  CreatePracticeMatchPayload,
  PracticeMatch,
} from "@/lib/challenges/practice";

interface UsePracticeMatchOptions {
  matchId?: number | null;
  enabled?: boolean;
}

interface SubmitPracticeActionOptions {
  roundId: number;
  action: string;
  value?: Record<string, unknown>;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

function generateRequestId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `practice-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 12)}`;
}

export function usePracticeMatch({
  matchId: initialMatchId = null,
  enabled = true,
}: UsePracticeMatchOptions = {}) {
  const [match, setMatch] = useState<PracticeMatch | null>(null);

  const [loading, setLoading] = useState(
    Boolean(initialMatchId && enabled)
  );
  
  const submissionInProgress = useRef(false);

  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [currentMatchId, setCurrentMatchId] = useState<number | null>(
    initialMatchId
  );

  const requestInProgress = useRef(false);

  /**
   * Fetch the latest Practice match.
   */
  const refetch = useCallback(async () => {
    if (!currentMatchId || !enabled) {
      return null;
    }

    try {
      const updatedMatch = await getPracticeMatch(currentMatchId);

      setMatch(updatedMatch);
      setError(null);

      return updatedMatch;
    } catch (err) {
      setError(getErrorMessage(err));
      return null;
    }
  }, [currentMatchId, enabled]);

  /**
   * Create a new Practice match against the Tribe bot.
   */
  const create = useCallback(
    async (payload: CreatePracticeMatchPayload) => {
      setLoading(true);
      setError(null);

      try {
        const createdMatch = await createPracticeMatch(payload);

        setMatch(createdMatch);
        setCurrentMatchId(createdMatch.id);

        return createdMatch;
      } catch (err) {
        setError(getErrorMessage(err));
        return null;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const submitAction = useCallback(
    async ({
      roundId,
      action,
      value = {},
    }: SubmitPracticeActionOptions) => {
      if (!currentMatchId) {
        setError("No active practice match.");
        return null;
      }

      if (submissionInProgress.current) {
        return null;
      }

      submissionInProgress.current = true;
      setSubmitting(true);
      setError(null);

      try {
        const response = await submitPracticeAction(
          currentMatchId,
          roundId,
          action,
          value,
          generateRequestId()
        );

        setMatch(response.match);

        return response;
      } catch (err) {
        setError(getErrorMessage(err));
        return null;
      } finally {
        submissionInProgress.current = false;
        setSubmitting(false);
      }
    },
    [currentMatchId, submitting]
  );

  /**
   * Load an existing Practice match when the screen opens.
   */
  useEffect(() => {
    if (!enabled || !initialMatchId) {
      return;
    }

    let cancelled = false;

    const loadMatch = async () => {
      setLoading(true);
      setError(null);

      try {
        const loadedMatch = await getPracticeMatch(initialMatchId);

        if (!cancelled) {
          setMatch(loadedMatch);
          setCurrentMatchId(loadedMatch.id);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadMatch();

    return () => {
      cancelled = true;
    };
  }, [initialMatchId, enabled]);

  /**
   * Automatically refresh active Practice matches.
   *
   * This allows the frontend to receive the bot's actions
   * and updated game state without using public heartbeat.
   */
  useEffect(() => {
    if (
      !enabled ||
      !currentMatchId ||
      !match ||
      match.status !== "live"
    ) {
      return;
    }

    const interval = setInterval(async () => {
      if (requestInProgress.current) {
        return;
      }

      requestInProgress.current = true;

      try {
        const updatedMatch = await getPracticeMatch(currentMatchId);

        setMatch(updatedMatch);
      } catch {
        // Keep the current match visible.
        // A later polling attempt can recover.
      } finally {
        requestInProgress.current = false;
      }
    }, 2000);

    return () => {
      clearInterval(interval);
    };
  }, [currentMatchId, enabled, match?.status]);

  return {
    match,
    loading,
    submitting,
    error,

    create,
    submitAction,
    refetch,
  };
}