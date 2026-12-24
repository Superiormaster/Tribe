// src/lib/sports/api.ts

import type {
  Competition,
  CompetitionPageData,
  Match,
  MatchPageData,
  SportsNews,
  StandingRow,
  TeamDetails,
  TeamPageData,
  Player,
  PlayerStats,
} from "@/utils/sports/types/sports";
import {
  getAnonymousViewerId
} from "@/lib/sports/viewer";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

const SPORTS_API_BASE = `${API_URL}/api/sports`;

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | undefined>;
}

async function request<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { params, ...fetchOptions } = options;

  const searchParams = new URLSearchParams();

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.set(key, String(value));
      }
    });
  }

  const query = searchParams.toString();

  const url =
    `${SPORTS_API_BASE}${endpoint}` +
    (query ? `?${query}` : "");

  console.log(
    "[SPORTS API REQUEST]",
    {
      method: fetchOptions.method || "GET",
      url,
      params,
    }
  );

  const response = await fetch(url, {
    ...fetchOptions,
    headers: {
      Accept: "application/json",
      ...fetchOptions.headers,
    },
  });

  let responseData: unknown = null;

  try {
    responseData = await response.json();
  } catch {
    responseData = null;
  }

  console.log(
    "[SPORTS API RESPONSE]",
    {
      method: fetchOptions.method || "GET",
      url,
      status: response.status,
      ok: response.ok,
      data: responseData,
    }
  );

  if (!response.ok) {
    let message = `Sports API request failed (${response.status})`;

    if (
      typeof responseData === "object" &&
      responseData !== null
    ) {
      const errorData = responseData as {
        detail?: unknown;
        message?: unknown;
      };

      if (typeof errorData.detail === "string") {
        message = errorData.detail;
      } else if (typeof errorData.message === "string") {
        message = errorData.message;
      }
    }

    throw new Error(message);
  }

  return responseData as T;
}

export const sportsApi = {
  get: <T = unknown>(
    endpoint: string,
    options: RequestOptions = {}
  ) => {
    return request<T>(endpoint, {
      method: "GET",
      ...options,
    });
  },

  post: <T = unknown>(
    endpoint: string,
    body?: unknown,
    options: RequestOptions = {}
  ) => {
    return request<T>(endpoint, {
      method: "POST",
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      body:
        body !== undefined
          ? JSON.stringify(body)
          : undefined,
    });
  },
};

export async function getMatches(params?: {
  date?: string;
  competition?: string;
  team?: string;
  status?: string;
}): Promise<Match[]> {
  const data = await request<Match[] | { matches: Match[] }>(
    "/fixtures/",
    {
      params,
      cache: "no-store",
    }
  );

  return Array.isArray(data)
    ? data
    : data.matches ?? [];
}

export async function getLiveMatches(): Promise<Match[]> {
  const data = await request<Match[] | { matches: Match[] }>(
    "/matches/live/",
    {
      cache: "no-store",
    }
  );

  return Array.isArray(data) ? data : data.matches ?? [];
}

export async function getMatch(
  matchId: string
): Promise<MatchPageData> {
  return request<MatchPageData>(
    `/matches/${matchId}/`,
    {
      cache: "no-store",
    }
  );
}

export async function getTeam(
  teamId: string
): Promise<TeamPageData> {
  return request<TeamPageData>(
    `/teams/${teamId}/`,
    {
      cache: "no-store",
    }
  );
}

export async function getPlayers(): Promise<Player[]> {
  const data = await request<
    Player[] |
    {
      players?: Player[];
      results?: Player[];
    }
  >(
    "/players/",
    {
      cache: "no-store",
    }
  );

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data.players)) {
    return data.players;
  }

  if (Array.isArray(data.results)) {
    return data.results;
  }

  return [];
}

export async function getTeamMatches(
  teamId: string,
  params?: {
    status?: string;
    date?: string;
  }
): Promise<Match[]> {
  const data = await request<Match[] | { matches: Match[] }>(
    `/teams/${teamId}/matches/`,
    {
      params,
      cache: "no-store",
    }
  );

  return Array.isArray(data) ? data : data.matches ?? [];
}

export async function getTeamPlayers(
  teamId: string
): Promise<NonNullable<TeamDetails["players"]>> {
  const data = await request<
    NonNullable<TeamDetails["players"]> |
    { players?: NonNullable<TeamDetails["players"]> }
  >(`/teams/${teamId}/players/`, {
    cache: "no-store",
  });

  return Array.isArray(data)
    ? data
    : data.players ?? [];
}

export async function getCompetitions(): Promise<Competition[]> {
  const data = await request<
    Competition[] | { competitions: Competition[] }
  >("/competitions/", {
    cache: "no-store",
  });

  return Array.isArray(data)
    ? data
    : data.competitions ?? [];
}

