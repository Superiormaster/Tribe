export type ChallengeResultType =
  | "win"
  | "loss"
  | "draw"
  | "refund"
  | "disqualified";

export type ChallengeResult = {
  id: number;
  entry: number;

  result: ChallengeResultType;

  score: number;
  rank: number | null;

  prize_amount: string;
  reputation_points: number;

  settled_at: string;

  metadata: Record<string, unknown>;
};

export type ChallengeRewardType =
  | "prize"
  | "bonus"
  | "refund";

export type ChallengeReward = {
  id: number;
  result: number;
  user: number;

  reward_type: ChallengeRewardType;
  amount: string;

  reference: string;

  processed_at: string;

  metadata: Record<string, unknown>;
};