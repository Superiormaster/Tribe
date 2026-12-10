import { apiRequest } from "@/utils/api";

import type {
  ChallengeEntry,
  ChallengeEntryRequest,
} from "@/utils/types/challenges";

export async function enterChallenge(
  challengeId: number
): Promise<ChallengeEntry> {
  const data: ChallengeEntryRequest = {
    challenge_id: challengeId,
  };

  return apiRequest<ChallengeEntry>(
    "api/challenges/enter/",
    {
      method: "POST",
      data,
    }
  );
}

export async function withdrawFromChallenge(
  challengeId: number
): Promise<ChallengeEntry> {
  return apiRequest<ChallengeEntry>(
    `api/challenges/${challengeId}/withdraw/`,
    {
      method: "POST",
    }
  );
}

export async function getMyChallengeEntries(): Promise<
  ChallengeEntry[]
> {
  return apiRequest<ChallengeEntry[]>(
    "api/challenges/my-entries/"
  );
}

export async function getMyChallengeEntry(
  entryId: number
): Promise<ChallengeEntry> {
  return apiRequest<ChallengeEntry>(
    `api/challenges/my-entries/${entryId}/`
  );
}