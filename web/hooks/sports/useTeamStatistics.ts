"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

export interface TeamStatistics {
  played: number;
  wins: number;
  draws: number;
  losses: number;

  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;

  clean_sheets: number;
  failed_to_score: number;
  win_rate: number;

  shots_total?: number;
  shots_on_target?: number;
  shots_off_target?: number;
  shots_blocked?: number;
  shots_inside_box?: number;
  shots_outside_box?: number;

  big_chances?: number;
  big_chances_missed?: number;

  passes_total?: number;
  passes_accurate?: number;
  key_passes?: number;

  crosses?: number;
  crosses_accurate?: number;

  tackles?: number;
  interceptions?: number;
  clearances?: number;
  blocked_shots?: number;

  fouls?: number;
  yellow_cards?: number;
  red_cards?: number;
  offsides?: number;
  corners?: number;
  free_kicks?: number;

  penalties?: number;
  penalties_scored?: number;

  goalkeeper_saves?: number;
  goals_conceded?: number;
  expected_goals?: number;

  average_possession?: number;
  average_pass_accuracy?: number;

  [key: string]: number | undefined;
}

export interface TeamStatisticsResponse {
  team: {
    id: number;
    provider_id: number;
    name: string;
    logo_url: string | null;
  };

  statistics: TeamStatistics;

  recent_matches: any[];
}

interface UseTeamStatisticsParams {
  teamId: string | number;
  competitionId?: string | number;
  seasonId?: string | number;
  enabled?: boolean;
}

export function useTeamStatistics({
  teamId,
  competitionId,
  seasonId,
  enabled = true,
}: UseTeamStatisticsParams) {
  const [data, setData] =
    useState<TeamStatisticsResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStatistics = useCallback(async () => {
    if (!teamId || !enabled) {
      setData(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();

      if (competitionId) {
        params.set(
          "competition_id",
          String(competitionId),
        );
      }

      if (seasonId) {
        params.set(
          "season_id",
          String(seasonId),
        );
      }

      const query = params.toString();

      const url =
        `${API_URL}/api/sports/teams/${teamId}/statistics/` +
        (query ? `?${query}` : "");

      const response = await fetch(url, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(
          () => null,
        );

        throw new Error(
          errorData?.detail ||
            errorData?.error ||
            "Failed to load team statistics.",
        );
      }

      const result: TeamStatisticsResponse =
        await response.json();

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load team statistics.",
      );
    } finally {
      setLoading(false);
    }
  }, [
    teamId,
    competitionId,
    seasonId,
    enabled,
  ]);

  useEffect(() => {
    fetchStatistics();
  }, [fetchStatistics]);

  return {
    data,
    statistics: data?.statistics ?? null,
    recentMatches: data?.recent_matches ?? [],
    loading,
    error,
    refetch: fetchStatistics,
  };
}