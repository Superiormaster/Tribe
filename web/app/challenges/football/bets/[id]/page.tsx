"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import AppLink from "@/components/AppLink";

import {
  getMyFootballBetDetail,
  type FootballMyBetDetail,
} from "@/lib/challenges/football";


interface ChallengeDetail {
  id: number;
  title?: string;
  status?: string;
  entry_fee?: string;
  prize_pool?: string;
  starts_at?: string;
  ends_at?: string;

  football_predictions?: FootballPrediction[];
}

function getSelectionLabel(
  type: string
) {
  switch (type) {
    case "result":
      return "Match Result";

    case "exact_score":
      return "Exact Score";

    case "total_goals":
      return "Total Goals";

    case "both_teams_score":
      return "Both Teams to Score";

    default:
      return type
        .replaceAll("_", " ")
        .replace(/\b\w/g, (char) =>
          char.toUpperCase()
        );
  }
}

interface FootballPrediction {
  id: number;
  match_id?: number;

  allow_result?: boolean;
  allow_exact_score?: boolean;
  allow_both_teams_score?: boolean;
  allow_total_goals?: boolean;

  match?: {
    id: number;
    kickoff_at?: string;
    status?: string;
    is_live?: boolean;
    is_finished?: boolean;

    home_team?: {
      id?: number;
      name?: string;
    };

    away_team?: {
      id?: number;
      name?: string;
    };

    competition?: {
      id?: number;
      name?: string;
    };

    season?: {
      id?: number;
      name?: string;
    };
  };
}


interface FootballMatchDetail {
  id: number;

  provider_id?: number | string;

  kickoff_at: string;

  status: string;

  is_live: boolean;

  is_finished: boolean;

  home_team: {
    id: number;
    name: string;
  };

  away_team: {
    id: number;
    name: string;
  };

  competition?: {
    id?: number;
    name?: string;
  };

  season?: {
    id?: number;
    name?: string;
  };
}


function formatKickoff(value?: string | null) {
  if (!value) {
    return "Kickoff unavailable";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Kickoff unavailable";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "full",
    timeStyle: "short",
  }).format(date);
}


function getStatusLabel(status?: string) {
  switch (status) {
    case "upcoming":
    case "not_started":
      return "Upcoming";

    case "live":
      return "Live";

    case "completed":
    case "finished":
      return "Completed";

    case "won":
      return "Won";

    case "lost":
      return "Lost";

    case "cancelled":
      return "Cancelled";

    default:
      return status
        ? status.replaceAll("_", " ")
        : "Unknown";
  }
}

