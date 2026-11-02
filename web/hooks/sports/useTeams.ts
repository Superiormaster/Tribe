"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { Team } from "@/utils/sports/types/sports";

interface UseTeamsOptions {
  enabled?: boolean;
  search?: string;
}

interface UseTeamsReturn {
  teams: Team[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  loadMore: () => Promise<void>;
  refetch: () => Promise<void>;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

export function useTeams({
  enabled = true,
  search = "",
}: UseTeamsOptions = {}): UseTeamsReturn {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageRef = useRef(1);
  const hasMoreRef = useRef(true);
  const loadingRef = useRef(false);

  const normalizedSearch = search.trim();

  const fetchPage = useCallback(
    async (page: number, reset = false) => {
      if (!enabled || loadingRef.current) {
        return;
      }

      if (!reset && !hasMoreRef.current) {
        return;
      }

      loadingRef.current = true;

      if (reset) {
        setLoading(true);
        setError(null);

        pageRef.current = 1;
        hasMoreRef.current = true;

        setHasMore(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const params = new URLSearchParams({
          page: String(page),
          page_size: "20",
        });

        if (normalizedSearch) {
          params.set("search", normalizedSearch);
        }

        const response = await fetch(
          `${API_URL}api/sports/teams/?${params.toString()}`,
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
            `Failed to fetch teams (${response.status})`
          );
        }

        const result = await response.json();

        const items = Array.isArray(result.results)
          ? result.results
          : [];

        const moreAvailable = Boolean(result.next);

        setTeams((current) => {
          if (reset) {
            return items;
          }

          const existingIds = new Set(
            current.map((team) => team.id)
          );

          const newItems = items.filter(
            (team: Team) => !existingIds.has(team.id)
          );

          return [...current, ...newItems];
        });

        pageRef.current = page;
        hasMoreRef.current = moreAvailable;

        setHasMore(moreAvailable);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load teams.";

        setError(message);
      } finally {
        loadingRef.current = false;
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [enabled, normalizedSearch]
  );

  const refetch = useCallback(async () => {
    if (!enabled || loadingRef.current) {
      return;
    }

    await fetchPage(1, true);
  }, [enabled, fetchPage]);

  const loadMore = useCallback(async () => {
    if (
      loadingRef.current ||
      !hasMoreRef.current
    ) {
      return;
    }

    await fetchPage(pageRef.current + 1);
  }, [fetchPage]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    void refetch();
  }, [enabled, normalizedSearch, refetch]);

  return {
    teams,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    refetch,
  };
}