import { apiRequest } from "@/utils/api";

import type {
  ChallengeResult,
  ChallengeReward,
} from "@/utils/types/challenges";

export async function getMyChallengeResults(): Promise<
  ChallengeResult[]
> {
  return apiRequest<ChallengeResult[]>(
    "api/challenges/my-results/"
  );
}

export async function getChallengeResult(
  resultId: number
): Promise<ChallengeResult> {
  return apiRequest<ChallengeResult>(
    `api/challenges/results/${resultId}/`
  );
}