export default function FootballBetDetailPage() {
  const params = useParams();

  const challengeId = Number(params.id);

  const [bet, setBet] =
    useState<FootballMyBetDetail | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    if (
      !Number.isInteger(challengeId) ||
      challengeId <= 0
    ) {
      setError("Invalid football challenge.");
      setLoading(false);
      return;
    }
  
    async function load() {
      try {
        setLoading(true);
        setError(null);
  
        const result =
          await getMyFootballBetDetail(challengeId);
  
        setBet(result);
  
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load this football challenge."
        );
      } finally {
        setLoading(false);
      }
    }
  
    void load();
  }, [challengeId]);
  
  const challenge = bet?.challenge;
  const match = bet?.match;

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">

          <div className="h-5 w-24 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

          <div className="mt-6 h-48 animate-pulse rounded-2xl bg-white dark:bg-gray-900" />

          <div className="mt-4 h-40 animate-pulse rounded-2xl bg-white dark:bg-gray-900" />

          <div className="mt-4 h-40 animate-pulse rounded-2xl bg-white dark:bg-gray-900" />

        </div>
      </main>
    );
  }


  if (error) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">

          <AppLink
            href="/challenges/football/bets"
            className="text-sm font-medium text-gray-500 hover:text-indigo-600 dark:text-gray-400"
          >
            ← My Bets
          </AppLink>

          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
            {error}
          </div>

        </div>
      </main>
    );
  }
  
  if (!bet) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
          <AppLink
            href="/challenges/football/bets"
            className="text-sm font-medium text-gray-500 hover:text-indigo-600 dark:text-gray-400"
          >
            ← My Bets
          </AppLink>
  
          <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
            Football bet not found.
          </div>
        </div>
      </main>
    );
  }

  const homeTeam =
    match?.home_team?.name ??
    "Home";
  
  const awayTeam =
    match?.away_team?.name ??
    "Away";
  
  const kickoff =
    match?.kickoff_at;
  
  const matchStatus =
    match?.status ??
    challenge?.status ??
    "unknown";
  
  const competition =
    match?.competition?.name;

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900">

      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">

        <AppLink
          href="/challenges/football/bets"
          className="text-sm font-medium text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
        >
          ← My Bets
        </AppLink>


        {/* Match header */}
        <section className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">

          <div className="border-b border-gray-200 px-5 py-5 dark:border-gray-800">

            <div className="flex items-center justify-between gap-3">

              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Football Bet
              </p>

              <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold capitalize text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                {getStatusLabel(matchStatus)}
              </span>

            </div>


            {competition && (
              <p className="mt-3 text-xs font-medium text-gray-500 dark:text-gray-400">
                {competition}
              </p>
            )}

            <div className="mt-5 text-center">

              <div className="flex items-center justify-center gap-5">
            
                <div className="min-w-0 flex-1 text-right">
            
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">
                    {homeTeam}
                  </h2>
            
                </div>
            
                <div className="shrink-0">
            
                  {match?.is_live || match?.is_finished ? (
                    <div className="text-3xl font-black text-gray-900 dark:text-white">
                      {match?.home_score ?? 0}
                        <span className="mx-2 text-gray-400">
                          -
                        </span>
                        {match?.away_score ?? 0}
                    </div>
                  ) : (
                    <p className="text-sm font-semibold text-gray-400">
                      VS
                    </p>
                  )}
            
                </div>
            
                <div className="min-w-0 flex-1 text-left">
            
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">
                    {awayTeam}
                  </h3>
            
                </div>
            
              </div>
            
              <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                {formatKickoff(match?.kickoff_at)}
              </p>
            
            </div>

          </div>


          <div className="grid grid-cols-2 divide-x divide-gray-200 dark:divide-gray-800">

            <div className="p-4 text-center">

              <p className="text-xs text-gray-500 dark:text-gray-400">
                Stake
              </p>

              <p className="mt-1 font-bold text-gray-900 dark:text-white">
                {challenge?.entry_fee ?? "—"} TRBC
              </p>

            </div>


            <div className="p-4 text-center">

              <p className="text-xs text-gray-500 dark:text-gray-400">
                Bet status
              </p>

              <p className="mt-1 font-bold capitalize text-indigo-600 dark:text-indigo-400">
                {getStatusLabel(matchStatus)}
              </p>

            </div>

          </div>

        </section>


        {/* Predictions */}
        <section className="mt-6">

          <div className="mb-3">

            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Your Predictions
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Predictions submitted for this match.
            </p>

          </div>

        </section>

        {bet?.user_prediction && (
          <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        
            <div className="flex items-center justify-between gap-3">
        
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  Your Prediction
                </h2>
        
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Your submitted predictions and results.
                </p>
              </div>
        
              {match?.is_finished && (
                <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400">
                  {bet.user_prediction.points_awarded} pts
                </span>
              )}
        
            </div>
        
        
            <div className="mt-5 space-y-3">
        
              {bet.user_prediction.selection_types.map(
                (type) => {
        
                  const result =
                    bet.user_prediction?.result;
        
                  let won: boolean | null = null;
        
                  if (type === "result") {
                    won = result?.result ?? null;
                  }
        
                  if (type === "exact_score") {
                    won = result?.exact_score ?? null;
                  }
        
                  if (type === "total_goals") {
                    won = result?.total_goals ?? null;
                  }
        
                  if (type === "both_teams_score") {
                    won =
                      result?.both_teams_score ?? null;
                  }
        
                  let predictionText = "—";
        
                  if (type === "result") {
                    switch (
                      bet.user_prediction?.predicted_result
                    ) {
                      case "home":
                        predictionText = `${homeTeam} Win`;
                        break;
        
                      case "draw":
                        predictionText = "Draw";
                        break;
        
                      case "away":
                        predictionText = `${awayTeam} Win`;
                        break;
        
                      default:
                        predictionText = "—";
                    }
                  }
        
                  if (type === "exact_score") {
                    predictionText =
                      `${bet.user_prediction?.predicted_home_score ?? "—"} - ${bet.user_prediction?.predicted_away_score ?? "—"}`;
                  }
        
                  if (type === "total_goals") {
                    predictionText =
                      `${bet.user_prediction?.predicted_total_goals ?? "—"} goals`;
                  }
        
                  if (type === "both_teams_score") {
                    predictionText =
                      bet.user_prediction?.predicted_both_teams_score
                        ? "Yes"
                        : "No";
                  }
        
                  return (
                    <div
                      key={type}
                      className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 p-4 dark:border-gray-800"
                    >
        
                      <div>
        
                        <p className="text-sm font-semibold capitalize text-gray-900 dark:text-white">
                          {getSelectionLabel(type)}
                        </p>
        
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Your pick: {predictionText}
                        </p>
        
                      </div>
        
        
                      {match?.is_finished ? (
                        won === true ? (
                          <span className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 dark:bg-green-950/30 dark:text-green-400">
                            Won
                          </span>
                        ) : won === false ? (
                          <span className="rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 dark:bg-red-950/30 dark:text-red-400">
                            Lost
                          </span>
                        ) : (
                          <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                            Not scored
                          </span>
                        )
                      ) : (
                        <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                          Pending
                        </span>
                      )}
        
                    </div>
                  );
                }
              )}
        
            </div>
        
          </section>
        )}

        {/* Challenge information */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">

          <h2 className="text-base font-bold text-gray-900 dark:text-white">
            Challenge Information
          </h2>
        
          <dl className="mt-4 space-y-3 text-sm">
        
            <div className="flex items-center justify-between gap-4">
        
              <dt className="text-gray-500 dark:text-gray-400">
                Challenge ID
              </dt>
        
              <dd className="font-semibold text-gray-900 dark:text-white">
                #{challengeId}
              </dd>
        
            </div>
        
        
            <div className="flex items-center justify-between gap-4">
        
              <dt className="text-gray-500 dark:text-gray-400">
                Entry Fee
              </dt>
        
              <dd className="font-semibold text-gray-900 dark:text-white">
                {challenge?.entry_fee ?? "—"} TRBC
              </dd>
        
            </div>
        
            <div className="flex items-center justify-between gap-4">
        
              <dt className="text-gray-500 dark:text-gray-400">
                Maximum Points
              </dt>
        
              <dd className="font-semibold text-indigo-600 dark:text-indigo-400">
                {bet.prediction?.maximum_points ?? "—"}
              </dd>
        
            </div>
        
        
            <div className="flex items-center justify-between gap-4">
        
              <dt className="text-gray-500 dark:text-gray-400">
                Ends
              </dt>
        
              <dd className="text-right font-semibold text-gray-900 dark:text-white">
                {formatKickoff(challenge?.ends_at)}
              </dd>
        
            </div>
        
          </dl>
        
        </section>

        <div className="mt-6 pb-8">

          <AppLink
            href="/challenges/football/bets"
            className="flex w-full items-center justify-center rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Back to My Bets
          </AppLink>

        </div>

      </div>

    </main>
  );
}