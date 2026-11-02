"use client";

import { useCallback, useEffect, useState } from "react";

import { getSportsNews } from "@/lib/sports/api";

import type {
  SportsNews,
} from "@/utils/sports/types/sports";

interface UseSportsNewsOptions {
  competition?: string;
  team?: string;
  limit?: number;
  enabled?: boolean;
}

interface UseSportsNewsResult {
  news: SportsNews[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useSportsNews(
  options: UseSportsNewsOptions = {}
): UseSportsNewsResult {
  const {
    competition,
    team,
    limit,
    enabled = true,
  } = options;

  const [news, setNews] = useState<SportsNews[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNews = useCallback(async () => {
    if (!enabled) {
      setNews([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getSportsNews({
        competition,
        team,
        limit,
      });

      setNews(result);
    } catch (err) {
      setNews([]);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to load sports news."
      );
    } finally {
      setLoading(false);
    }
  }, [
    competition,
    team,
    limit,
    enabled,
  ]);

  useEffect(() => {
    loadNews();
  }, [loadNews]);

  return {
    news,
    loading,
    error,
    refetch: loadNews,
  };
}