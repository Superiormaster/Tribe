import {
  useCallback,
  useEffect,
  useState,
} from "react";

interface CompetitionSeason {
  season: number;
  is_current: boolean;
}

interface UseCompetitionSeasonsReturn {
  seasons: CompetitionSeason[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

export function useCompetitionSeasons(
  competitionId?: string
): UseCompetitionSeasonsReturn {
  const [seasons, setSeasons] = useState<CompetitionSeason[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSeasons = useCallback(async () => {
    if (!competitionId) {
      setSeasons([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${API_URL}/api/sports/competitions/${competitionId}/seasons/`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Failed to fetch seasons (${response.status})`
        );
      }

      const data: {
        seasons?: CompetitionSeason[];
      } = await response.json();

      setSeasons(data.seasons ?? []);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load seasons."
      );

      setSeasons([]);
    } finally {
      setLoading(false);
    }
  }, [competitionId]);

  useEffect(() => {
    void fetchSeasons();
  }, [fetchSeasons]);

  return {
    seasons,
    loading,
    error,
    refetch: fetchSeasons,
  };
}