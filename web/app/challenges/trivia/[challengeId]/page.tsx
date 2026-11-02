"use client";

import AppLink from '@/components/AppLink';
import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { useNavigation } from "@/utils/useNavigation";

import { useQuiz } from "@/hooks/challenges/useQuiz";

import QuestionCard from "@/components/challenges/questions/QuestionCard";
import QuestionProgress from "@/components/challenges/questions/QuestionProgress";
import AnswerFeedback from "@/components/challenges/questions/AnswerFeedback";

import {
  getQuizResult,
  type QuizResultResponse,
} from "@/lib/challenges/questions";

import type {
  ChallengeAnswerResult,
} from "@/types/challenges";

export default function TriviaQuizPage() {
  const params = useParams();
  const { push } = useNavigation();

  const challengeId = Number(params.challengeId);
  const [nextQuestionId, setNextQuestionId] =
  useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const timeoutInProgressRef = useRef<number | null>(
    null,
  );

  const {
    challenge,
    entry,
    questions,
    answers,
    loading,
    starting,
    submitting,
    error,
    start,
    submitAnswer,
    timeoutQuestion,
    refetch,
  } = useQuiz({
    challengeId:
      Number.isFinite(challengeId)
        ? challengeId
        : null,
  });

  const [currentIndex, setCurrentIndex] =
    useState(0);

  const [selectedOption, setSelectedOption] =
    useState<number | null>(null);

  const [feedback, setFeedback] =
    useState<ChallengeAnswerResult | null>(null);

  const [showFeedback, setShowFeedback] =
    useState(false);

  const [responseStartedAt, setResponseStartedAt] =
    useState<number | null>(null);

  const [result, setResult] =
    useState<QuizResultResponse | null>(null);

  const [showResult, setShowResult] =
    useState(false);

  const currentQuestion =
    questions[currentIndex] ?? null;

  const answeredQuestionIds = useMemo(
    () =>
      new Set(
        answers.map((answer) => answer.question)
      ),
    [answers]
  );

  useEffect(() => {
    if (
      !loading &&
      challenge &&
      entry &&
      entry.total_answers === 0 &&
      !starting
    ) {
      void start();
    }
  }, [
    loading,
    challenge,
    entry,
    starting,
    start,
  ]);
  
  useEffect(() => {
    if (!currentQuestion) {
      return;
    }
  
    setSelectedOption(null);
    setFeedback(null);
    setShowFeedback(false);
    setTimedOut(false);
  
    setTimeLeft(
      currentQuestion.time_limit_seconds
    );
  
    setResponseStartedAt(Date.now());
  }, [currentQuestion?.id]);
  
  useEffect(() => {
    if (
      !currentQuestion ||
      loading ||
      starting ||
      submitting ||
      showFeedback ||
      timedOut ||
      answeredQuestionIds.has(
        currentQuestion.id
      )
    ) {
      return;
    }
  
    if (timeLeft <= 0) {
      return;
    }
  
    const timer = window.setTimeout(() => {
      setTimeLeft((previous) =>
        Math.max(0, previous - 1)
      );
    }, 1000);
  
    return () => {
      window.clearTimeout(timer);
    };
  }, [
    currentQuestion,
    loading,
    starting,
    submitting,
    showFeedback,
    timedOut,
    answeredQuestionIds,
    timeLeft,
  ]);

  useEffect(() => {
    if (!questions.length || !answers.length) {
      return;
    }

    const firstUnansweredIndex =
      questions.findIndex(
        (question) =>
          !answeredQuestionIds.has(question.id)
      );

    if (firstUnansweredIndex >= 0) {
      setCurrentIndex(firstUnansweredIndex);
    } else {
      setCurrentIndex(
        Math.max(questions.length - 1, 0)
      );
    }
  }, [
    questions,
    answers,
    answeredQuestionIds,
  ]);

  useEffect(() => {
    if (currentQuestion) {
      setSelectedOption(null);
      setFeedback(null);
      setShowFeedback(false);
      setResponseStartedAt(Date.now());
    }
  }, [currentQuestion?.id]);

  const handleSelectOption = useCallback(
    async (optionId: number) => {
      if (
        !currentQuestion ||
        submitting ||
        showFeedback ||
        answeredQuestionIds.has(
          currentQuestion.id
        )
      ) {
        return;
      }
      
      if (
        timeLeft <= 0 ||
        timedOut ||
        !currentQuestion
      ) {
        return;
      }
  
      setSelectedOption(optionId);
  
      const responseTimeMs =
        responseStartedAt !== null
          ? Date.now() - responseStartedAt
          : undefined;
  
      const response = await submitAnswer({
        question_id: currentQuestion.id,
        option_id: optionId,
        response_time_ms: responseTimeMs,
      });
  
      if (!response) {
        return;
      }
  
      setFeedback(response.answer);
  
      setNextQuestionId(
        response.next_question_id ?? null
      );
  
      setShowFeedback(true);
  
      if (response.progress.completed) {
        try {
          const finalResult =
            await getQuizResult(challengeId);
  
          setResult(finalResult);
        } catch {
          // Final result will be requested again
          // when the quiz is completed.
        }
      }
    },
    [
      currentQuestion,
      submitting,
      showFeedback,
      answeredQuestionIds,
      responseStartedAt,
      submitAnswer,
      challengeId,
    ]
  );

  const handleContinue = useCallback(async () => {
    if (!feedback) {
      return;
    }
  
    if (nextQuestionId !== null) {
      const nextIndex = questions.findIndex(
        (question) =>
          question.id === nextQuestionId
      );
  
      if (nextIndex >= 0) {
        setCurrentIndex(nextIndex);
        setSelectedOption(null);
        setFeedback(null);
        setNextQuestionId(null);
        setShowFeedback(false);
        setResponseStartedAt(Date.now());
        return;
      }
    }
  
    let finalResult = result;
  
    if (!finalResult) {
      try {
        finalResult =
          await getQuizResult(challengeId);
  
        setResult(finalResult);
      } catch {
        // Keep the result modal available using
        // the entry data already stored locally.
      }
    }
  
    setShowFeedback(false);
    setShowResult(true);
  }, [
    feedback,
    nextQuestionId,
    questions,
    result,
    challengeId,
  ]);
  
  const handleTimeout = useCallback(async () => {
    if (!currentQuestion || !entry) {
      return;
    }
  
    const questionId = currentQuestion.id;
  
    if (
      timeoutInProgressRef.current === questionId
    ) {
      return;
    }
  
    if (
      answeredQuestionIds.has(questionId)
    ) {
      return;
    }
  
    timeoutInProgressRef.current = questionId;
    setTimedOut(true);
  
    try {
      const response = await timeoutQuestion({
        question_id: questionId,
      });
  
      if (!response) {
        // The request may have failed because of a network
        // problem. Do not silently skip this question.
        setTimedOut(false);
        return;
      }
  
      setNextQuestionId(
        response.next_question_id,
      );
  
      if (response.progress.completed) {
        const finalResult = await getQuizResult(
          challengeId,
        );
  
        setResult(finalResult);
        setShowResult(true);
        return;
      }
  
      if (response.next_question_id !== null) {
        const nextIndex = questions.findIndex(
          (question) =>
            question.id === response.next_question_id,
        );
  
        if (nextIndex !== -1) {
          setCurrentIndex(nextIndex);
        }
      }
    } finally {
      timeoutInProgressRef.current = null;
    }
  }, [
    currentQuestion,
    entry,
    answeredQuestionIds,
    timeoutQuestion,
    challengeId,
    questions,
  ]);
  
  useEffect(() => {
    if (
      timeLeft !== 0 ||
      !currentQuestion ||
      loading ||
      starting ||
      submitting ||
      showFeedback ||
      timedOut ||
      answeredQuestionIds.has(currentQuestion.id)
    ) {
      return;
    }
  
    void handleTimeout();
  }, [
    timeLeft,
    currentQuestion,
    loading,
    starting,
    submitting,
    showFeedback,
    timedOut,
    answeredQuestionIds,
    handleTimeout,
  ]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-900">
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          <div className="h-5 w-32 animate-pulse rounded bg-gray-800" />

          <div className="mt-8 h-4 w-full animate-pulse rounded bg-gray-800" />

          <div className="mt-6 h-72 animate-pulse rounded-2xl bg-gray-800" />
        </div>
      </main>
    );
  }

  if (error || !challenge || !entry || !currentQuestion) {
    return (
      <main className="min-h-screen bg-gray-900">
        <div className="mx-auto flex min-h-screen max-w-lg items-center px-4 py-10">
          <div className="w-full rounded-3xl border border-gray-800 bg-gray-950 p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-2xl">
              ⚠️
            </div>

            <h1 className="mt-5 text-xl font-bold text-white">
              Unable to load quiz
            </h1>

            <p className="mt-2 text-sm leading-6 text-gray-400">
              {error ||
                "This quiz could not be loaded."}
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => void refetch()}
                className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Try Again
              </button>

              <AppLink
                href="/challenges/trivia"
                className="rounded-xl border border-gray-700 px-5 py-3 text-sm font-semibold text-gray-300 hover:bg-gray-800"
              >
                Back to Trivia
              </AppLink>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const answeredCount =
    entry.total_answers;

  return (
    <main className="min-h-screen bg-gray-900">
      <div className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6 sm:py-8">
        {/* Top navigation */}
        <div className="flex items-center justify-between gap-4">
          <AppLink
            href="/challenges/trivia"
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-400 transition hover:text-white"
          >
            <span aria-hidden="true">←</span>
            Exit
          </AppLink>

          <div className="rounded-full border border-gray-800 bg-gray-950 px-3 py-1.5 text-xs font-semibold text-gray-300">
            {challenge.difficulty}
          </div>
        </div>

        {/* Quiz header */}
        <div className="mt-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
                {challenge.challenge_type}
              </p>

              <h1 className="mt-1 truncate text-xl font-bold text-white sm:text-2xl">
                {challenge.title}
              </h1>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-xs text-gray-500">
                Score
              </p>

              <p className="text-lg font-bold text-indigo-400">
                {entry.score}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between rounded-2xl border border-gray-800 bg-gray-950 p-4">
          <div>
            <p className="text-xs text-gray-500">
              Time remaining
            </p>
        
            <p
              className={`mt-1 text-2xl font-bold ${
                timeLeft <= 5
                  ? "text-red-400"
                  : "text-indigo-400"
              }`}
              aria-live="polite"
            >
              {Math.floor(timeLeft / 60)
                .toString()
                .padStart(2, "0")}
              :
              {(timeLeft % 60)
                .toString()
                .padStart(2, "0")}
            </p>
          </div>
        
          <div className="text-right">
            <p className="text-xs text-gray-500">
              Question
            </p>
        
            <p className="mt-1 text-lg font-semibold text-white">
              {currentIndex + 1} / {questions.length}
            </p>
          </div>
        </div>

        {/* Progress */}
        <div className="mt-7 rounded-2xl border border-gray-800 bg-gray-950 p-4">
          <QuestionProgress
            current={currentIndex + 1}
            total={questions.length}
            answered={answeredCount}
          />
        </div>

        {/* Question */}
        <div className="mt-5">
          <QuestionCard
            question={currentQuestion}
            selectedOption={selectedOption}
            disabled={
              submitting ||
              showFeedback ||
              answeredQuestionIds.has(
                currentQuestion.id
              )
            }
            onSelect={(optionId) =>
              void handleSelectOption(optionId)
            }
          />
        </div>

        {/* Submitting indicator */}
        {submitting && (
          <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-400">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-700 border-t-indigo-500" />
            Checking your answer...
          </div>
        )}

        {/* Answer feedback */}
        {showFeedback && feedback && (
          <AnswerFeedback
            result={feedback}
            visible={showFeedback}
            correctOptionText={
              currentQuestion.options.find(
                (option) =>
                  option.id === feedback.correct_option
              )?.text ?? null
            }
            onContinue={handleContinue}
          />
        )}
      </div>

      {/* Final result modal */}
      {showResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl border border-gray-800 bg-gray-900 p-6 shadow-2xl">
            <div className="text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 text-3xl">
                🏆
              </div>

              <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-indigo-400">
                Quiz complete
              </p>

              <h2 className="mt-1 text-2xl font-bold text-white">
                Well played!
              </h2>

              <p className="mt-2 text-sm text-gray-400">
                You have completed this quiz.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-gray-950 p-4 text-center">
                <p className="text-xs text-gray-500">
                  Score
                </p>

                <p className="mt-1 text-2xl font-bold text-white">
                  {entry.score}
                </p>
              </div>

              <div className="rounded-2xl bg-gray-950 p-4 text-center">
                <p className="text-xs text-gray-500">
                  Correct
                </p>

                <p className="mt-1 text-2xl font-bold text-emerald-400">
                  {entry.correct_answers}
                </p>
              </div>
            </div>

            {result && (
              <div className="mt-3 rounded-2xl bg-gray-950 p-4 text-center">
                <p className="text-xs text-gray-500">
                  Accuracy
                </p>

                <p className="mt-1 text-xl font-bold text-indigo-400">
                  {result.statistics.percentage}%
                </p>
              </div>
            )}

            <div className="mt-6 space-y-3">
              <AppLink
                href="/challenges/trivia"
                className="flex w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-indigo-700"
              >
                Play Another Quiz
              </AppLink>

              <button
                type="button"
                onClick={() =>
                  push(
                    "/challenges"
                  )
                }
                className="w-full rounded-xl border border-gray-700 px-4 py-3 text-sm font-semibold text-gray-300 transition hover:bg-gray-800 hover:text-white"
              >
                Back to Challenges
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}