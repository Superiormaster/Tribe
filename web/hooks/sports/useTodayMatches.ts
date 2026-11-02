"use client";

import { useCallback, useEffect, useState } from "react";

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
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

export function useTodayMatches(): UseTodayMatchesReturn {
  const [matches, setMatches] = useState<Match[]>([]);
  const [date, setDate] = useState<string | null>(null);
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
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error(
          `Failed to fetch today's fixtures (${response.status})`
        );
      }

      const data = await response.json();

      setMatches(data.results ?? []);
      setDate(data.date ?? null);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load today's fixtures."
      );

      setMatches([]);
      setDate(null);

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
    loading,
    error,
    refetch: fetchTodayMatches,
  };
}