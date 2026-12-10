import { apiRequest } from "@/utils/api";

import type {
  HeadToHeadActionResult,
  HeadToHeadHeartbeatResponse,
  HeadToHeadMatch,
  HeadToHeadGameType,
} from "@/utils/types/challenges";


export interface HeadToHeadRoomsResponse {
  challenge_id: number;
  game_type: HeadToHeadGameType;
  rooms: any[];
}


export interface HeadToHeadChallengeDetails {
  id: number;
  title: string;
  slug?: string;
  description?: string;
  challenge_type: string;
  game_type?: HeadToHeadGameType | null;
  difficulty?: string | null;
  status?: string | null;
  entry_fee?: string | number | null;
  prize_pool?: string | number | null;
  max_participants?: number | null;
  min_participants?: number | null;
  starts_at?: string | null;
  ends_at?: string | null;
  scheduled_at: string | null;
  expires_at: string | null;
  duration_seconds?: number | null;
  prize_rules?: unknown;
  participant_count?: number;
}


/*
 * FUTURE ROOM LIST
 *
 * Kept for the future upgrade.
 * The current challenge page does NOT use this.
 */
export async function getHeadToHeadRooms(
  gameType?: HeadToHeadGameType
): Promise<HeadToHeadRoomsResponse> {
  let url = "api/challenges/head-to-head/rooms/";

  if (gameType) {
    const params = new URLSearchParams({
      game_type: gameType,
    });

    url += `?${params.toString()}`;
  }

  return apiRequest<HeadToHeadRoomsResponse>(url);
}


/*
 * GET ONE SPECIFIC H2H CHALLENGE
 *
 * challengeId is the Challenge.id.
 */
export async function getHeadToHeadChallenge(
  challengeId: number
): Promise<HeadToHeadChallengeDetails> {
  return apiRequest<HeadToHeadChallengeDetails>(
    `api/challenges/head-to-head/${challengeId}/details/`
  );
}


/*
 * JOIN THE SINGLE WAITING H2H MATCH
 *
 * challengeId identifies the Challenge.
 * The backend finds the waiting HeadToHeadMatch.
 */
export async function joinHeadToHead(
  challengeId: number
): Promise<HeadToHeadMatch> {
  return apiRequest<HeadToHeadMatch>(
    `api/challenges/head-to-head/${challengeId}/join/`,
    {
      method: "POST",
    }
  );
}


/*
 * CREATE THE SINGLE H2H MATCH
 *
 * challengeId identifies the Challenge.
 * entryFee is chosen by the creator.
 */
 export type HeadToHeadDifficulty =
  | "easy"
  | "medium"
  | "hard";

export interface CreateHeadToHeadPayload {
  game_type: HeadToHeadGameType;
  difficulty: HeadToHeadDifficulty;
  entry_fee: string | number;
  duration_seconds: 180 | 300;
}

export async function createHeadToHead(
  payload: CreateHeadToHeadPayload,
): Promise<HeadToHeadMatch> {
  return apiRequest<HeadToHeadMatch>(
    "api/challenges/head-to-head/create/",
    {
      method: "POST",
      data: payload,
    }
  );
}


/*
 * GET ACTUAL H2H MATCH
 *
 * matchId is HeadToHeadMatch.id.
 */
 type HeadToHeadMatchResponse = {
  match: HeadToHeadMatch;
  rounds?: HeadToHeadMatch["rounds"];
};

export async function getHeadToHeadMatch(
  matchId: number
): Promise<HeadToHeadMatch> {
  const response = await apiRequest<HeadToHeadMatchResponse>(
    `api/challenges/head-to-head/${matchId}/`
  );

  return {
    ...response.match,
    rounds: response.rounds ?? [],
  };
}


/*
 * START ACTUAL H2H MATCH
 */
export async function startHeadToHead(
  matchId: number
): Promise<HeadToHeadMatch> {
  return apiRequest<HeadToHeadMatch>(
    `api/challenges/head-to-head/${matchId}/start/`,
    {
      method: "POST",
    }
  );
}


/*
 * SUBMIT H2H GAME ACTION
 */
export async function submitHeadToHeadAction(
  matchId: number,
  roundId: number,
  action: string,
  value?: unknown,
  requestId?: string
): Promise<HeadToHeadActionResult> {
  return apiRequest<HeadToHeadActionResult>(
    `api/challenges/head-to-head/${matchId}/rounds/${roundId}/action/`,
    {
      method: "POST",
      data: {
        round_id: roundId,
        action,
        value,
        request_id: requestId,
      },
    }
  );
}


/*
 * H2H PRESENCE / LIVE MATCH HEARTBEAT
 */
export async function heartbeatHeadToHead(): Promise<HeadToHeadHeartbeatResponse> {
  return apiRequest<HeadToHeadHeartbeatResponse>(
    "api/challenges/head-to-head/heartbeat/",
    {
      method: "POST",
    }
  );
}