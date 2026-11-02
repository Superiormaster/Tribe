export type ChallengeStats = {
  id: number;
  user?: number;
  game_type: string | null;

  total_challenges: number;
  completed_challenges: number;
  wins: number;
  losses: number;
  draws: number;

  total_points: number | string;

  total_trbc_won: string;
  total_trbc_spent: string;

  current_streak: number;
  best_streak: number;

  prediction_attempts: number;
  prediction_correct: number;

  last_challenge_at: string | null;

  win_rate: number;
  prediction_accuracy: number;
};