import {
  useCallback,
  useEffect,
  useState,
} from "react";

import type {
  StandingRow,
} from "@/utils/sports/types/sports";

interface TeamStandingResponse {
  team: string | number;
  competition: string | number;
  competition_name: string;
  season: string | number;
  standing: StandingRow;
}

interface UseTeamStandingsOptions {
  teamId?: string;
  enabled?: boolean;
}

interface UseTeamStandingsReturn {
  standing: StandingRow | null;
  competitionName: string | null;
  season: string | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

export function useTeamStandings({
  teamId,
  enabled = true,
}: UseTeamStandingsOptions): UseTeamStandingsReturn {
  const [standing, setStanding] =
    useState<StandingRow | null>(null);

  const [competitionName, setCompetitionName] =
    useState<string | null>(null);

  const [season, setSeason] =
    useState<string | null>(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const fetchStanding = useCallback(async () => {
    if (!teamId || !enabled) {
      setStanding(null);
      setCompetitionName(null);
      setSeason(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${API_URL}/api/sports/teams/${teamId}/standings/`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        const body = await response.text();

        throw new Error(
          `Failed to fetch team standing (${response.status}): ${body}`
        );
      }

      const data: TeamStandingResponse =
        await response.json();

      console.log("team stats", data);

      setStanding(data.standing ?? null);

      setCompetitionName(
        data.competition_name ?? null
      );

      setSeason(
        data.season !== undefined &&
          data.season !== null
          ? String(data.season)
          : null
      );

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load team standing."
      );

      setStanding(null);
      setCompetitionName(null);
      setSeason(null);

    } finally {
      setLoading(false);
    }
  }, [teamId, enabled]);

  useEffect(() => {
    void fetchStanding();
  }, [fetchStanding]);

  return {
    standing,
    competitionName,
    season,
    loading,
    error,
    refetch: fetchStanding,
  };
}