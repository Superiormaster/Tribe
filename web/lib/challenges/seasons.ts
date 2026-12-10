import { apiRequest } from "@/utils/api";

import type {
  HeadToHeadSeason,
  HeadToHeadSeasonPlayer,
  HeadToHeadSeasonFixture,
  HeadToHeadSeasonReward,
  HeadToHeadMatch,
} from "@/utils/types/challenges";

export async function getChallengeSeasons(): Promise<
  HeadToHeadSeason[]
> {
  return apiRequest<HeadToHeadSeason[]>(
    "api/challenges/seasons/"
  );
}

export async function getChallengeSeasonHistory(): Promise<
  HeadToHeadSeason[]
> {
  return apiRequest<HeadToHeadSeason[]>(
    "api/challenges/seasons/history/"
  );
}

export async function getChallengeSeason(
  seasonId: number
): Promise<HeadToHeadSeason> {
  return apiRequest<HeadToHeadSeason>(
    `api/challenges/seasons/${seasonId}/`
  );
}

export async function joinChallengeSeason(
  seasonId: number
): Promise<HeadToHeadSeasonPlayer> {
  return apiRequest<HeadToHeadSeasonPlayer>(
    `api/challenges/seasons/${seasonId}/join/`,
    {
      method: "POST",
    }
  );
}

export async function withdrawFromChallengeSeason(
  seasonId: number
): Promise<HeadToHeadSeasonPlayer> {
  return apiRequest<HeadToHeadSeasonPlayer>(
    `api/challenges/seasons/${seasonId}/withdraw/`,
    {
      method: "POST",
    }
  );
}

export async function getSeasonPlayers(
  seasonId: number
): Promise<HeadToHeadSeasonPlayer[]> {
  return apiRequest<HeadToHeadSeasonPlayer[]>(
    `api/challenges/seasons/${seasonId}/players/`
  );
}

export async function getMySeasonPlayer(
  seasonId: number
): Promise<HeadToHeadSeasonPlayer> {
  return apiRequest<HeadToHeadSeasonPlayer>(
    `api/challenges/seasons/${seasonId}/players/me/`
  );
}

export async function getSeasonFixtures(
  seasonId: number
): Promise<HeadToHeadSeasonFixture[]> {
  return apiRequest<HeadToHeadSeasonFixture[]>(
    `api/challenges/seasons/${seasonId}/fixtures/`
  );
}

export async function getSeasonFixture(
  fixtureId: number
): Promise<HeadToHeadSeasonFixture> {
  return apiRequest<HeadToHeadSeasonFixture>(
    `api/challenges/season-fixtures/${fixtureId}/`
  );
}

export async function getCurrentSeasonFixtures(
  seasonId: number
): Promise<HeadToHeadSeasonFixture[]> {
  return apiRequest<HeadToHeadSeasonFixture[]>(
    `api/challenges/seasons/${seasonId}/fixtures/current/`
  );
}

export async function getSeasonDayFixtures(
  seasonId: number,
  day: number
): Promise<HeadToHeadSeasonFixture[]> {
  return apiRequest<HeadToHeadSeasonFixture[]>(
    `api/challenges/seasons/${seasonId}/fixtures/day/${day}/`
  );
}

export async function enterSeasonFixture(
  fixtureId: number
): Promise<HeadToHeadMatch> {
  return apiRequest<HeadToHeadMatch>(
    `api/challenges/season-fixtures/${fixtureId}/enter/`,
    {
      method: "POST",
    }
  );
}

export interface SeasonFixtureReadyResponse {
  fixture_id: number;
  ready: boolean;
  my_ready_status: boolean;
  opponent_ready_status: boolean;
  both_players_ready: boolean;
  started: boolean;
  match: HeadToHeadMatch | null;
  fixture: HeadToHeadSeasonFixture;
}

export async function readySeasonFixture(
  fixtureId: number
): Promise<SeasonFixtureReadyResponse> {
  return apiRequest<SeasonFixtureReadyResponse>(
    `api/challenges/season-fixtures/${fixtureId}/ready/`,
    {
      method: "POST",
    }
  );
}

export async function getSeasonFixtureMatch(
  fixtureId: number
) {
  return apiRequest(
    `api/challenges/season-fixtures/${fixtureId}/match/`
  );
}

export async function getSeasonRewards(
  seasonId: number
): Promise<HeadToHeadSeasonReward[]> {
  return apiRequest<HeadToHeadSeasonReward[]>(
    `api/challenges/seasons/${seasonId}/rewards/`
  );
}

export async function getMySeasonReward(
  seasonId: number
): Promise<HeadToHeadSeasonReward | null> {
  return apiRequest<HeadToHeadSeasonReward | null>(
    `api/challenges/seasons/${seasonId}/rewards/me/`
  );
}

/* ============================================================
   Season creator management
   ============================================================ */

export async function openChallengeSeason(
  seasonId: number
): Promise<HeadToHeadSeason> {
  return apiRequest<HeadToHeadSeason>(
    `api/challenges/seasons/${seasonId}/open/`,
    {
      method: "POST",
    }
  );
}

export async function lockChallengeSeason(
  seasonId: number
): Promise<HeadToHeadSeason> {
  return apiRequest<HeadToHeadSeason>(
    `api/challenges/seasons/${seasonId}/lock/`,
    {
      method: "POST",
    }
  );
}

export async function startChallengeSeason(
  seasonId: number
): Promise<HeadToHeadSeason> {
  return apiRequest<HeadToHeadSeason>(
    `api/challenges/seasons/${seasonId}/start/`,
    {
      method: "POST",
    }
  );
}

export async function completeChallengeSeason(
  seasonId: number
): Promise<HeadToHeadSeason> {
  return apiRequest<HeadToHeadSeason>(
    `api/challenges/seasons/${seasonId}/complete/`,
    {
      method: "POST",
    }
  );
}

export async function cancelChallengeSeason(
  seasonId: number,
  reason?: string
): Promise<HeadToHeadSeason> {
  return apiRequest<HeadToHeadSeason>(
    `api/challenges/seasons/${seasonId}/cancel/`,
    {
      method: "POST",
      data: {
        reason: reason ?? "",
      },
    }
  );
}

export async function createSeason(data: {
  title: string;
  description?: string;
  format: "round_robin" | "swiss";
  game_types: ("signal" | "memory" | "shift")[];
  difficulty?: "easy" | "medium" | "hard";
  min_players: number;
  max_players: number;
  starts_at: string;
  ends_at: string;
  entry_fee?: string;
  reward_pool?: string;
  matches_per_day?: number;
  duration_seconds: number;
  fixture_timezone?: string;
  allow_direct_challenges?: boolean;
  one_match_per_opponent?: boolean;
}): Promise<HeadToHeadSeason> {
  return apiRequest<HeadToHeadSeason>(
    "api/challenges/seasons/",
    {
      method: "POST",
      data,
    }
  );
}