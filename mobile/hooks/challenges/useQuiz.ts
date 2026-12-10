import { useCallback, useEffect, useState } from "react";

import {
  timeoutQuizQuestion,
} from "@/lib/challenges/questions";

import type {
  QuizChallenge,
  QuizEntry,
  SubmitQuizAnswerRequest,
  SubmitQuizAnswerResponse,
  QuizTimeoutResponse,
  StartQuizResponse,
} from "@/lib/challenges/questions";

import {
  getQuiz,
  startQuiz,
  submitQuizAnswer,
} from "@/lib/challenges/questions";

import type {
  ChallengeAnswer,
  ChallengeQuestion,
} from "@/utils/types/challenges";

type UseQuizOptions = {
  challengeId?: number | null;
  enabled?: boolean;
};

type UseQuizResult = {
  challenge: QuizChallenge | null;
  entry: QuizEntry | null;
  questions: ChallengeQuestion[];
  answers: ChallengeAnswer[];

  loading: boolean;
  starting: boolean;
  submitting: boolean;

  error: string | null;

  start: () => Promise<StartQuizResponse | null>;

  submitAnswer: (
    data: Omit<
      SubmitQuizAnswerRequest,
      "entry_id"
    >
  ) => Promise<SubmitQuizAnswerResponse | null>;

  timeoutQuestion: (
    data: {
      question_id: number;
    }
  ) => Promise<QuizTimeoutResponse | null>;

  refetch: () => Promise<void>;
};

function mapQuizAnswer(
  answer: {
    id: number;
    question: number;
    selected_option: number | null;
    answer_text: string | null;
    is_correct: boolean;
    points_awarded: number | string;
    response_time_ms: number | null;
    answered_at: string;
  },
  entryId: number
): ChallengeAnswer {
  return {
    id: answer.id,
    entry: entryId,
    question: answer.question,
    selected_option: answer.selected_option,
    answer_text: answer.answer_text,
    is_correct: answer.is_correct,
    points_awarded: Number(answer.points_awarded),
    response_time_ms: answer.response_time_ms,
    answered_at: answer.answered_at,
  };
}

export function useQuiz(
  options: UseQuizOptions = {}
): UseQuizResult {
  const {
    challengeId = null,
    enabled = true,
  } = options;

  const [challenge, setChallenge] =
    useState<QuizChallenge | null>(null);

  const [entry, setEntry] =
    useState<QuizEntry | null>(null);

  const [questions, setQuestions] =
    useState<ChallengeQuestion[]>([]);

  const [answers, setAnswers] =
    useState<ChallengeAnswer[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [starting, setStarting] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const fetchQuiz = useCallback(async () => {
    if (
      !enabled ||
      challengeId === null
    ) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await getQuiz(
        challengeId
      );

      setChallenge(data.challenge);
      setEntry(data.entry);
      setQuestions(data.questions);
      setAnswers(data.answers ?? []);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load quiz.";

      setError(message);

      setChallenge(null);
      setEntry(null);
      setQuestions([]);
      setAnswers([]);
    } finally {
      setLoading(false);
    }
  }, [
    challengeId,
    enabled,
  ]);

  const handleTimeoutQuestion = useCallback(
    async ({
      question_id,
    }: {
      question_id: number;
    }): Promise<QuizTimeoutResponse | null> => {
      if (!entry) {
        setError("Your quiz entry could not be found.");
        return null;
      }

      try {
        setError(null);

        const response = await timeoutQuizQuestion({
          entry_id: entry.id,
          question_id,
        });

        setEntry(response.entry);

        setAnswers((previous) => {
          const alreadyExists = previous.some(
            (answer) =>
              answer.question === question_id
          );

          if (alreadyExists) {
            return previous;
          }

          return [
            ...previous,
            mapQuizAnswer(
              response.answer,
              response.entry.id
            ),
          ];
        });

        return response;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to submit the timeout.";

        setError(message);

        return null;
      }
    },
    [entry]
  );

  const handleStart = useCallback(
    async (): Promise<StartQuizResponse | null> => {
      if (
        challengeId === null ||
        starting
      ) {
        return null;
      }

      try {
        setStarting(true);
        setError(null);

        const data = await startQuiz(
          challengeId
        );

        setEntry(data.entry);

        return data;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to start quiz.";

        setError(message);

        return null;
      } finally {
        setStarting(false);
      }
    },
    [
      challengeId,
      starting,
    ]
  );

  const handleSubmitAnswer = useCallback(
    async (
      data: Omit<
        SubmitQuizAnswerRequest,
        "entry_id"
      >
    ): Promise<SubmitQuizAnswerResponse | null> => {
      if (
        entry === null ||
        submitting
      ) {
        return null;
      }

      try {
        setSubmitting(true);
        setError(null);

        const result =
          await submitQuizAnswer({
            ...data,
            entry_id: entry.id,
          });

        setEntry((current) => {
          if (!current) {
            return current;
          }

          return {
            ...current,
            score: result.entry.score,
            total_answers:
              result.entry.total_answers,
            correct_answers:
              result.entry.correct_answers,
          };
        });

        const mappedAnswer = mapQuizAnswer(
          result.answer,
          result.entry.id
        );

        setAnswers((current) => {
          const exists = current.some(
            (answer) =>
              answer.id === mappedAnswer.id
          );

          if (exists) {
            return current.map((answer) =>
              answer.id === mappedAnswer.id
                ? mappedAnswer
                : answer
            );
          }

          return [...current, mappedAnswer];
        });

        return result;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to submit answer.";

        setError(message);

        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [
      entry,
      submitting,
    ]
  );

  useEffect(() => {
    if (
      challengeId !== null &&
      enabled
    ) {
      void fetchQuiz();
    }
  }, [
    challengeId,
    enabled,
    fetchQuiz,
  ]);

  return {
    challenge,
    entry,
    questions,
    answers,

    loading,
    starting,
    submitting,

    error,

    start: handleStart,
    timeoutQuestion: handleTimeoutQuestion,
    submitAnswer: handleSubmitAnswer,
    refetch: fetchQuiz,
  };
}

export default useQuiz;