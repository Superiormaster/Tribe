import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";

import AppLink from "@/components/AppLink";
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
} from "@/utils/types/challenges";


export default function TriviaQuizPage() {
  const { push } = useNavigation();

  const { challengeId: routeChallengeId } =
    useLocalSearchParams<{
      challengeId?: string | string[];
    }>();
  
  const routeId = Array.isArray(routeChallengeId)
    ? routeChallengeId[0]
    : routeChallengeId;
  
  const parsedChallengeId = Number(routeId);
  
  const validChallengeId =
    Number.isSafeInteger(parsedChallengeId) &&
    parsedChallengeId > 0
      ? parsedChallengeId
      : null;
  
  const challengeId = validChallengeId;

  const [nextQuestionId, setNextQuestionId] =
    useState<number | null>(null);

  const [timeLeft, setTimeLeft] = useState(0);
  const [timedOut, setTimedOut] = useState(false);

  const timeoutInProgressRef = useRef<number | null>(
    null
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
    challengeId: validChallengeId,
  });

  const [currentIndex, setCurrentIndex] = useState(0);

  const [selectedOption, setSelectedOption] =
    useState<number | null>(null);

  const [feedback, setFeedback] =
    useState<ChallengeAnswerResult | null>(null);

  const [showFeedback, setShowFeedback] = useState(false);

  const [result, setResult] =
    useState<QuizResultResponse | null>(null);

  const [showResult, setShowResult] = useState(false);

  const [deadlineAt, setDeadlineAt] =
    useState<string | null>(null);

  const startRequestedRef = useRef(false);

  const [responseStartedAt, setResponseStartedAt] =
    useState<number | null>(null);

  const [quizEnded, setQuizEnded] = useState(false);

  const timeoutRetryRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentQuestion = questions[currentIndex] ?? null;

  const answeredQuestionIds = useMemo(
    () =>
      new Set(
        answers.map((answer) => answer.question)
      ),
    [answers]
  );

  // Initialize the quiz.
  useEffect(() => {
    if (
      loading ||
      !challenge ||
      !entry ||
      starting ||
      startRequestedRef.current
    ) {
      return;
    }

    startRequestedRef.current = true;

    const initializeQuiz = async () => {
      const response = await start();

      if (!response) {
        return;
      }

      if (response.quiz_ended) {
        setQuizEnded(true);
        setDeadlineAt(null);
        return;
      }

      const attempt = response.question_attempt;

      if (!attempt) {
        setQuizEnded(true);
        return;
      }

      setDeadlineAt(attempt.deadline_at);

      const index = questions.findIndex(
        (question) => question.id === attempt.question_id
      );

      if (index >= 0) {
        setCurrentIndex(index);
      }
    };

    void initializeQuiz();
  }, [
    loading,
    challenge,
    entry,
    starting,
    start,
    questions,
  ]);

  // Reset question-specific state when the question changes.
  useEffect(() => {
    if (!currentQuestion) {
      return;
    }

    setSelectedOption(null);
    setFeedback(null);
    setShowFeedback(false);
    setTimedOut(false);
    setTimeLeft(0);
    setResponseStartedAt(Date.now());
  }, [currentQuestion?.id]);

  // Update the countdown using the server-issued deadline.
  useEffect(() => {
    if (
      !deadlineAt ||
      !currentQuestion ||
      loading ||
      starting ||
      submitting ||
      showFeedback ||
      timedOut ||
      quizEnded ||
      answeredQuestionIds.has(currentQuestion.id)
    ) {
      return;
    }

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.ceil(
          (
            new Date(deadlineAt).getTime() -
            Date.now()
          ) / 1000
        )
      );

      setTimeLeft(remaining);
    };

    updateTimer();

    const timer = setInterval(updateTimer, 250);

    return () => {
      clearInterval(timer);
    };
  }, [
    deadlineAt,
    currentQuestion,
    loading,
    starting,
    submitting,
    showFeedback,
    timedOut,
    quizEnded,
    answeredQuestionIds,
  ]);

  // Submit an answer.
  const handleSelectOption = useCallback(
    async (optionId: number) => {
      if (
        !currentQuestion ||
        submitting ||
        showFeedback ||
        answeredQuestionIds.has(currentQuestion.id)
      ) {
        return;
      }

      if (timeLeft <= 0 || timedOut) {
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

      if (response.question_attempt) {
        setDeadlineAt(
          response.question_attempt.deadline_at
        );
      }

      setFeedback(response.answer);

      setNextQuestionId(
        response.next_question_id ?? null
      );

      setShowFeedback(true);

      if (
        response.progress.completed &&
        challengeId !== null
      ) {
        try {
          const finalResult = await getQuizResult(
            challengeId
          );
      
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
      timeLeft,
      timedOut,
    ]
  );

  // Continue to the next question or show the final result.
  const handleContinue = useCallback(async () => {
    if (!feedback) {
      return;
    }

    if (nextQuestionId !== null) {
      const nextIndex = questions.findIndex(
        (question) => question.id === nextQuestionId
      );

      if (nextIndex >= 0) {
        setCurrentIndex(nextIndex);
        setSelectedOption(null);
        setFeedback(null);
        setNextQuestionId(null);
        setShowFeedback(false);
        setTimedOut(false);

        return;
      }
    }

    let finalResult = result;

    if (!finalResult && challengeId !== null) {
      try {
        finalResult = await getQuizResult(challengeId);
        setResult(finalResult);
      } catch {
        // Keep the result modal available.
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

  // Handle an expired question.
  const handleTimeout = useCallback(async () => {
    if (!currentQuestion || !entry) {
      return;
    }

    const questionId = currentQuestion.id;

    if (
      timeoutInProgressRef.current === questionId ||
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
        timeoutRetryRef.current = setTimeout(() => {
          timeoutRetryRef.current = null;
          setTimedOut(false);
        }, 1500);

        return;
      }

      setFeedback(response.answer);

      setNextQuestionId(
        response.next_question_id ?? null
      );

      setDeadlineAt(
        response.question_attempt?.deadline_at ?? null
      );

      setShowFeedback(true);

      if (
        response.progress.completed &&
        challengeId !== null
      ) {
        try {
          const finalResult = await getQuizResult(
            challengeId
          );
      
          setResult(finalResult);
        } catch {
          // Retry when Continue is clicked.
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
  ]);

  // Clear pending timeout retry.
  useEffect(() => {
    return () => {
      if (timeoutRetryRef.current) {
        clearTimeout(timeoutRetryRef.current);
      }
    };
  }, []);

  // Trigger timeout only after the actual server deadline.
  useEffect(() => {
    if (
      timeLeft !== 0 ||
      !deadlineAt ||
      !currentQuestion ||
      loading ||
      starting ||
      submitting ||
      showFeedback ||
      timedOut ||
      quizEnded ||
      answeredQuestionIds.has(currentQuestion.id)
    ) {
      return;
    }

    const deadline = new Date(deadlineAt).getTime();

    if (Date.now() < deadline) {
      return;
    }

    void handleTimeout();
  }, [
    timeLeft,
    deadlineAt,
    currentQuestion,
    loading,
    starting,
    submitting,
    showFeedback,
    timedOut,
    quizEnded,
    answeredQuestionIds,
    handleTimeout,
  ]);

  // Loading state.
  if (loading) {
    return (
      <View className="flex-1 bg-gray-900 px-4 py-8">
        <View className="mx-auto w-full max-w-3xl">
          <View className="h-5 w-32 rounded bg-gray-800" />

          <View className="mt-8 h-4 w-full rounded bg-gray-800" />

          <View className="mt-6 h-72 rounded-2xl bg-gray-800" />
        </View>
      </View>
    );
  }
  
  if (validChallengeId === null) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-900 px-4">
        <Text className="text-xl font-bold text-white">
          Invalid quiz
        </Text>
  
        <Text className="mt-2 text-center text-sm text-gray-400">
          The quiz ID is missing or invalid.
        </Text>
  
        <AppLink
          href="/challenges/trivia"
          className="mt-5 rounded-xl bg-indigo-600 px-5 py-3"
        >
          <Text className="font-semibold text-white">
            Back to Trivia
          </Text>
        </AppLink>
      </View>
    );
  }

  // Error state.
  if (error || !challenge || !entry) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-900 px-4 py-10">
        <View className="w-full max-w-lg rounded-3xl border border-gray-800 bg-gray-950 p-6">
          <View className="mx-auto h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10">
            <Text className="text-2xl">⚠️</Text>
          </View>

          <Text className="mt-5 text-center text-xl font-bold text-white">
            Unable to load quiz
          </Text>

          <Text className="mt-2 text-center text-sm leading-6 text-gray-400">
            {error || "This quiz could not be loaded."}
          </Text>

          <View className="mt-6 gap-3">
            <Pressable
              onPress={() => void refetch()}
              className="items-center rounded-xl bg-indigo-600 px-5 py-3"
            >
              <Text className="text-sm font-semibold text-white">
                Try Again
              </Text>
            </Pressable>

            <AppLink
              href="/challenges/trivia"
              className="items-center rounded-xl border border-gray-700 px-5 py-3"
            >
              <Text className="text-sm font-semibold text-gray-300">
                Back to Trivia
              </Text>
            </AppLink>
          </View>
        </View>
      </View>
    );
  }

  // Preparing the next question.
  if (!currentQuestion) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-900 px-4">
        <ActivityIndicator
          size="large"
          color="#6366f1"
        />

        <Text className="mt-4 text-sm text-gray-400">
          Preparing your next question...
        </Text>
      </View>
    );
  }

  const answeredCount = entry.total_answers;

  return (
    <View className="flex-1 bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 20,
          paddingBottom: 40,
          alignItems: "center",
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-3xl">
          {/* Top navigation */}
          <View className="flex-row items-center justify-between gap-4">
            <AppLink
              href="/challenges/trivia"
              className="flex-row items-center gap-2"
            >
              <Text className="text-base text-gray-400">
                ←
              </Text>

              <Text className="text-sm font-medium text-gray-400">
                Exit
              </Text>
            </AppLink>

            <View className="rounded-full border border-gray-800 bg-gray-950 px-3 py-1.5">
              <Text className="text-xs font-semibold text-gray-300">
                {challenge.difficulty}
              </Text>
            </View>
          </View>

          {/* Quiz header */}
          <View className="mt-7 flex-row items-start justify-between gap-4">
            <View className="min-w-0 flex-1">
              <Text className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
                {challenge.challenge_type}
              </Text>

              <Text
                className="mt-1 text-xl font-bold text-white"
                numberOfLines={2}
              >
                {challenge.title}
              </Text>
            </View>

            <View className="shrink-0 items-end">
              <Text className="text-xs text-gray-500">
                Score
              </Text>

              <Text className="mt-1 text-lg font-bold text-indigo-400">
                {entry.score}
              </Text>
            </View>
          </View>

          {/* Timer and question number */}
          <View className="mt-5 flex-row items-center justify-between rounded-2xl border border-gray-800 bg-gray-950 p-4">
            <View>
              <Text className="text-xs text-gray-500">
                Time remaining
              </Text>

              <Text
                className={`mt-1 text-2xl font-bold ${
                  timeLeft <= 5
                    ? "text-red-400"
                    : "text-indigo-400"
                }`}
              >
                {Math.floor(timeLeft / 60)
                  .toString()
                  .padStart(2, "0")}
                :
                {(timeLeft % 60)
                  .toString()
                  .padStart(2, "0")}
              </Text>
            </View>

            <View className="items-end">
              <Text className="text-xs text-gray-500">
                Question
              </Text>

              <Text className="mt-1 text-lg font-semibold text-white">
                {currentIndex + 1} / {questions.length}
              </Text>
            </View>
          </View>

          {/* Progress */}
          <View className="mt-7 rounded-2xl border border-gray-800 bg-gray-950 p-4">
            <QuestionProgress
              current={currentIndex + 1}
              total={questions.length}
              answered={answeredCount}
            />
          </View>

          {/* Question */}
          <View className="mt-5">
            <QuestionCard
              question={currentQuestion}
              selectedOption={selectedOption}
              disabled={
                submitting ||
                showFeedback ||
                answeredQuestionIds.has(currentQuestion.id)
              }
              onSelect={(optionId) =>
                void handleSelectOption(optionId)
              }
            />
          </View>

          {/* Submitting indicator */}
          {submitting && (
            <View className="mt-4 flex-row items-center justify-center gap-2">
              <ActivityIndicator
                size="small"
                color="#6366f1"
              />

              <Text className="text-sm text-gray-400">
                Checking your answer...
              </Text>
            </View>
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
        </View>
      </ScrollView>

      {/* Final result modal */}
      <Modal
        visible={showResult}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowResult(false)}
      >
        <View className="flex-1 items-center justify-center bg-gray-950/90 px-4 py-6">
          <View className="w-full max-w-md rounded-3xl border border-gray-800 bg-gray-900 p-6">
            <View className="items-center">
              <View className="h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10">
                <Text className="text-3xl">🏆</Text>
              </View>

              <Text className="mt-5 text-xs font-semibold uppercase tracking-widest text-indigo-400">
                Quiz complete
              </Text>

              <Text className="mt-1 text-2xl font-bold text-white">
                Well played!
              </Text>

              <Text className="mt-2 text-center text-sm text-gray-400">
                You have completed this quiz.
              </Text>
            </View>

            <View className="mt-6 flex-row gap-3">
              <View className="flex-1 rounded-2xl bg-gray-950 p-4">
                <Text className="text-center text-xs text-gray-500">
                  Score
                </Text>

                <Text className="mt-1 text-center text-2xl font-bold text-white">
                  {entry.score}
                </Text>
              </View>

              <View className="flex-1 rounded-2xl bg-gray-950 p-4">
                <Text className="text-center text-xs text-gray-500">
                  Correct
                </Text>

                <Text className="mt-1 text-center text-2xl font-bold text-emerald-400">
                  {entry.correct_answers}
                </Text>
              </View>
            </View>

            {result && (
              <View className="mt-3 rounded-2xl bg-gray-950 p-4">
                <Text className="text-center text-xs text-gray-500">
                  Accuracy
                </Text>

                <Text className="mt-1 text-center text-xl font-bold text-indigo-400">
                  {result.statistics.percentage}%
                </Text>
              </View>
            )}

            <View className="mt-6 gap-3">
              <AppLink
                href="/challenges/trivia"
                className="w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-3.5"
              >
                <Text className="text-sm font-bold text-white">
                  Play Another Quiz
                </Text>
              </AppLink>

              <Pressable
                onPress={() => push("/challenges")}
                className="w-full items-center justify-center rounded-xl border border-gray-700 px-4 py-3"
              >
                <Text className="text-sm font-semibold text-gray-300">
                  Back to Challenges
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Quiz ended modal */}
      <Modal
        visible={quizEnded}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {}}
      >
        <View className="flex-1 items-center justify-center bg-gray-950/90 px-4 py-6">
          <View className="w-full max-w-md rounded-3xl border border-gray-800 bg-gray-900 p-6">
            <View className="h-16 w-16 items-center justify-center self-center rounded-2xl bg-red-500/10">
              <Text className="text-3xl">⏰</Text>
            </View>

            <Text className="mt-5 text-center text-2xl font-bold text-white">
              Quiz has ended
            </Text>

            <Text className="mt-3 text-center text-sm leading-6 text-gray-400">
              The quiz deadline has passed. Any unanswered
              questions have been recorded as timed out,
              and your quiz result has been finalized.
            </Text>

            <View className="mt-6 rounded-2xl bg-gray-950 p-4">
              <Text className="text-center text-xs text-gray-500">
                Your final score
              </Text>

              <Text className="mt-1 text-center text-2xl font-bold text-white">
                {entry.score}
              </Text>

              <Text className="mt-2 text-center text-sm text-red-400">
                Quiz completed
              </Text>
            </View>

            <AppLink
              href="/challenges/trivia"
              className="mt-6 w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-3.5"
            >
              <Text className="text-sm font-bold text-white">
                Back to Trivia
              </Text>
            </AppLink>
          </View>
        </View>
      </Modal>
    </View>
  );
}