export async function getCompetition(
  competitionId: string
): Promise<CompetitionPageData> {
  return request<CompetitionPageData>(
    `/competitions/${competitionId}/`,
    {
      cache: "no-store",
    }
  );
}

export async function getCompetitionMatches(
  competitionId: string,
  params?: {
    date?: string;
    status?: string;
    season?: string;
  }
): Promise<Match[]> {
  const data = await request<
    Match[] | { matches: Match[] }
  >(
    `/competitions/${competitionId}/matches/`,
    {
      params,
      cache: "no-store",
    }
  );

  return Array.isArray(data)
    ? data
    : data.matches ?? [];
}

export async function getStandings(
  competitionId: string,
  season?: string
): Promise<StandingRow[]> {
  const data = await request<
    StandingRow[] | {
      standings: StandingRow[];
    }
  >(
    `/competitions/${competitionId}/standings/`,
    {
      params: {
        season,
      },
      cache: "no-store",
    }
  );

  return Array.isArray(data)
    ? data
    : data.standings ?? [];
}

export async function getSportsNews(params?: {
  competition?: string;
  team?: string;
  limit?: number;
}): Promise<SportsNews[]> {
  const data = await request<
    | SportsNews[]
    | {
        news?: SportsNews[];
        results?: SportsNews[];
      }
  >("/news/", {
    params,
    cache: "no-store",
  });

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data.news)) {
    return data.news;
  }

  if (Array.isArray(data.results)) {
    return data.results;
  }

  return [];
}

export async function getSportsDashboard(): Promise<{
  liveMatches: Match[];
  upcomingMatches: Match[];
  recentResults: Match[];
  news: SportsNews[];
  popularCompetitions: Competition[];
}> {
  return request(
    "/dashboard/",
    {
      cache: "no-store",
    }
  );
}

export async function startGlobalLiveMonitor(): Promise<void> {
  const viewerId = getAnonymousViewerId();

  await sportsApi.post(
    "/matches/live/monitor/",
    undefined,
    {
      headers: {
        "X-Viewer-ID": viewerId,
      },
    }
  );
}

export async function heartbeatGlobalLiveMonitor(): Promise<void> {
  const viewerId = getAnonymousViewerId();

  await sportsApi.post(
    "/matches/live/heartbeat/",
    undefined,
    {
      headers: {
        "X-Viewer-ID": viewerId,
      },
    }
  );
}

export async function stopGlobalLiveMonitor(): Promise<void> {
  const viewerId = getAnonymousViewerId();

  await sportsApi.post(
    "/matches/live/stop/",
    undefined,
    {
      headers: {
        "X-Viewer-ID": viewerId,
      },
    }
  );
}

export async function getMatchEvents(
  matchId: string | number
) {
  return request<{
    count: number;
    results: Match["events"];
  }>(
    `/matches/${matchId}/events/`,
    {
      cache: "no-store",
    }
  );
}

export async function getMatchStatistics(
  matchId: string | number
) {
  return request<{
    count: number;
    results: any[];
  }>(
    `/matches/${matchId}/stats/`,
    {
      cache: "no-store",
    }
  );
}

export async function getMatchLineups(
  matchId: string | number
) {
  return request<{
    count: number;
    results: Match["lineups"];
  }>(
    `/matches/${matchId}/lineups/`,
    {
      cache: "no-store",
    }
  );
}

export type MatchDetailCategory =
  | "events"
  | "statistics"
  | "lineups";

function getDetailEndpoint(
  matchId: string | number,
  category: MatchDetailCategory
) {
  return `/matches/${matchId}/details/${category}/monitor/`;
}

export async function registerMatchDetailViewer(
  matchId: string | number,
  category: MatchDetailCategory
) {
  console.log("[MATCH MONITOR] Starting registration", {
    matchId,
    category,
    viewerId: getAnonymousViewerId(),
  });

  try {
    const response = await sportsApi.post(
      getDetailEndpoint(matchId, category),
      { action: "register" },
      {
        headers: {
          "X-Viewer-ID": getAnonymousViewerId(),
        },
      }
    );

    console.log(
      "[MATCH MONITOR] Registration successful",
      response
    );

    return response;

  } catch (error) {
    console.error(
      "[MATCH MONITOR] Registration failed",
      error
    );

    throw error;
  }
}

export async function heartbeatMatchDetailViewer(
  matchId: string | number,
  category: MatchDetailCategory
) {
  return sportsApi.post(
    getDetailEndpoint(matchId, category),
    { action: "heartbeat" },
    {
      headers: {
        "X-Viewer-ID": getAnonymousViewerId(),
      },
    }
  );
}

export async function stopMatchDetailViewer(
  matchId: string | number,
  category: MatchDetailCategory
) {
  return sportsApi.post(
    getDetailEndpoint(matchId, category),
    { action: "stop" },
    {
      headers: {
        "X-Viewer-ID": getAnonymousViewerId(),
      },
    }
  );
}