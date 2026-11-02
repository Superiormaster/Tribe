import { apiRequest } from "@/utils/api";

import type {
  Challenge,
  ChallengeDifficulty,
  ChallengeType,
} from "@/types/challenges";

export type ChallengeListParams = {
  status?: "upcoming" | "live";
  type?: ChallengeType;
  difficulty?: ChallengeDifficulty;
};

export type CreateChallengeData = {
  title: string;
  description: string;
  type: ChallengeType;
  difficulty: ChallengeDifficulty;

  entry_fee: string;
  prize_pool: string;

  max_participants?: number | null;
  min_participants?: number;

  starts_at: string;
  ends_at: string;
  duration_seconds?: number | null;

  scoring_config?: Record<string, unknown>;
  prize_config?: Record<string, unknown>;

  external_provider?: string | null;
  external_id?: string | null;

  metadata?: Record<string, unknown>;
  id: number;
  slug?: string;
  challenge_type: string;
  game_type?: HeadToHeadGameType | null;
  status?: string | null;
  entry_fee?: string | number | null;
  current_entry_fee?: string | number | null;
  participant_count?: number;
}

function buildQuery(params?: ChallengeListParams) {
  if (!params) return "";

  const searchParams = new URLSearchParams();

  if (params.status) {
    searchParams.set("status", params.status);
  }

  if (params.type) {
    searchParams.set("type", params.type);
  }

  if (params.difficulty) {
    searchParams.set("difficulty", params.difficulty);
  }

  const query = searchParams.toString();

  return query ? `?${query}` : "";
}

export async function getChallenges(
  params?: ChallengeListParams
): Promise<Challenge[]> {
  return apiRequest<Challenge[]>(
    `api/challenges/${buildQuery(params)}`
  );
}

export async function getChallenge(
  challengeId: number
): Promise<Challenge> {
  return apiRequest<Challenge>(
    `api/challenges/${challengeId}/`
  );
}

export async function createChallenge(
  data: CreateChallengeData
): Promise<Challenge> {
  return apiRequest<Challenge>(
    "api/challenges/create/",
    {
      method: "POST",
      data,
    }
  );
}