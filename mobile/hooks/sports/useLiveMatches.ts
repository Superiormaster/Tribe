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

// ============================================================
// SHARED GLOBAL LIVE MONITOR
// ============================================================

let monitorSubscribers = 0;

let monitorRegistered = false;

let monitorStartPromise: Promise<void> | null = null;

let monitorHeartbeatTimer:
  | ReturnType<typeof setInterval>
  | null = null;

let monitorStopTimer:
  | ReturnType<typeof setTimeout>
  | null = null;

const MONITOR_STOP_DELAY = 2_000;

async function startSharedGlobalMonitor() {
  if (monitorRegistered) {
    return;
  }

  if (!monitorStartPromise) {
    monitorStartPromise = (async () => {
      await startGlobalLiveMonitor();

      monitorRegistered = true;

      if (monitorHeartbeatTimer) {
        clearInterval(monitorHeartbeatTimer);
      }

      monitorHeartbeatTimer = setInterval(() => {
        void heartbeatGlobalLiveMonitor().catch((error) => {
          console.warn(
            "[LIVE MONITOR] Heartbeat failed:",
            error
          );
        });
      }, GLOBAL_HEARTBEAT_INTERVAL);
    })().finally(() => {
      monitorStartPromise = null;
    });
  }

  await monitorStartPromise;
}

async function stopSharedGlobalMonitor() {
  if (monitorStopTimer) {
    clearTimeout(monitorStopTimer);
  }

  monitorStopTimer = setTimeout(async () => {
    monitorStopTimer = null;

    if (monitorSubscribers > 0) {
      return;
    }

    try {
      if (monitorStartPromise) {
        await monitorStartPromise;
      }

      if (monitorSubscribers > 0) {
        return;
      }

      if (monitorHeartbeatTimer) {
        clearInterval(monitorHeartbeatTimer);
        monitorHeartbeatTimer = null;
      }

      if (monitorRegistered) {
        await stopGlobalLiveMonitor();
        monitorRegistered = false;
      }
    } catch (error) {
      console.warn(
        "[LIVE MONITOR] Stop failed:",
        error
      );
    }
  }, MONITOR_STOP_DELAY);
}

function subscribeToGlobalLiveMonitor() {
  monitorSubscribers += 1;

  if (monitorStopTimer) {
    clearTimeout(monitorStopTimer);
    monitorStopTimer = null;
  }

  void startSharedGlobalMonitor().catch((error) => {
    console.warn(
      "[LIVE MONITOR] Registration failed:",
      error
    );
  });

  return () => {
    monitorSubscribers = Math.max(
      0,
      monitorSubscribers - 1
    );

    if (monitorSubscribers === 0) {
      void stopSharedGlobalMonitor();
    }
  };
}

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
  
    const unsubscribe = subscribeToGlobalLiveMonitor();
  
    return () => {
      unsubscribe();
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