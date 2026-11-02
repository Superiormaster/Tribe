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
import { getAnonymousViewerId } from "./viewer";

const API_URL = process.env.EXPO_PUBLIC_API_URL || "";

const SPORTS_API_BASE = `${API_URL}api/sports`;

interface RequestOptions {
method?: string;
headers?: Record<string, string>;
params?: Record<string, string | number | undefined>;
body?: BodyInit | null;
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
(query ? "?${query}" : "");

const response = await fetch(url, {
...fetchOptions,
headers: {
Accept: "application/json",
...fetchOptions.headers,
},
});

if (!response.ok) {
let message = "Sports API request failed (${response.status})";

try {
  const errorData = await response.json();

  if (typeof errorData?.detail === "string") {
    message = errorData.detail;
  } else if (typeof errorData?.message === "string") {
    message = errorData.message;
  }
} catch {
  // Keep the default error message.
}

throw new Error(message);

}

return response.json();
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
"/matches/",
{
params,
}
);

return Array.isArray(data) ? data : data.matches ?? [];
}

export async function getLiveMatches(): Promise<Match[]> {
const data = await request<Match[] | { matches: Match[] }>(
"/matches/live/",
);

return Array.isArray(data) ? data : data.matches ?? [];
}

export async function getMatch(
matchId: string
): Promise<MatchPageData> {
return request<MatchPageData>(
"/matches/${matchId}/"
);
}

export async function getTeam(
teamId: string
): Promise<TeamPageData> {
return request<TeamPageData>(
"/teams/${teamId}/"
);
}

export async function getTeamMatches(
teamId: string,
params?: {
status?: string;
date?: string;
}
): Promise<Match[]> {
const data = await request<Match[] | { matches: Match[] }>(
"/teams/${teamId}/matches/",
{
params,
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

«("/teams/${teamId}/players/");»

return Array.isArray(data)
? data
: data.players ?? [];
}

export async function getCompetitions(): Promise<Competition[]> {
const data = await request<
Competition[] | { competitions: Competition[] }

«("/competitions/");»

return Array.isArray(data)
? data
: data.competitions ?? [];
}

export async function getCompetition(
competitionId: string
): Promise<CompetitionPageData> {
return request<CompetitionPageData>(
"/competitions/${competitionId}/"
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

(
"/competitions/${competitionId}/matches/",
{
params,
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

(
"/competitions/${competitionId}/standings/",
{
params: {
season,
},
}
);

return Array.isArray(data)
? data
: data.standings ?? [];
}

export async function getTopScorers(params?: {
  competition?: string;
  season?: string;
  limit?: number;
}): Promise<PlayerStats[]> {
  const data = await request<
    PlayerStats[] | {
      top_scorers: PlayerStats[];
      scorers?: PlayerStats[];
    }
  >(
    "/top-scorers/",
    {
      params,
      cache: "no-store",
    }
  );

  if (Array.isArray(data)) {
    return data;
  }

  return data.top_scorers ?? data.scorers ?? [];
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

export async function getPlayers(): Promise<Player[]> {
  const response = await fetch(
    `${API_URL}api/sports/players/`,
    {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch players (${response.status})`
    );
  }

  const result = await response.json();

  if (Array.isArray(result)) {
    return result;
  }

  if (Array.isArray(result?.players)) {
    return result.players;
  }

  if (Array.isArray(result?.results)) {
    return result.results;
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
"/dashboard/"
);
}

export async function startLiveMonitor(
  matchId: string | number
): Promise<void> {
  const viewerId = getAnonymousViewerId();

  await sportsApi.post(
    `/matches/${matchId}/live/monitor/`,
    undefined,
    {
      headers: {
        "X-Viewer-ID": viewerId,
      },
    }
  );
}

export async function heartbeatLiveMonitor(
  matchId: string | number
): Promise<void> {
  const viewerId = getAnonymousViewerId();

  await sportsApi.post(
    `/matches/${matchId}/live/heartbeat/`,
    undefined,
    {
      headers: {
        "X-Viewer-ID": viewerId,
      },
    }
  );
}