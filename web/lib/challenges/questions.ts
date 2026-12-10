import { apiRequest } from "@/utils/api";

import type {
  ChallengeAnswer,
  ChallengeQuestion,
} from "@/utils/types/challenges";

export type QuizType = {
  type: string;
  label: string;
  description: string;
  icon?: string;
};

export type QuizQuestionAttempt = {
  question_id: number;
  started_at: string;
  deadline_at: string;
  remaining_seconds: number;
};

export type QuizChallenge = {
  id: number;
  title: string;
  description: string;
  challenge_type: string;
  difficulty: string;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  duration_seconds: number | null;
  question_count: number;
};

export type QuizEntry = {
  id: number;
  score: number | string;
  total_answers: number;
  correct_answers: number;
  status: string;
};

export type QuizDetailResponse = {
  challenge: QuizChallenge;
  entry: QuizEntry;
  questions: ChallengeQuestion[];
  answers: ChallengeAnswer[];
};

export type CreateQuizRequest = {
  challenge_type: string;
  topic?: string;
  description?: string;
  question_count?: number;
  difficulty?: "easy" | "medium" | "hard";
};

export type CreateQuizResponse = {
  challenge: QuizChallenge;
  entry: QuizEntry;
  questions: ChallengeQuestion[];
};

export type StartQuizResponse = {
  quiz_ended?: boolean;
  entry: QuizEntry;
  question_attempt: QuizQuestionAttempt | null;
};

export type SubmitQuizAnswerRequest = {
  entry_id: number;
  question_id: number;
  option_id: number;
  response_time_ms?: number;
};

export type SubmitQuizAnswerResponse = {
  answer: {
    id: number;
    question: number;
    selected_option: number | null;
    answer_text: string | null;
    is_correct: boolean;
    points_awarded: number | string;
    response_time_ms: number | null;
    answered_at: string;
    correct_option?: number | null;
    explanation?: string | null;
  };

  entry: {
    id: number;
    score: number | string;
    total_answers: number;
    correct_answers: number;
  };

  progress: {
    answered: number;
    total: number;
    completed: boolean;
  };
  
  question_attempt: QuizQuestionAttempt | null;

  next_question_id: number | null;
};

export type QuizResultResponse = {
  challenge: {
    id: number;
    title: string;
    challenge_type: string;
    difficulty: string;
  };

  entry: QuizEntry;

  statistics: {
    answered: number;
    total_questions: number;
    correct_answers: number;
    incorrect_answers: number;
    percentage: number;
    completed: boolean;
  };
};

export async function getQuizTypes(): Promise<QuizType[]> {
  const data = await apiRequest<{ types?: QuizType[] }>(
    "api/challenges/quiz/types/"
  );

  return data.types ?? [];
}

export async function createQuiz(
  data: CreateQuizRequest
): Promise<CreateQuizResponse> {
  return apiRequest<CreateQuizResponse>(
    "api/challenges/quiz/create/",
    {
      method: "POST",
      data,
    }
  );
}

export async function getQuiz(
  challengeId: number
): Promise<QuizDetailResponse> {
  return apiRequest<QuizDetailResponse>(
    `api/challenges/quiz/${challengeId}/`
  );
}

export async function startQuiz(
  challengeId: number
): Promise<StartQuizResponse> {
  return apiRequest<StartQuizResponse>(
    `api/challenges/quiz/${challengeId}/start/`,
    {
      method: "POST",
    }
  );
}

export async function submitQuizAnswer(
  data: SubmitQuizAnswerRequest
): Promise<SubmitQuizAnswerResponse> {
  return apiRequest<SubmitQuizAnswerResponse>(
    "api/challenges/quiz/answer/",
    {
      method: "POST",
      data,
    }
  );
}


export async function getQuizResult(
  challengeId: number
): Promise<QuizResultResponse> {
  return apiRequest<QuizResultResponse>(
    `api/challenges/quiz/${challengeId}/result/`
  );
}  

export type QuizTimeoutRequest = {
  entry_id: number;
  question_id: number;
};

export type QuizTimeoutResponse = {
  answer: {
    id: number;
    question: number;
    selected_option: number | null;
    answer_text: string;
    is_correct: boolean;
    points_awarded: string;
    response_time_ms: number | null;
    answered_at: string;
    correct_option: number | null;
  };

  entry: QuizEntry;
  question_attempt: QuizQuestionAttempt | null;

  progress: {
    answered: number;
    total: number;
    completed: boolean;
  };

  next_question_id: number | null;

  timed_out: boolean;
};

export async function timeoutQuizQuestion(
  data: QuizTimeoutRequest,
): Promise<QuizTimeoutResponse> {
  return apiRequest<QuizTimeoutResponse>(
    "api/challenges/quiz/timeout/",
    {
      method: "POST",
      data,
    },
  );
}