import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  Competition,
} from "@/utils/sports/types/sports";

interface UseCompetitionsReturn {
  competitions: Competition[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  loadMore: () => Promise<void>;
  refetch: () => Promise<void>;
}

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

export function useCompetitions(): UseCompetitionsReturn {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageRef = useRef(1);
  const hasMoreRef = useRef(true);
  const loadingRef = useRef(false);

  const fetchPage = useCallback(
    async (page: number, reset = false) => {
      if (loadingRef.current) return;

      if (!reset && !hasMoreRef.current) return;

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
        const response = await fetch(
          `${API_URL}/api/sports/competitions/?page=${page}&page_size=20`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch competitions (${response.status})`
          );
        }

        const result: {
          results?: Competition[];
          next?: string | null;
        } = await response.json();

        const items = Array.isArray(result.results)
          ? result.results
          : [];

        const moreAvailable = Boolean(result.next);

        setCompetitions((current) => {
          if (reset) {
            return items;
          }

          // Prevent duplicate competitions when appending.
          const existingIds = new Set(
            current.map((item) => item.id)
          );

          const newItems = items.filter(
            (item) => !existingIds.has(item.id)
          );

          return [...current, ...newItems];
        });

        pageRef.current = page;
        hasMoreRef.current = moreAvailable;
        setHasMore(moreAvailable);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load competitions.";

        setError(message);
      } finally {
        loadingRef.current = false;
        setLoading(false);
        setLoadingMore(false);
      }
    },
    []
  );

  const refetch = useCallback(async () => {
    if (loadingRef.current) return;

    await fetchPage(1, true);
  }, [fetchPage]);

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
    void refetch();
  }, [refetch]);

  return {
    competitions,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    refetch,
  };
}