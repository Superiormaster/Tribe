import { apiRequest } from "@/utils/api";

import type {
  HeadToHeadSeasonSummary,
  HeadToHeadSeasonListResponse,
  HeadToHeadSeasonLeaderboardResponse,
} from "@/utils/types/challenges";

/**
 * Fetch all publicly available seasons.
 *
 * Includes:
 * - Open seasons
 * - Live seasons
 * - Completed seasons
 */
export async function getSeasons(): Promise<HeadToHeadSeasonListResponse> {
  return apiRequest<HeadToHeadSeasonListResponse>(
    "api/challenges/seasons/leaderboard/"
  );
}

/**
 * Fetch the leaderboard for a selected season.
 *
 * Includes:
 * - Season information
 * - Ranked players
 * - Current user's position
 */
export async function getSeasonLeaderboard(
  seasonId: number
): Promise<HeadToHeadSeasonLeaderboardResponse> {
  return apiRequest<HeadToHeadSeasonLeaderboardResponse>(
    `api/challenges/seasons/${seasonId}/leaderboard/`
  );
}