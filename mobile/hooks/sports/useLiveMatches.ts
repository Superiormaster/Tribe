import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { Match } from "@/utils/sports/types/sports";

import {
  LIVE_MATCH_REFRESH_INTERVAL,
} from "@/utils/sports/constants/sports";

import {
  startGlobalLiveMonitor,
  heartbeatGlobalLiveMonitor,
  stopGlobalLiveMonitor,
} from "@/lib/sports/api";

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

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

const DEFAULT_PAGE_SIZE = 20;
const GLOBAL_HEARTBEAT_INTERVAL = 30_000;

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

  // ============================================================
  // FETCH LIVE MATCHES
  // ============================================================

  const fetchPage = useCallback(
    async (page: number, append: boolean) => {
      if (!enabled) {
        return;
      }

      if (append) {
        if (
          loadingMoreRef.current ||
          !hasMoreRef.current
        ) {
          return;
        }

        loadingMoreRef.current = true;
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      const requestId = ++requestIdRef.current;

      setError(null);

      try {
        const params = new URLSearchParams({
          page: String(page),
          page_size: String(pageSize),
        });

        const response = await fetch(
          `${API_URL}/api/sports/matches/live/?${params.toString()}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch live matches (${response.status})`
          );
        }

        const data: PaginatedMatchesResponse | Match[] =
          await response.json();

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
              (match) =>
                !existingIds.has(String(match.id))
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

    await fetchPage(1, false);
  }, [enabled, fetchPage]);

  const loadMore = useCallback(async () => {
    if (
      !enabled ||
      !hasMoreRef.current ||
      loadingMoreRef.current
    ) {
      return;
    }

    await fetchPage(pageRef.current + 1, true);
  }, [enabled, fetchPage]);

  // ============================================================
  // GLOBAL LIVE VIEWER REGISTRATION
  // ============================================================

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let mounted = true;
    let registered = false;

    let heartbeatTimer:
      | ReturnType<typeof setInterval>
      | null = null;

    const registerViewer = async () => {
      try {
        await startGlobalLiveMonitor();

        if (!mounted) {
          await stopGlobalLiveMonitor().catch(
            () => undefined
          );
          return;
        }

        registered = true;

        heartbeatTimer = setInterval(() => {
          void heartbeatGlobalLiveMonitor().catch(
            (error) => {
              console.warn(
                "[LIVE MONITOR] Heartbeat failed:",
                error
              );
            }
          );
        }, GLOBAL_HEARTBEAT_INTERVAL);
      } catch (error) {
        console.warn(
          "[LIVE MONITOR] Registration failed:",
          error
        );
      }
    };

    void registerViewer();

    return () => {
      mounted = false;

      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
      }

      if (registered) {
        void stopGlobalLiveMonitor().catch((error) => {
          console.warn(
            "[LIVE MONITOR] Stop request failed:",
            error
          );
        });
      }
    };
  }, [enabled]);

  // ============================================================
  // LIVE MATCH LIST REFRESH
  // ============================================================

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