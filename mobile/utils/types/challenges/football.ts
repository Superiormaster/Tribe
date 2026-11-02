export type FootballPredictionResult =
  | "home"
  | "draw"
  | "away";

export type FootballPrediction = {
  id: number;
  challenge: number;

  home_team: string;
  away_team: string;

  external_match_id: string | null;
  kickoff_at: string;

  allow_result: boolean;
  allow_exact_score: boolean;
  allow_first_scorer: boolean;
  allow_total_goals: boolean;

  metadata?: Record<string, unknown>;
};

export type FootballPredictionAnswer = {
  id: number;
  entry: number;
  prediction: number;

  predicted_result: FootballPredictionResult | null;

  predicted_home_score: number | null;
  predicted_away_score: number | null;

  points_awarded: number;

  result_correct: boolean;
  exact_score_correct: boolean;

  submitted_at: string;

  metadata?: Record<string, unknown>;
};

export type SubmitFootballPredictionRequest = {
  prediction_id: number;
  predicted_result?: FootballPredictionResult | null;
  predicted_home_score?: number | null;
  predicted_away_score?: number | null;
};