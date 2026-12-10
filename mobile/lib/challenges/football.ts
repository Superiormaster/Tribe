import { apiRequest } from "@/utils/api";

import type {
  FootballPrediction,
  FootballPredictionAnswer,
  FootballPublicRules,
  SubmitFootballPredictionRequest,
} from "@/utils/types/challenges";


export interface FootballTeam {
  id: number;
  name: string;
}


export interface FootballMatch {
  id: number;
  provider_id: number | string;

  home_team: FootballTeam;
  away_team: FootballTeam;

  competition?: {
    id: number;
    name: string;
    provider_id?: string;
  } | null;

  season?: {
    id: number;
    year: number;
  } | null;

  kickoff_at: string;
  status: string;
  is_live: boolean;
  is_finished: boolean;
}


export interface FootballSelection {
  type:
    | "result"
    | "exact_score"
    | "total_goals"
    | "both_teams_score";

  label: string;
  description: string;
  entry_fee: string;
  points: string;
  bonus_points: string;
  available: boolean;
}


export interface FootballMatchOptions {
  currency: "TRBC";
  match: FootballMatch;
  selections: FootballSelection[];
}


export interface FootballPreview {
  currency: "TRBC";

  match: FootballMatch;

  selections: FootballSelection[];

  prediction: {
    result: string | null;
    home_score: number | null;
    away_score: number | null;
    total_goals: number | null;
    both_teams_score: boolean | null;
  };

  participation: {
    mode: "free" | "trbc";
    entry_amount: string;
    earns_trbc: boolean;
  };

  reward_preview: {
    entry_amount: string;
    currency: "TRBC";
    selection_count: number;
    combined_multiplier: string;
    potential_reward: string;
    potential_gain: string;
    reward_was_capped: boolean;
    requires_all_selected_predictions_correct: boolean;
    reward_is_guaranteed: boolean;
    reward_condition: string;
  };

  total_entry_fee: string;
  maximum_points: string;
}


export interface CreatedFootballChallenge {
  challenge: {
    id: number;
    title: string;
    challenge_type: string;
    status: string;
    entry_fee: string;
    prize_pool: string;
    starts_at: string;
    ends_at: string;
  };

  prediction: {
    id: number;
    match_id: number;
    allow_result: boolean;
    allow_exact_score: boolean;
    allow_both_teams_score: boolean;
    allow_total_goals: boolean;
    selection_types: string[];
    max_points: string;
  };

  user_prediction?: {
    id: number;
    prediction_id?: number;
    selection_types: string[];

    predicted_result: "home" | "draw" | "away" | null;
    predicted_home_score: number | null;
    predicted_away_score: number | null;
    predicted_total_goals: number | null;
    predicted_both_teams_score: boolean | null;

    result?: {
      result?: boolean | null;
      exact_score?: boolean | null;
      total_goals?: boolean | null;
      both_teams_score?: boolean | null;
      points: string;
    };

    points_awarded?: string;
    submitted_at?: string | null;
  } | null;
}


export interface FootballMatchesPage {
  count: number;
  next: string | null;
  previous: string | null;
  currency: "TRBC";
  matches: FootballMatch[];
}


export async function getFootballMatches(
  date?: string,
  page: number = 1
): Promise<FootballMatchesPage> {

  const params = new URLSearchParams();

  if (date) {
    params.set("date", date);
  }

  params.set(
    "page",
    String(page)
  );

  return apiRequest<FootballMatchesPage>(
    `api/challenges/football/matches/?${params.toString()}`
  );
}


export async function getFootballMatchOptions(
  matchId: number
): Promise<FootballMatchOptions> {
  return apiRequest<FootballMatchOptions>(
    `api/challenges/football/matches/${matchId}/options/`
  );
}


