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

export interface SubmitFootballPredictionRequest {
  predicted_result?: FootballPredictionResult | null;

  predicted_home_score?: number | null;
  predicted_away_score?: number | null;

  predicted_first_scorer_id?: string | null;
  predicted_first_scorer_name?: string | null;

  predicted_total_goals?: string | null;
};

export interface FootballPublicRules {
  participation_modes: {
    free: {
      label: string;
      description: string;
      requires_entry_amount: boolean;
      earns_trbc: boolean;
    };
    trbc: {
      label: string;
      description: string;
      requires_entry_amount: boolean;
      earns_trbc: boolean;
    };
  };

  limits: {
    min_entry: string;
    max_entry: string;
    min_reward: string;
    max_reward: string;
    max_multiplier: string;
    additional_selection_bonus: string;
  };

  selections: Record<
    string,
    {
      label: string;
      description: string;
      points: string;
      bonus_points: string;
      base_multiplier: string;
      effective_multiplier: string;
    }
  >;

  selection_order: string[];

  trbc_reward_requires_all_correct: boolean;
}