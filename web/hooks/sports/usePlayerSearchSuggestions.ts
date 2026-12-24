"use client";

import {
  useEffect,
  useState,
} from "react";

import type {
  PlayerSearchSuggestions,
} from "@/utils/sports/types/playerSearch";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

const EMPTY_SUGGESTIONS: PlayerSearchSuggestions = {
  query: "",
  players: [],
  teams: [],
  competitions: [],
  years: [],
  popular_competitions: [],
};

export function usePlayerSearchSuggestions(
  query: string,
  enabled: boolean,
) {
  const [suggestions, setSuggestions] =
    useState<PlayerSearchSuggestions>(
      EMPTY_SUGGESTIONS,
    );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();

        if (query.trim()) {
          params.set("q", query.trim());
        }

        const response = await fetch(
          `${API_URL}api/sports/players/search-suggestions/?${params.toString()}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error(
            `Failed to load suggestions (${response.status})`,
          );
        }

        const data: PlayerSearchSuggestions =
          await response.json();

        setSuggestions(data);
      } catch (err) {
        if (
          err instanceof Error &&
          err.name === "AbortError"
        ) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load search suggestions.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, enabled]);

  return {
    suggestions,
    loading,
    error,
  };
}