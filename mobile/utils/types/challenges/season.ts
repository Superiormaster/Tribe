export type ChallengeSeasonStatus =
  | "upcoming"
  | "active"
  | "completed";

export type ChallengeSeason = {
  id: number;

  name: string;
  slug: string;

  starts_at: string;
  ends_at: string;

  status: ChallengeSeasonStatus;

  metadata: Record<string, unknown>;
};

export type ChallengeSeasonStats = {
  id: number;

  season: number;
  user: number;

  points: number;

  wins: number;
  challenges_completed: number;

  trbc_won: string;

  current_streak: number;
  best_streak: number;
};