import { apiRequest } from "@/utils/api";

import type {
  HeadToHeadGameType,
} from "@/utils/types/challenges";

export type PracticeDifficulty = "easy" | "medium" | "hard";

export type PracticeDuration = 180 | 300;

export interface CreatePracticeMatchPayload {
  game_type: HeadToHeadGameType;
  difficulty: PracticeDifficulty;
  duration_seconds: PracticeDuration;
}

export interface PracticePlayer {
  id: number;
  username: string;
  full_name?: string | null;
  avatar_url?: string | null;
}

export interface PracticeRound {
  id: number;
  round_number: number;
  round_type: HeadToHeadGameType;
  status: string;
  started_at: string | null;
  ends_at: string | null;
  game_state: Record<string, unknown> | null;
}

export interface PracticeMatch {
  id: number;
  challenge_id: number;
  game_type: HeadToHeadGameType;
  difficulty: PracticeDifficulty;
  duration_seconds: number;
  status: string;
  current_round: number;
  total_rounds: number;

  player_one: PracticePlayer;
  opponent: PracticePlayer;

  player_one_score: string;
  player_two_score: string;

  winner_id: number | null;

  started_at: string | null;
  expires_at: string | null;
  completed_at: string | null;

  round: PracticeRound | null;
}

interface PracticeMatchResponse {
  detail?: string;
  match: PracticeMatch;
}

export interface PracticeActionResponse {
  detail: string;
  result: Record<string, unknown>;
  match: PracticeMatch;
}

export async function createPracticeMatch(
  payload: CreatePracticeMatchPayload
): Promise<PracticeMatch> {
  const response = await apiRequest<PracticeMatchResponse>(
    "api/challenges/head-to-head/practice/create/",
    {
      method: "POST",
      data: payload,
    }
  );

  return response.match;
}

export async function getPracticeMatch(
  matchId: number
): Promise<PracticeMatch> {
  const response = await apiRequest<PracticeMatchResponse>(
    `api/challenges/head-to-head/practice/${matchId}/`
  );

  return response.match;
}

export async function submitPracticeAction(
  matchId: number,
  roundId: number,
  action: string,
  value: Record<string, unknown> = {},
  requestId: string
): Promise<PracticeActionResponse> {
  return apiRequest<PracticeActionResponse>(
    `api/challenges/head-to-head/practice/${matchId}/rounds/${roundId}/action/`,
    {
      method: "POST",
      data: {
        action,
        value,
        request_id: requestId,
      },
    }
  );
}