export async function previewFootballChallenge(
  matchId: number,
  selections: string[],
  predictions: {
    predicted_result: string | null;
    predicted_home_score: number | null;
    predicted_away_score: number | null;
    predicted_total_goals: number | null;
    predicted_both_teams_score: boolean | null;
  },
  participationMode: "free" | "trbc",
  entryAmount: string
): Promise<FootballPreview> {
  return apiRequest<FootballPreview>(
    "api/challenges/football/preview/",
    {
      method: "POST",
      data: {
        match_id: matchId,
        participation_mode: participationMode,
        entry_amount:
          participationMode === "trbc"
            ? entryAmount
            : null,
        selections,
        ...predictions,
      },
    }
  );
}


export type CreateFootballChallengeInput = {
  title: string;
  match_id: number;
  selections: string[];

  participation_mode: "free" | "trbc";
  entry_amount: string | null;

  predicted_result?: "home" | "draw" | "away" | null;
  predicted_home_score?: number | null;
  predicted_away_score?: number | null;
  predicted_total_goals?: number | null;
  predicted_both_teams_score?: boolean | null;

  max_participants?: number | null;
  min_participants?: number;
  starts_at?: string | null;
  ends_at?: string | null;
  difficulty?: string;
};


export async function createFootballChallenge(
  data: CreateFootballChallengeInput
): Promise<CreatedFootballChallenge> {
  return apiRequest<CreatedFootballChallenge>(
    "api/challenges/football/create/",
    {
      method: "POST",
      data,
    }
  );
}


export async function getFootballPredictions(
  challengeId: number
): Promise<FootballPrediction[]> {
  const challenge = await apiRequest<{
    football_predictions?: FootballPrediction[];
  }>(
    `api/challenges/${challengeId}/`
  );

  return challenge.football_predictions ?? [];
}

export interface FootballBetPredictionPage {
  challenge: {
    id: number;
    title: string;
    status: string;
    entry_fee: string;
    prize_pool: string | null;
    starts_at?: string | null;
    ends_at: string | null;
  };

  match: {
    id: number;
    provider_id?: string | null;

    home_team?: {
      id: number;
      name: string;
    };

    away_team?: {
      id: number;
      name: string;
    };

    competition?: {
      id: number;
      name: string;
      provider_id?: string;
    } | null;

    season?: {
      id: number;
      year: number;
    } | null;

    kickoff_at?: string | null;

    status?: string;

    is_live?: boolean;

    is_finished?: boolean;

    home_score?: number | null;

    away_score?: number | null;

    score?: string;
  };

  prediction: {
    id: number;

    allow_result: boolean;
    allow_exact_score: boolean;
    allow_both_teams_score: boolean;
    allow_total_goals: boolean;

    selection_types: string[];

    maximum_points: string;
  };

  user_prediction: {
    id: number;

    prediction_id: number;

    selection_types: string[];

    predicted_result?: string | null;

    predicted_home_score?: number | null;

    predicted_away_score?: number | null;

    predicted_total_goals?: number | null;

    predicted_both_teams_score?: boolean | null;

    result: {
      result?: boolean | null;
      exact_score?: boolean | null;
      total_goals?: boolean | null;
      both_teams_score?: boolean | null;
      points: string;
    };

    points_awarded: string;

    submitted_at?: string | null;
  } | null;
}

export async function getFootballBetPredictionPage(
  challengeId: number
): Promise<FootballBetPredictionPage> {
  return apiRequest<FootballBetPredictionPage>(
    `api/challenges/${challengeId}/prediction/`
  );
}


export async function submitFootballPrediction(
  entryId: number,
  data: SubmitFootballPredictionRequest
): Promise<FootballPredictionAnswer> {
  return apiRequest<FootballPredictionAnswer>(
    `api/challenges/my-entries/${entryId}/football-predictions/`,
    {
      method: "POST",
      data,
    }
  );
}

export interface FootballBetPrediction {
  type:
    | "result"
    | "exact_score"
    | "total_goals"
    | "both_teams_score"
    | string;

  label: string;
  value: string;
  points: string;
  bonus_points?: string;
}

