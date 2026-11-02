import { apiRequest } from "@/utils/api";

import type {
  HeadToHeadLeaderboard,
  HeadToHeadSeasonPlayer,
} from "@/types/challenges";

export async function getSeasonLeaderboard(
  seasonId: number
): Promise<HeadToHeadLeaderboard> {
  return apiRequest<HeadToHeadLeaderboard>(
    `api/challenges/seasons/${seasonId}/leaderboard/`
  );
}

export async function getMySeasonLeaderboard(
  seasonId: number
): Promise<HeadToHeadSeasonPlayer> {
  return apiRequest<HeadToHeadSeasonPlayer>(
    `api/challenges/seasons/${seasonId}/leaderboard/me/`
  );
}