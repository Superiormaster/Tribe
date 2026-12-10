"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { Match } from "@/utils/sports/types/sports";

type MatchFilter =
  | "all"
  | "live"
  | "upcoming"
  | "finished";

interface UseMatchesOptions {
  date?: string;
  competitionId?: string;
  teamId?: string;
  status?: MatchFilter;
  enabled?: boolean;
}

interface UseMatchesReturn {
  matches: Match[];
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  loadMore: () => Promise<void>;
  refetch: () => Promise<void>;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

interface ApiResponse {
  results?: Match[];
  matches?: Match[];
  next?: string | null;
  count?: number;
  total_pages?: number;
  current_page?: number;
}

export function useMatches({
  date,
  competitionId,
  teamId,
  status = "all",
  enabled = true,
}: UseMatchesOptions = {}): UseMatchesReturn {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const pageRef = useRef(1);
  const loadingMoreRef = useRef(false);
  const requestIdRef = useRef(0);

  const fetchPage = useCallback(
    async (
      page: number,
      append: boolean
    ) => {
      if (!enabled) {
        setMatches([]);
        setLoading(false);
        setLoadingMore(false);
        setHasMore(false);
        setError(null);
        return;
      }

      if (append && loadingMoreRef.current) {
        return;
      }

      if (append) {
        loadingMoreRef.current = true;
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError(null);
      }

      const requestId = ++requestIdRef.current;

      try {
        const params = new URLSearchParams();

        if (date) {
          params.set("date", date);
        }

        if (competitionId) {
          params.set("competition", competitionId);
        }

        if (teamId) {
          params.set("team", teamId);
        }

        if (status !== "all") {
          params.set("status", status);
        }

        params.set("page", String(page));
        params.set("page_size", "20");

        const response = await fetch(
          `${API_URL}/api/sports/fixtures/?${params.toString()}`,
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
            `Failed to fetch fixtures (${response.status})`
          );
        }

        const data: ApiResponse =
          await response.json();

        const result =
          data.results ??
          data.matches ??
          [];
        console.log("matches return", result)

        // Ignore an older request if a newer
        // filter request has already started.
        if (requestId !== requestIdRef.current) {
          return;
        }

        setMatches((current) => {
          if (!append) {
            return result;
          }

          // Prevent duplicate matches when
          // pages overlap.
          const existingIds = new Set(
            current.map((match) => match.id)
          );

          const newMatches = result.filter(
            (match) => !existingIds.has(match.id)
          );

          return [...current, ...newMatches];
        });

        pageRef.current = page;

        setHasMore(Boolean(data.next));
      } catch (err) {
        if (requestId === requestIdRef.current) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to load fixtures.";

          setError(message);

          if (!append) {
            setMatches([]);
          }
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }

        if (append) {
          loadingMoreRef.current = false;
        }
      }
    },
    [
      date,
      competitionId,
      teamId,
      status,
      enabled,
    ]
  );

  const refetch = useCallback(async () => {
    pageRef.current = 1;
    loadingMoreRef.current = false;

    await fetchPage(1, false);
  }, [fetchPage]);

  const loadMore = useCallback(async () => {
    if (
      !enabled ||
      !hasMore ||
      loading ||
      loadingMoreRef.current
    ) {
      return;
    }

    await fetchPage(pageRef.current + 1, true);
  }, [
    enabled,
    hasMore,
    loading,
    fetchPage,
  ]);

  useEffect(() => {
    pageRef.current = 1;
    loadingMoreRef.current = false;

    setMatches([]);
    setHasMore(false);

    fetchPage(1, false);
  }, [fetchPage]);

  return {
    matches,
    loading,
    loadingMore,
    error,
    hasMore,
    loadMore,
    refetch,
  };
}