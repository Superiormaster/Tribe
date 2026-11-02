import type { Challenge } from "./challenge";

export type ChallengeEntryStatus =
  | "active"
  | "completed"
  | "withdrawn"
  | "disqualified"
  | "refunded";

export type ChallengeEntry = {
  id: number;
  challenge: Challenge;
  entry_fee: string;
  status: ChallengeEntryStatus;

  score: number;
  rank: number | null;

  correct_answers: number;
  total_answers: number;

  prize_amount: string;

  joined_at: string;
  completed_at: string | null;

  metadata: Record<string, unknown>;
};

export type ChallengeEntryRequest = {
  challenge_id: number;
};