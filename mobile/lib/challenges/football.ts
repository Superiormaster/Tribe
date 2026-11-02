import { apiRequest } from "@/utils/api";

import type {
  FootballPrediction,
  FootballPredictionAnswer,
  SubmitFootballPredictionRequest,
} from "@/types/challenges";


export interface FootballTeam {
  id: number;
  name: string;
}


export interface FootballMatch {
  id: number;
  provider_id: number | string;

  home_team: FootballTeam;
  away_team: FootballTeam;

  kickoff_at: string;
  status: string;
  is_live: boolean;
  is_finished: boolean;
}


export interface FootballSelection {
  type:
    | "result"
    | "exact_score"
    | "first_scorer"
    | "total_goals";

  label: string;
  entry_fee: string;
  points: string;
  exact_score_bonus: string;
  max_points: string;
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
  entry_fee: string;
  max_points: string;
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
    allow_first_scorer: boolean;
    allow_total_goals: boolean;
    selection_types: string[];
    max_points: string;
  };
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
  selections: string[]
): Promise<FootballPreview> {
  return apiRequest<FootballPreview>(
    "api/challenges/football/preview/",
    {
      method: "POST",
      data: {
        match_id: matchId,
        selections,
      },
    }
  );
}


export async function createFootballChallenge(
  data: {
    title?: string;
    description?: string;
    match_id: number;
    selections: string[];
    max_participants?: number | null;
    min_participants?: number;
  }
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


export async function getMyFootballPredictions(
  entryId: number
): Promise<FootballPredictionAnswer[]> {
  return apiRequest<FootballPredictionAnswer[]>(
    `api/challenges/my-entries/${entryId}/football-predictions/`
  );
}