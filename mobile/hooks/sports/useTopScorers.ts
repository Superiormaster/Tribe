import {
useCallback,
useEffect,
useState,
} from "react";

import type { PlayerStats } from "@/utils/sports/types/sports";

const API_URL =
process.env.EXPO_PUBLIC_API_URL || "";

interface UseTopScorersOptions {
competition?: string;
season?: string;
limit?: number;
enabled?: boolean;
}

interface UseTopScorersReturn {
scorers: PlayerStats[];
loading: boolean;
error: string | null;
refetch: () => Promise<void>;
}

export function useTopScorers({
competition,
season,
limit = 20,
enabled = true,
}: UseTopScorersOptions = {}): UseTopScorersReturn {
const [scorers, setScorers] =
useState<PlayerStats[]>([]);

const [loading, setLoading] =
useState(false);

const [error, setError] =
useState<string | null>(null);

const fetchScorers = useCallback(async () => {
if (!enabled) {
return;
}

setLoading(true);
setError(null);

try {
  const params = new URLSearchParams();

  if (competition) {
    params.set(
      "competition",
      competition
    );
  }

  if (season) {
    params.set("season", season);
  }

  if (limit) {
    params.set("limit", String(limit));
  }

  const query = params.toString();

  const response = await fetch(
    `${API_URL}api/sports/top-scorers/` +
      (query ? `?${query}` : ""),
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch top scorers (${response.status})`
    );
  }

  const result = await response.json();

  const items = Array.isArray(result)
    ? result
    : Array.isArray(result?.top_scorers)
    ? result.top_scorers
    : Array.isArray(result?.scorers)
    ? result.scorers
    : Array.isArray(result?.results)
    ? result.results
    : [];

  setScorers(items);
} catch (err) {
  const message =
    err instanceof Error
      ? err.message
      : "Failed to load top scorers.";

  setError(message);
  setScorers([]);
} finally {
  setLoading(false);
}

}, [
competition,
season,
limit,
enabled,
]);

useEffect(() => {
fetchScorers();
}, [fetchScorers]);

return {
scorers,
loading,
error,
refetch: fetchScorers,
};
}