import type { FootballPrediction } from "./football";
import type { ChallengeQuestion } from "./question";

export type ChallengeType =
  | "football"
  | "trivia"
  | "head_to_head"
  | "news"
  | "entertainment"
  | "tech"
  | "finance"
  | "general";

export type ChallengeStatus =
  | "draft"
  | "upcoming"
  | "live"
  | "completed"
  | "cancelled";

export type ChallengeDifficulty =
  | "easy"
  | "medium"
  | "hard";

export type ChallengePrizeRule = {
  id: number;
  rank_from: number;
  rank_to: number;
  percentage: string;
};

export type HeadToHeadGameType =
  | "signal"
  | "memory"
  | "shift";

export type Challenge = {
  id: number;
  title: string;
  slug: string;
  description: string;

  // Backend API fields
  challenge_type: ChallengeType;
  participant_count: number;

  // Retain optional legacy compatibility
  type?: ChallengeType;
  active_participants?: number;

  difficulty: ChallengeDifficulty;
  status: ChallengeStatus;

  game_type?: HeadToHeadGameType | null;

  entry_fee: string;
  prize_pool: string;

  max_participants: number | null;
  min_participants: number;

  starts_at: string;
  ends_at: string;
  duration_seconds: number | null;

  scoring_config: Record<string, unknown>;
  prize_config: Record<string, unknown>;

  external_provider: string | null;
  external_id: string | null;

  current_entry_fee?: string | null;

  prize_rules: ChallengePrizeRule[];

  questions?: ChallengeQuestion[];
  football_predictions?: FootballPrediction[];

  created_at: string;
  updated_at: string;
};