export interface FootballBet {
  id: number;
  challenge_id: number;

  home_team: string;
  away_team: string;

  kickoff_at: string;

  status: string;
  match_status: string;

  is_live: boolean;
  is_finished: boolean;

  entry_fee: string;
  maximum_points: string;

  predictions: FootballBetPrediction[];
}

export interface FootballBetsPage {
  count: number;
  next: string | null;
  previous: string | null;
  currency: "TRBC";
  bets: FootballBet[];
}

export async function getMyFootballBets(
  page: number = 1
): Promise<FootballBetsPage> {
  return apiRequest<FootballBetsPage>(
    `api/challenges/my-bets/?page=${page}`
  );
}

export interface FootballBetDetail {
  id: number;
  challenge_id: number;

  home_team: string;
  away_team: string;

  kickoff_at: string;
  status: string;

  entry_fee: string;
  maximum_points: string;

  predictions: FootballBetPrediction[];

  competition?: string | null;
  season?: string | null;

  home_score?: number | null;
  away_score?: number | null;

  result?: string | null;

  is_live?: boolean;
  is_finished?: boolean;
}


export interface FootballBetPredictionDetail {
  id: number;

  prediction: number;

  predicted_result: string | null;
  predicted_home_score: number | null;
  predicted_away_score: number | null;
  predicted_total_goals: number | null;

  submitted_at: string;

  metadata?: {
    predicted_both_teams_score?: boolean | null;
    [key: string]: unknown;
  };
}


/**
 * Loads the user's submitted football predictions
 * for a specific challenge entry.
 */
export async function getMyFootballBetPredictions(
  entryId: number
): Promise<FootballBetPredictionDetail[]> {
  return apiRequest<FootballBetPredictionDetail[]>(
    `api/challenges/my-entries/${entryId}/football-predictions/`
  );
}

export interface FootballMyBetDetail {
  challenge: {
    id: number;
    title: string;
    status: string;
    entry_fee: string;
    prize_pool: string | null;
    starts_at?: string | null;
    ends_at: string | null;
  };

  match: {
    id: number;
    provider_id?: string | null;

    home_team?: {
      id: number;
      name: string;
    };

    away_team?: {
      id: number;
      name: string;
    };

    competition?: {
      id: number;
      name: string;
      provider_id?: string;
    } | null;

    season?: {
      id: number;
      year: number;
    } | null;

    kickoff_at?: string | null;

    status?: string;

    is_live?: boolean;

    is_finished?: boolean;

    home_score?: number | null;

    away_score?: number | null;

    score?: string;
  };

  prediction: {
    id: number;

    allow_result: boolean;
    allow_exact_score: boolean;
    allow_both_teams_score: boolean;
    allow_total_goals: boolean;

    selection_types: string[];

    maximum_points: string;
  };

  user_prediction: {
    id: number;

    prediction_id: number;

    selection_types: string[];

    predicted_result?: string | null;

    predicted_home_score?: number | null;

    predicted_away_score?: number | null;

    predicted_total_goals?: number | null;

    predicted_both_teams_score?: boolean | null;

    result: {
      result?: boolean | null;
      exact_score?: boolean | null;
      total_goals?: boolean | null;
      both_teams_score?: boolean | null;
      points: string;
    };

    points_awarded: string;

    submitted_at?: string | null;
  } | null;
}

export async function getMyFootballBetDetail(
  challengeId: number
): Promise<FootballMyBetDetail> {
  return apiRequest<FootballMyBetDetail>(
    `api/challenges/my-bets/${challengeId}/`
  );
}

export async function getFootballRules(): Promise<FootballPublicRules> {
  return apiRequest<FootballPublicRules>(
    "api/challenges/football/rules/"
  );
}

export async function deleteMyFootballBet(
  challengeId: number
): Promise<{ detail: string }> {
  return apiRequest<{ detail: string }>(
    `api/challenges/my-bets/${challengeId}/`,
    {
      method: "DELETE",
    }
  );
}