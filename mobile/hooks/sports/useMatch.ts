"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { getMatch } from "@/lib/sports/api";

export function useMatch(
  matchId: string | number
) {
  const [match, setMatch] =
    useState<any | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const fetchMatch = useCallback(
    async () => {
      if (!matchId) {
        setMatch(null);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const data = await getMatch(matchId);

        const result =
          data?.result ?? data;

        setMatch(result);
      } catch (err) {
        console.error(
          "Failed to load match:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load match"
        );

        setMatch(null);
      } finally {
        setLoading(false);
      }
    },
    [matchId]
  );

  useEffect(() => {
    fetchMatch();
  }, [fetchMatch]);

  return {
    match,
    loading,
    error,
    refetch: fetchMatch,
  };
}