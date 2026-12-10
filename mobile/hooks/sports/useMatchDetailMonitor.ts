import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  getMatchEvents,
  getMatchStatistics,
  getMatchLineups,
  registerMatchDetailViewer,
  heartbeatMatchDetailViewer,
  stopMatchDetailViewer,
  type MatchDetailCategory,
} from "@/lib/sports/api";

const HEARTBEAT_INTERVAL = 30_000;
const POLL_INTERVAL = 5_000;

interface MatchDetailResponse {
  count?: number;
  results?: any[];
}

interface UseMatchDetailMonitorOptions {
  matchId: string | number;
  category: MatchDetailCategory | null;
  enabled: boolean;
  liveMonitoring?: boolean;
}

const UNAVAILABLE_MESSAGE =
  "Match details are temporarily unavailable. Please try again shortly.";

export function useMatchDetailMonitor({
  matchId,
  category,
  enabled,
  liveMonitoring = false,
}: UseMatchDetailMonitorOptions) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeRef = useRef(false);
  const requestRef = useRef(0);
  const dataRef = useRef<any[]>([]);

  const fetchSnapshot = useCallback(async () => {
    if (!category || !matchId || !activeRef.current) {
      return;
    }

    const requestId = ++requestRef.current;

    try {
      let response: MatchDetailResponse;

      switch (category) {
        case "events":
          response = await getMatchEvents(matchId);
          break;

        case "statistics":
          response = await getMatchStatistics(matchId);
          break;

        case "lineups":
          response = await getMatchLineups(matchId);
          break;

        default:
          return;
      }

      if (
        !activeRef.current ||
        requestId !== requestRef.current
      ) {
        return;
      }

      const results = Array.isArray(response.results)
        ? response.results
        : [];

      dataRef.current = results;

      setData(results);
      setError(null);
    } catch {
      if (
        !activeRef.current ||
        requestId !== requestRef.current
      ) {
        return;
      }

      if (dataRef.current.length === 0) {
        setError(UNAVAILABLE_MESSAGE);
      }
    }
  }, [category, matchId]);

  useEffect(() => {
    if (!enabled || !category || !matchId) {
      activeRef.current = false;
      dataRef.current = [];

      requestRef.current += 1;

      setLoading(false);
      setError(null);
      setData([]);

      return;
    }

    let disposed = false;
    let registered = false;

    let heartbeatTimer:
      | ReturnType<typeof setInterval>
      | undefined;

    let pollTimer:
      | ReturnType<typeof setInterval>
      | undefined;

    activeRef.current = true;
    dataRef.current = [];

    setData([]);
    setError(null);
    setLoading(true);

    const start = async () => {
      try {
        // Only live popular matches need viewer registration.
        if (liveMonitoring) {
          await registerMatchDetailViewer(
            matchId,
            category
          );

          registered = true;

          if (disposed) {
            await stopMatchDetailViewer(
              matchId,
              category
            ).catch(() => {});

            return;
          }
        }

        // Fetch the initial database/API snapshot.
        await fetchSnapshot();

        if (disposed) return;

        setLoading(false);

        // Finished/upcoming matches stop here.
        if (!liveMonitoring) {
          return;
        }

        heartbeatTimer = setInterval(() => {
          void heartbeatMatchDetailViewer(
            matchId,
            category
          ).catch(() => {});
        }, HEARTBEAT_INTERVAL);

        pollTimer = setInterval(() => {
          void fetchSnapshot();
        }, POLL_INTERVAL);
      } catch {
        if (!disposed) {
          setError(UNAVAILABLE_MESSAGE);
          setLoading(false);
        }
      }
    };

    void start();

    return () => {
      disposed = true;
      activeRef.current = false;

      requestRef.current += 1;

      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
      }

      if (pollTimer) {
        clearInterval(pollTimer);
      }

      if (registered) {
        void stopMatchDetailViewer(
          matchId,
          category
        ).catch(() => {});
      }
    };
  }, [
    enabled,
    category,
    matchId,
    liveMonitoring,
    fetchSnapshot,
  ]);

  return {
    data,
    loading,
    error,
    refresh: fetchSnapshot,
  };
}