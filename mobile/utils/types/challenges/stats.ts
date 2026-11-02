export type ChallengeStats = {
  id: number;
  user: number;

  total_challenges: number;
  total_wins: number;
  total_losses: number;
  total_draws: number;

  total_points: number;

  total_trbc_won: string;
  total_trbc_spent: string;

  current_streak: number;
  best_streak: number;

  prediction_attempts: number;
  prediction_correct: number;

  last_challenge: string | null;

  win_rate: number;
  prediction_accuracy: number;
};