import { apiRequest } from "@/utils/api";
import type { MyChallengeStatsResponse } from "@/utils/types/challenges";

export async function getMyChallengeStats(): Promise<MyChallengeStatsResponse> {
  return apiRequest<MyChallengeStatsResponse>(
    "api/challenges/my-stats/"
  );
}