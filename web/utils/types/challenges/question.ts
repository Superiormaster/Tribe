export type ChallengeOption = {
  id: number;
  text: string;
  order: number;
};

export type ChallengeQuestion = {
  id: number;
  challenge: number;

  question: string;
  order: number;
  points: number;

  time_limit_seconds: number | null;

  options: ChallengeOption[];

  metadata?: Record<string, unknown>;
};

export type ChallengeAnswer = {
  id: number;
  entry: number;
  question: number;

  selected_option: number | null;
  answer_text: string | null;

  is_correct: boolean;
  points_awarded: number;
  response_time_ms: number | null;

  answered_at: string;
  metadata?: Record<string, unknown>;
};

export type SubmitChallengeAnswerRequest = {
  question_id: number;
  selected_option?: number | null;
  answer_text?: string | null;
};

export type ChallengeAnswerResult = {
  id: number;

  question: number;

  selected_option: number | null;

  answer_text: string;

  is_correct: boolean;

  points_awarded: number | string;

  response_time_ms: number | null;

  answered_at: string;

  correct_option?: number | null;

  explanation?: string | null;
};

export type QuizEntry = {
  id: number;
  score: number | string;
  total_answers: number;
  correct_answers: number;
  status: string;
};