"use client";

import { useCallback, useEffect, useState } from "react";
import { getMyChallengeStats } from "@/lib/challenges/stats";
import type {
  ChallengeStats,
  ChallengeStatsSummary,
  MyChallengeStatsResponse,
} from "@/utils/types/challenges";

type UseChallengeStatsOptions = {
  enabled?: boolean;
};

type UseChallengeStatsResult = {
  stats: ChallengeStatsSummary | null;
  records: ChallengeStats[];
  gameStats: Record<string, ChallengeStatsSummary>;
  reputationPoints: number;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

function toNumber(
  value: number | string | null | undefined
): number {
  const result = Number(value ?? 0);
  return Number.isFinite(result) ? result : 0;
}

function aggregateStats(
  records: ChallengeStats[]
): ChallengeStatsSummary {
  const totalChallenges = records.reduce(
    (sum, item) => sum + toNumber(item.total_challenges),
    0
  );

  const completedChallenges = records.reduce(
    (sum, item) => sum + toNumber(item.completed_challenges),
    0
  );

  const totalWins = records.reduce(
    (sum, item) => sum + toNumber(item.wins),
    0
  );

  const totalLosses = records.reduce(
    (sum, item) => sum + toNumber(item.losses),
    0
  );

  const totalDraws = records.reduce(
    (sum, item) => sum + toNumber(item.draws),
    0
  );

  const totalPoints = records.reduce(
    (sum, item) => sum + toNumber(item.total_points),
    0
  );

  const totalTrbcWon = records.reduce(
    (sum, item) => sum + toNumber(item.total_trbc_won),
    0
  );

  const totalTrbcSpent = records.reduce(
    (sum, item) => sum + toNumber(item.total_trbc_spent),
    0
  );

  const predictionAttempts = records.reduce(
    (sum, item) => sum + toNumber(item.prediction_attempts),
    0
  );

  const predictionCorrect = records.reduce(
    (sum, item) => sum + toNumber(item.prediction_correct),
    0
  );

  const latestChallenge = records
    .map((item) => item.last_challenge_at)
    .filter((date): date is string => Boolean(date))
    .sort(
      (a, b) =>
        new Date(b).getTime() - new Date(a).getTime()
    )[0] ?? null;

  return {
    total_challenges: totalChallenges,
    completed_challenges: completedChallenges,
    total_wins: totalWins,
    total_losses: totalLosses,
    total_draws: totalDraws,
    total_points: totalPoints,
    total_trbc_won: totalTrbcWon,
    total_trbc_spent: totalTrbcSpent,

    current_streak: Math.max(
      0,
      ...records.map((item) =>
        toNumber(item.current_streak)
      )
    ),

    best_streak: Math.max(
      0,
      ...records.map((item) =>
        toNumber(item.best_streak)
      )
    ),

    prediction_attempts: predictionAttempts,
    prediction_correct: predictionCorrect,

    win_rate:
      completedChallenges > 0
        ? (totalWins / completedChallenges) * 100
        : 0,

    prediction_accuracy:
      predictionAttempts > 0
        ? (predictionCorrect / predictionAttempts) * 100
        : 0,

    last_challenge: latestChallenge,
  };
}

function aggregateByGameType(
  records: ChallengeStats[]
): Record<string, ChallengeStatsSummary> {
  const grouped: Record<string, ChallengeStats[]> = {};

  for (const record of records) {
    const gameType = record.game_type;

    if (!gameType) continue;

    if (!grouped[gameType]) {
      grouped[gameType] = [];
    }

    grouped[gameType].push(record);
  }

  return Object.fromEntries(
    Object.entries(grouped).map(([gameType, gameRecords]) => [
      gameType,
      aggregateStats(gameRecords),
    ])
  );
}

export function useChallengeStats(
  options: UseChallengeStatsOptions = {}
): UseChallengeStatsResult {
  const { enabled = true } = options;

  const [stats, setStats] =
    useState<ChallengeStatsSummary | null>(null);

  const [records, setRecords] =
    useState<ChallengeStats[]>([]);

  const [gameStats, setGameStats] =
    useState<Record<string, ChallengeStatsSummary>>({});

  const [reputationPoints, setReputationPoints] =
    useState(0);

  const [loading, setLoading] =
    useState<boolean>(enabled);

  const [error, setError] =
    useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data: MyChallengeStatsResponse =
        await getMyChallengeStats();

      const gameRecords = data.game_stats ?? [];

      setRecords(gameRecords);

      setStats(aggregateStats(gameRecords));

      setGameStats(
        aggregateByGameType(gameRecords)
      );

      setReputationPoints(
        toNumber(data.reputation_points)
      );

    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load challenge stats.";

      setError(message);
      setRecords([]);
      setStats(null);
      setGameStats({});
      setReputationPoints(0);

    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  return {
    stats,
    records,
    gameStats,
    reputationPoints,
    loading,
    error,
    refetch: fetchStats,
  };
}