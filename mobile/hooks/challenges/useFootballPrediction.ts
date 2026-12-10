import { useCallback, useEffect, useState } from "react";

import {
  getFootballPredictions,
  submitFootballPrediction,
  getMyFootballBetPredictions,
} from "@/lib/challenges/football";

import type {
  FootballBetPredictionDetail,
} from "@/lib/challenges/football";

import type {
  FootballPrediction,
  FootballPredictionAnswer,
  SubmitFootballPredictionRequest,
} from "@/utils/types/challenges";

type FootballPredictionRecord =
  | FootballPredictionAnswer
  | FootballBetPredictionDetail;

type UseFootballPredictionOptions = {
  challengeId?: number | null;
  entryId?: number | null;
  enabled?: boolean;
};

type UseFootballPredictionResult = {
  predictions: FootballPrediction[];
  answers: FootballPredictionRecord[];
  loading: boolean;
  submitting: boolean;
  error: string | null;

  submitPrediction: (
    data: SubmitFootballPredictionRequest
  ) => Promise<FootballPredictionAnswer | null>;

  refetchPredictions: () => Promise<void>;
  refetchAnswers: () => Promise<void>;
};

export function useFootballPrediction(
  options: UseFootballPredictionOptions = {}
): UseFootballPredictionResult {
  const {
    challengeId = null,
    entryId = null,
    enabled = true,
  } = options;

  const [predictions, setPredictions] = useState<FootballPrediction[]>([]);
  const [answers, setAnswers] = useState<FootballPredictionRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPredictions = useCallback(async () => {
    if (!enabled || challengeId === null) return;

    try {
      setLoading(true);
      setError(null);

      const data = await getFootballPredictions(challengeId);
      setPredictions(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load football predictions.";

      setError(message);
      setPredictions([]);
    } finally {
      setLoading(false);
    }
  }, [challengeId, enabled]);

  const fetchAnswers = useCallback(async () => {
    if (!enabled || entryId === null) return;

    try {
      setLoading(true);
      setError(null);

      const data = await getMyFootballBetPredictions(entryId);
      setAnswers(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load your football predictions.";

      setError(message);
      setAnswers([]);
    } finally {
      setLoading(false);
    }
  }, [entryId, enabled]);

  const handleSubmitPrediction = useCallback(
    async (
      data: SubmitFootballPredictionRequest
    ): Promise<FootballPredictionAnswer | null> => {
      if (!enabled || entryId === null || submitting) return null;

      try {
        setSubmitting(true);
        setError(null);

        const result = await submitFootballPrediction(entryId, data);

        setAnswers((current) => {
          const exists = current.some((item) => item.id === result.id);

          if (exists) {
            return current.map((item) =>
              item.id === result.id ? result : item
            );
          }

          return [...current, result];
        });

        return result;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to submit football prediction.";

        setError(message);
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [enabled, entryId, submitting]
  );

  useEffect(() => {
    if (enabled && challengeId !== null) {
      void fetchPredictions();
    }
  }, [enabled, challengeId, fetchPredictions]);

  useEffect(() => {
    if (enabled && entryId !== null) {
      void fetchAnswers();
    }
  }, [enabled, entryId, fetchAnswers]);

  return {
    predictions,
    answers,
    loading,
    submitting,
    error,
    submitPrediction: handleSubmitPrediction,
    refetchPredictions: fetchPredictions,
    refetchAnswers: fetchAnswers,
  };
}