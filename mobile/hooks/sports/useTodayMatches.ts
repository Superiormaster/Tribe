import {
  useCallback,
  useEffect,
  useState,
} from "react";

import type { Match } from "@/utils/sports/types/sports";

interface UseTodayMatchesReturn {
  matches: Match[];
  date: string | null;
  fallback: boolean;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

export function useTodayMatches(): UseTodayMatchesReturn {
  const [matches, setMatches] = useState<Match[]>([]);
  const [date, setDate] = useState<string | null>(null);
  const [fallback, setFallback] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTodayMatches = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${API_URL}/api/sports/matches/today/`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Failed to fetch today's fixtures (${response.status})`
        );
      }

      const result = await response.json();

      setMatches(result.results ?? []);
      setDate(result.date ?? null);
      setFallback(result.fallback === true);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load today's fixtures."
      );

      setMatches([]);
      setDate(null);
      setFallback(false);

    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTodayMatches();
  }, [fetchTodayMatches]);

  return {
    matches,
    date,
    fallback,
    loading,
    error,
    refetch: fetchTodayMatches,
  };
}