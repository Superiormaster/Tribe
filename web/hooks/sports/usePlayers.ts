"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { Player } from "@/utils/sports/types/sports";

interface UsePlayersOptions {
  enabled?: boolean;
  pageSize?: number;
  search?: string;
  year?: string | number;
  team?: number | string;
  competition?: number | string;
}

interface UsePlayersReturn {
  players: Player[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  loadMore: () => Promise<void>;
  refetch: () => Promise<void>;
}

interface PaginatedPlayersResponse {
  count?: number;
  next?: string | null;
  previous?: string | null;
  total_pages?: number;
  current_page?: number;
  page_size?: number;
  results?: Player[];
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/+$/, "");
const DEFAULT_PAGE_SIZE = 20;

export function usePlayers({
  enabled = true,
  pageSize = DEFAULT_PAGE_SIZE,
  search = "",
  year = "",
  team = "",
  competition = "",
}: UsePlayersOptions = {}): UsePlayersReturn {
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageRef = useRef(1);
  const hasMoreRef = useRef(true);
  const loadingMoreRef = useRef(false);
  const requestIdRef = useRef(0);

  const fetchPage = useCallback(
    async (page: number, append: boolean) => {
      if (!enabled) return;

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
        
        if (search.trim()) {
          params.set("search", search.trim());
        }
        
        if (String(year).trim()) {
          params.set("year", String(year).trim());
        }
        
        if (String(team).trim()) {
          params.set("team", String(team).trim());
        }
        
        if (String(competition).trim()) {
          params.set(
            "competition",
            String(competition).trim(),
          );
        }

        const response = await fetch(
          `${API_URL}api/sports/players/?${params.toString()}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            credentials: "include",
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch players (${response.status})`
          );
        }

        const data: PaginatedPlayersResponse =
          await response.json();

        if (requestId !== requestIdRef.current) {
          return;
        }

        const pagePlayers = Array.isArray(data.results)
          ? data.results
          : [];
        
        console.log("players list", data)

        const nextPageExists = Boolean(data.next);

        hasMoreRef.current = nextPageExists;
        setHasMore(nextPageExists);

        if (append) {
          setPlayers((current) => {
            const existingIds = new Set(
              current.map((player) => String(player.id))
            );

            const uniqueNewPlayers = pagePlayers.filter(
              (player) =>
                !existingIds.has(String(player.id))
            );

            return [...current, ...uniqueNewPlayers];
          });

          pageRef.current = page;
        } else {
          setPlayers(pagePlayers);
          pageRef.current = 1;
        }
      } catch (err) {
        if (requestId !== requestIdRef.current) {
          return;
        }

        const message =
          err instanceof Error
            ? err.message
            : "Failed to load players.";

        setError(message);

        if (!append) {
          setPlayers([]);
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
          loadingMoreRef.current = false;
        }
      }
    },
    [
      enabled,
      pageSize,
      search,
      year,
      team,
      competition,
    ]
  );

  const refetch = useCallback(async () => {
    if (!enabled) return;

    hasMoreRef.current = true;
    setHasMore(true);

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

  useEffect(() => {
    if (!enabled) return;

    void refetch();

    return () => {
      requestIdRef.current += 1;
    };
  }, [enabled, refetch]);

  return {
    players,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    refetch,
  };
}