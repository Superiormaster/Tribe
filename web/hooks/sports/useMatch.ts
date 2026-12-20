"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { getMatch } from "@/lib/sports/api";
import type { Match } from "@/utils/sports/types/sports";

export function useMatch(matchId: string | number) {
  const [match, setMatch] = useState<Match | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const fetchMatch = useCallback(async () => {
    if (!matchId) {
      setMatch(null);
      setLoading(false);
      return;
    }
  
    try {
      setLoading(true);
      setError(null);
  
      const data = await getMatch(String(matchId));
  
      const matchData = data?.result ?? data?.match ?? null;

      if (!matchData || typeof matchData !== "object") {
        throw new Error(
          "Match data was not found in the API response"
        );
      }
      
      setMatch(matchData);
    } catch (err) {
      console.error("Failed to load match:", err);
  
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load match"
      );
  
      setMatch(null);
    } finally {
      setLoading(false);
    }
  }, [matchId]);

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