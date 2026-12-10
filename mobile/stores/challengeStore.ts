import { create } from "zustand";

type AnswerValue = {
  questionId: number;
  selectedOptionId?: number | null;
  answerText?: string;
};

type FootballPredictionState = {
  predictionId: number;
  predictedResult?: "home" | "draw" | "away" | null;
  predictedHomeScore?: number | null;
  predictedAwayScore?: number | null;
};

type ChallengeStore = {
  // Active challenge
  currentChallengeId: number | null;

  // Trivia / question gameplay
  currentQuestionIndex: number;
  answers: Record<number, AnswerValue>;

  // Timer
  timeRemaining: number | null;
  isTimerRunning: boolean;

  // Submission state
  isSubmitting: boolean;
  isCompleted: boolean;

  // Football predictions
  footballPredictions: Record<number, FootballPredictionState>;

  // General challenge state
  error: string | null;

  // Challenge actions
  startChallenge: (challengeId: number) => void;
  resetChallenge: () => void;

  // Question actions
  setQuestionIndex: (index: number) => void;
  nextQuestion: () => void;
  previousQuestion: () => void;

  setAnswer: (
    questionId: number,
    answer: AnswerValue
  ) => void;

  clearAnswer: (questionId: number) => void;

  // Timer actions
  setTimeRemaining: (seconds: number | null) => void;
  decrementTimer: () => void;
  startTimer: () => void;
  stopTimer: () => void;

  // Submission
  setSubmitting: (value: boolean) => void;
  setCompleted: (value: boolean) => void;

  // Football prediction actions
  setFootballPrediction: (
    predictionId: number,
    prediction: Partial<FootballPredictionState>
  ) => void;

  clearFootballPrediction: (predictionId: number) => void;

  // Error
  setError: (error: string | null) => void;
  clearError: () => void;
};

export const useChallengeStore = create<ChallengeStore>((set) => ({
  currentChallengeId: null,

  currentQuestionIndex: 0,

  answers: {},

  timeRemaining: null,

  isTimerRunning: false,

  isSubmitting: false,

  isCompleted: false,

  footballPredictions: {},

  error: null,

  // Start challenge
  startChallenge: (challengeId) =>
    set({
      currentChallengeId: challengeId,
      currentQuestionIndex: 0,
      answers: {},
      footballPredictions: {},
      timeRemaining: null,
      isTimerRunning: false,
      isSubmitting: false,
      isCompleted: false,
      error: null,
    }),

  // Reset challenge
  resetChallenge: () =>
    set({
      currentChallengeId: null,
      currentQuestionIndex: 0,
      answers: {},
      footballPredictions: {},
      timeRemaining: null,
      isTimerRunning: false,
      isSubmitting: false,
      isCompleted: false,
      error: null,
    }),

  // Question navigation
  setQuestionIndex: (index) =>
    set({
      currentQuestionIndex: Math.max(0, index),
    }),

  nextQuestion: () =>
    set((state) => ({
      currentQuestionIndex:
        state.currentQuestionIndex + 1,
    })),

  previousQuestion: () =>
    set((state) => ({
      currentQuestionIndex: Math.max(
        0,
        state.currentQuestionIndex - 1
      ),
    })),

  // Answers
  setAnswer: (questionId, answer) =>
    set((state) => ({
      answers: {
        ...state.answers,
        [questionId]: answer,
      },
    })),

  clearAnswer: (questionId) =>
    set((state) => {
      const answers = {
        ...state.answers,
      };

      delete answers[questionId];

      return { answers };
    }),

  // Timer
  setTimeRemaining: (seconds) =>
    set({
      timeRemaining:
        seconds === null
          ? null
          : Math.max(0, seconds),
    }),

  decrementTimer: () =>
    set((state) => {
      if (
        state.timeRemaining === null ||
        state.timeRemaining <= 0
      ) {
        return {
          timeRemaining: 0,
          isTimerRunning: false,
        };
      }

      const nextTime = state.timeRemaining - 1;

      return {
        timeRemaining: nextTime,
        isTimerRunning: nextTime > 0,
      };
    }),

  startTimer: () =>
    set({
      isTimerRunning: true,
    }),

  stopTimer: () =>
    set({
      isTimerRunning: false,
    }),

  // Submission
  setSubmitting: (value) =>
    set({
      isSubmitting: value,
    }),

  setCompleted: (value) =>
    set((state) => ({
      isCompleted: value,
      isTimerRunning: value
        ? false
        : state.isTimerRunning,
    })),

  // Football predictions
  setFootballPrediction: (predictionId, prediction) =>
    set((state) => {
      const existing =
        state.footballPredictions[predictionId];

      return {
        footballPredictions: {
          ...state.footballPredictions,

          [predictionId]: {
            ...existing,
            predictionId,
            ...prediction,
          },
        },
      };
    }),

  clearFootballPrediction: (predictionId) =>
    set((state) => {
      const footballPredictions = {
        ...state.footballPredictions,
      };

      delete footballPredictions[predictionId];

      return {
        footballPredictions,
      };
    }),

  // Errors
  setError: (error) =>
    set({
      error,
    }),

  clearError: () =>
    set({
      error: null,
    }),
}));