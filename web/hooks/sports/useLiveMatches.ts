"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { Match } from "@/utils/sports/types/sports";
import { LIVE_MATCH_REFRESH_INTERVAL } from "@/utils/sports/constants/sports";

interface UseLiveMatchesOptions {
  enabled?: boolean;
  autoRefresh?: boolean;
  refreshInterval?: number;
  pageSize?: number;
}

interface UseLiveMatchesReturn {
  matches: Match[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  loadMore: () => Promise<void>;
  refetch: () => Promise<void>;
}

interface PaginatedMatchesResponse {
  count?: number;
  next?: string | null;
  previous?: string | null;
  total_pages?: number;
  current_page?: number;
  page_size?: number;
  results?: Match[];
  matches?: Match[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

const DEFAULT_PAGE_SIZE = 20;

export function useLiveMatches({
  enabled = true,
  autoRefresh = true,
  refreshInterval = LIVE_MATCH_REFRESH_INTERVAL,
  pageSize = DEFAULT_PAGE_SIZE,
}: UseLiveMatchesOptions = {}): UseLiveMatchesReturn {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageRef = useRef(1);
  const hasMoreRef = useRef(true);
  const loadingMoreRef = useRef(false);
  const requestIdRef = useRef(0);

  const getResults = (
    data: PaginatedMatchesResponse | Match[]
  ): Match[] => {
    if (Array.isArray(data)) {
      return data;
    }

    if (Array.isArray(data.results)) {
      return data.results;
    }

    if (Array.isArray(data.matches)) {
      return data.matches;
    }

    return [];
  };

  const fetchPage = useCallback(
    async (page: number, append: boolean) => {
      if (!enabled) {
        return;
      }

      const requestId = ++requestIdRef.current;

      if (append) {
        if (loadingMoreRef.current || !hasMoreRef.current) {
          return;
        }

        loadingMoreRef.current = true;
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      setError(null);

      try {
        const response = await fetch(
          `${API_URL}api/sports/matches/live/?page=${page}&page_size=${pageSize}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch live matches (${response.status})`
          );
        }

        const data: PaginatedMatchesResponse | Match[] =
          await response.json();

        // Ignore stale responses if a newer request has started.
        if (requestId !== requestIdRef.current) {
          return;
        }

        const pageMatches = getResults(data);

        const nextPageExists = Array.isArray(data)
          ? false
          : Boolean(data.next);

        hasMoreRef.current = nextPageExists;
        setHasMore(nextPageExists);

        if (append) {
          setMatches((current) => {
            const existingIds = new Set(
              current.map((match) => String(match.id))
            );

            const uniqueNewMatches = pageMatches.filter(
              (match) => !existingIds.has(String(match.id))
            );

            return [...current, ...uniqueNewMatches];
          });

          pageRef.current = page;
        } else {
          setMatches(pageMatches);
          pageRef.current = 1;
        }
      } catch (err) {
        if (requestId !== requestIdRef.current) {
          return;
        }

        const message =
          err instanceof Error
            ? err.message
            : "Failed to load live matches.";

        setError(message);

        if (!append) {
          setMatches([]);
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
          loadingMoreRef.current = false;
        }
      }
    },
    [enabled, pageSize]
  );

  const refetch = useCallback(async () => {
    if (!enabled) {
      return;
    }

    // Refresh only the first page.
    // Existing later pages remain available.
    await fetchPage(1, false);
  }, [enabled, fetchPage]);

  const loadMore = useCallback(async () => {
    if (!enabled || !hasMoreRef.current || loadingMoreRef.current) {
      return;
    }

    await fetchPage(pageRef.current + 1, true);
  }, [enabled, fetchPage]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    void refetch();

    if (!autoRefresh) {
      return;
    }

    const interval = setInterval(() => {
      void refetch();
    }, refreshInterval);

    return () => {
      clearInterval(interval);
      requestIdRef.current += 1;
    };
  }, [
    enabled,
    autoRefresh,
    refreshInterval,
    refetch,
  ]);

  return {
    matches,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    refetch,
  };
}