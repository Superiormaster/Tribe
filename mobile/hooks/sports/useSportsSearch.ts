import {
  useCallback,
  useEffect,
  useState,
} from "react";

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

export type SportsSearchType =
  | "all"
  | "teams"
  | "competitions"
  | "matches"
  | "players"
  | "news";

interface SportsSearchResults {
  teams: any[];
  competitions: any[];
  matches: any[];
  players: any[];
  news: any[];
}

interface SportsSearchCounts {
  teams: number;
  competitions: number;
  matches: number;
  players: number;
  news: number;
}

export interface CategoryPagination {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
  next_page: number | null;
  previous_page: number | null;
}

interface SportsSearchPagination {
  teams: CategoryPagination;
  competitions: CategoryPagination;
  matches: CategoryPagination;
  players: CategoryPagination;
  news: CategoryPagination;
}

interface SportsSearchResponse {
  query: string;
  type: SportsSearchType;
  total: number;
  counts: SportsSearchCounts;
  results: SportsSearchResults;
  pagination: SportsSearchPagination;
}

const emptyResults: SportsSearchResults = {
  teams: [],
  competitions: [],
  matches: [],
  players: [],
  news: [],
};

const emptyCounts: SportsSearchCounts = {
  teams: 0,
  competitions: 0,
  matches: 0,
  players: 0,
  news: 0,
};

const emptyPage: CategoryPagination = {
  count: 0,
  page: 1,
  page_size: 8,
  total_pages: 0,
  has_next: false,
  has_previous: false,
  next_page: null,
  previous_page: null,
};

const emptyPagination: SportsSearchPagination = {
  teams: emptyPage,
  competitions: emptyPage,
  matches: emptyPage,
  players: emptyPage,
  news: emptyPage,
};

export function useSportsSearch(
  query: string,
  type: SportsSearchType = "all",
  enabled = true,
  page = 1,
  limit = 8
) {
  const [data, setData] =
    useState<SportsSearchResponse | null>(null);
  
  const [loading, setLoading] = useState(false);
  
  const [error, setError] =
    useState<string | null>(null);
  
  const search = useCallback(
    async (signal?: AbortSignal) => {
      const trimmedQuery = query.trim();
    
      if (!enabled || !trimmedQuery) {
        setData(null);
        setLoading(false);
        setError(null);
        return;
      }
    
      try {
        setLoading(true);
        setError(null);
    
        const params = new URLSearchParams({
          q: trimmedQuery,
          type,
          page: String(page),
          limit: String(limit),
        });
    
        const response = await fetch(
          `${API_URL}/api/sports/search/?${params.toString()}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            signal,
          }
        );
    
        if (!response.ok) {
          throw new Error(
            `Search failed (${response.status})`
          );
        }
    
        const result = await response.json();
        console.log(
          "[SPORTS SEARCH FULL RESPONSE]",
          JSON.stringify(result, null, 2)
        );
    
        const rawResults =
          result.results ?? result;
    
        const normalizedResults: SportsSearchResults = {
          teams: rawResults.teams ?? [],
          competitions:
            rawResults.competitions ?? [],
          matches: rawResults.matches ?? [],
          players: rawResults.players ?? [],
          news: rawResults.news ?? [],
        };
    
        const normalizedCounts: SportsSearchCounts = {
          teams:
            result.counts?.teams ??
            normalizedResults.teams.length,
    
          competitions:
            result.counts?.competitions ??
            normalizedResults.competitions.length,
    
          matches:
            result.counts?.matches ??
            normalizedResults.matches.length,
    
          players:
            result.counts?.players ??
            normalizedResults.players.length,
    
          news:
            result.counts?.news ??
            normalizedResults.news.length,
        };
    
        const normalizedPagination: SportsSearchPagination = {
          teams: {
            ...emptyPage,
            ...result.pagination?.teams,
          },
    
          competitions: {
            ...emptyPage,
            ...result.pagination?.competitions,
          },
    
          matches: {
            ...emptyPage,
            ...result.pagination?.matches,
          },
    
          players: {
            ...emptyPage,
            ...result.pagination?.players,
          },
    
          news: {
            ...emptyPage,
            ...result.pagination?.news,
          },
        };
    
        const normalizedData: SportsSearchResponse = {
          query: result.query ?? trimmedQuery,
          type: result.type ?? type,
    
          total:
            result.total ??
            Object.values(normalizedCounts).reduce(
              (sum, count) => sum + count,
              0
            ),
    
          counts: normalizedCounts,
          results: normalizedResults,
    
          // Preserve Django pagination metadata.
          pagination: normalizedPagination,
        };
    
        setData(normalizedData);
    
      } catch (err) {
        if (
          err instanceof Error &&
          err.name === "AbortError"
        ) {
          return;
        }
    
        setError(
          err instanceof Error
            ? err.message
            : "Unable to search sports."
        );
    
        setData(null);
    
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [query, type, enabled, page, limit]
  
  );
  
  useEffect(() => {
    const controller = new AbortController();

    void search(controller.signal);

    return () => {
      controller.abort();
    };
  
  }, [search]);
  
  const refetch = useCallback(() => {
    return search();
  }, [search]);
  
  return {
    data,
    results: data?.results ?? emptyResults,
    pagination:
    data?.pagination ?? emptyPagination,
    counts: data?.counts ?? emptyCounts,
    total: data?.total ?? 0,
    loading,
    error,
    refetch,
  };
}