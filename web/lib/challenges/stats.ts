import { apiRequest } from "@/utils/api";
import type { ChallengeStats } from "@/utils/types/challenges";

export async function getMyChallengeStats(): Promise<ChallengeStats[]> {
  return apiRequest<ChallengeStats[]>(
    "api/challenges/my-stats/"
  );
}