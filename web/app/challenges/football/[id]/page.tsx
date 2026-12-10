"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import AppLink from "@/components/AppLink";

import {
  getFootballBetPredictionPage,
  type FootballBetPredictionPage,
} from "@/lib/challenges/football";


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

function getSelectionLabel(type: string): string {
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
      return type.replaceAll("_", " ");
  }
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

    case "cancelled":
      return "Cancelled";

    default:
      return status
        ? status.replaceAll("_", " ")
        : "Unknown";
  }
}


export default function FootballChallengeDetailPage() {
  const params = useParams();

  const challengeId = Number(params.id);

  const [data, setData] =
    useState<FootballBetPredictionPage | null>(null);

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
          await getFootballBetPredictionPage(
            challengeId
          );

        setData(result);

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


  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-900">

        <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">

          <div className="h-5 w-32 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

          <div className="mt-6 h-56 animate-pulse rounded-2xl bg-white dark:bg-gray-900" />

          <div className="mt-4 h-40 animate-pulse rounded-2xl bg-white dark:bg-gray-900" />

          <div className="mt-4 h-48 animate-pulse rounded-2xl bg-white dark:bg-gray-900" />

        </div>

      </main>
    );
  }


  if (error || !data) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-900">

        <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">

          <AppLink
            href="/challenges"
            className="text-sm font-medium text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
          >
            ← All Challenges
          </AppLink>


          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
            {error ?? "Football challenge not found."}
          </div>

        </div>

      </main>
    );
  }


  const {
    challenge,
    match,
    prediction,
  } = data;


  const homeTeam =
    match.home_team?.name ??
    "Home";

  const awayTeam =
    match.away_team?.name ??
    "Away";

  const competition =
    match.competition?.name;


  const isLive =
    Boolean(match.is_live);

  const isFinished =
    Boolean(match.is_finished);


  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900">

      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">

        <AppLink
          href="/challenges"
          className="text-sm font-medium text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
        >
          ← All Challenges
        </AppLink>


        {/* Match header */}

        <section className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">

          <div className="border-b border-gray-200 px-5 py-5 dark:border-gray-800">

            <div className="flex items-center justify-between gap-3">

              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Football Challenge
              </p>


              <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold capitalize text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                {getStatusLabel(challenge.status)}
              </span>

            </div>

            <h1 className="mt-4 text-center text-lg font-bold text-gray-500 dark:text-white/50">
              {challenge.title}
            </h1>


            {competition && (
              <p className="mt-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400">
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
            
                  {match.is_live || match.is_finished ? (
                    <div className="text-3xl font-black text-gray-900 dark:text-white">
                      {match.home_score ?? 0}
                      <span className="mx-2 text-gray-400">
                        -
                      </span>
                      {match.away_score ?? 0}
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
                {formatKickoff(match.kickoff_at)}
              </p>
            
            </div>

          </div>


          <div className="grid grid-cols-2 divide-x divide-gray-200 dark:divide-gray-800">

            <div className="p-4 text-center">

              <p className="text-xs text-gray-500 dark:text-gray-400">
                Stake
              </p>

              <p className="mt-1 font-bold text-gray-900 dark:text-white">
                {challenge.entry_fee} TRBC
              </p>

            </div>

            <div className="p-4 text-center">

              <p className="text-xs text-gray-500 dark:text-gray-400">
                Status
              </p>

              <p className="mt-1 font-bold capitalize text-indigo-600 dark:text-indigo-400">
                {isLive
                  ? "Live"
                  : isFinished
                    ? "Finished"
                    : getStatusLabel(challenge.status)}
              </p>

            </div>

          </div>

        </section>
  
        {/* Your stake */}

        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Your Stake
            </h2>
        
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              The prediction types and selections you staked on.
            </p>
          </div>
        
        
          {data.user_prediction ? (
            <div className="mt-5 space-y-3">
        
              {data.user_prediction.selection_types.map(
                (type) => {
        
                  let predictionText = "—";
        
                  if (type === "result") {
                    if (
                      data.user_prediction?.predicted_result ===
                      "home"
                    ) {
                      predictionText =
                        `${homeTeam} to win`;
                    } else if (
                      data.user_prediction?.predicted_result ===
                      "away"
                    ) {
                      predictionText =
                        `${awayTeam} to win`;
                    } else if (
                      data.user_prediction?.predicted_result ===
                      "draw"
                    ) {
                      predictionText = "Draw";
                    }
                  }
        
                  if (type === "exact_score") {
                    predictionText =
                      `${data.user_prediction?.predicted_home_score ?? "—"} — ${data.user_prediction?.predicted_away_score ?? "—"}`;
                  }
        
                  if (type === "total_goals") {
                    predictionText =
                      `${data.user_prediction?.predicted_total_goals ?? "—"} goals`;
                  }
        
                  if (type === "both_teams_score") {
                    predictionText =
                      data.user_prediction?.predicted_both_teams_score
                        ? "Yes"
                        : "No";
                  }
        
                  return (
                    <div
                      key={type}
                      className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 p-4 dark:border-gray-800"
                    >
        
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                          {getSelectionLabel(type)}
                        </p>
        
                        <p className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                          {predictionText}
                        </p>
                      </div>
        
                      <span className="shrink-0 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400">
                        Staked
                      </span>
        
                    </div>
                  );
                }
              )}
        
            </div>
          ) : (
            <div className="mt-5 rounded-xl bg-gray-50 p-4 text-center dark:bg-gray-800">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                No prediction has been submitted for this challenge.
              </p>
            </div>
          )}
        
        </section>
  
        {data.user_prediction && (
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
        
              {match.is_finished && (
                <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400">
                  {data.user_prediction.points_awarded} pts
                </span>
              )}
        
            </div>
        
        
            <div className="mt-5 space-y-3">
        
              {data.user_prediction.selection_types.map(
                (type) => {
        
                  const result =
                    data.user_prediction?.result;
        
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
        
                  return (
                    <div
                      key={type}
                      className="flex items-center justify-between rounded-xl border border-gray-200 p-4 dark:border-gray-800"
                    >
        
                      <div>
        
                        <p className="text-sm font-semibold capitalize text-gray-900 dark:text-white">
                          {getSelectionLabel(type)}
                        </p>
        
                        {type === "result" && (
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Your pick:{" "}
                            {data.user_prediction?.predicted_result}
                          </p>
                        )}
        
                        {type === "exact_score" && (
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Your pick:{" "}
                            {data.user_prediction?.predicted_home_score}
                            {" - "}
                            {data.user_prediction?.predicted_away_score}
                          </p>
                        )}
        
                        {type === "total_goals" && (
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Your pick:{" "}
                            {data.user_prediction?.predicted_total_goals}
                            {" goals"}
                          </p>
                        )}
        
                        {type === "both_teams_score" && (
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Your pick:{" "}
                            {data.user_prediction?.predicted_both_teams_score
                              ? "Yes"
                              : "No"}
                          </p>
                        )}
        
                      </div>
        
        
                      {match.is_finished ? (
                        <span
                          className={
                            won
                              ? "rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 dark:bg-green-950/30 dark:text-green-400"
                              : "rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 dark:bg-red-950/30 dark:text-red-400"
                          }
                        >
                          {won ? "Won" : "Lost"}
                        </span>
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
                #{challenge.id}
              </dd>

            </div>


            <div className="flex items-center justify-between gap-4">

              <dt className="text-gray-500 dark:text-gray-400">
                Entry Fee
              </dt>

              <dd className="font-semibold text-gray-900 dark:text-white">
                {challenge.entry_fee} TRBC
              </dd>

            </div>


            <div className="flex items-center justify-between gap-4">

              <dt className="text-gray-500 dark:text-gray-400">
                Maximum Points
              </dt>

              <dd className="font-semibold text-indigo-600 dark:text-indigo-400">
                {prediction.maximum_points
                  ? `${prediction.maximum_points} pts`
                  : "—"}
              </dd>

            </div>


            <div className="flex items-center justify-between gap-4">

              <dt className="text-gray-500 dark:text-gray-400">
                Ends
              </dt>

              <dd className="text-right font-semibold text-gray-900 dark:text-white">
                {formatKickoff(challenge.ends_at)}
              </dd>

            </div>

          </dl>

        </section>

      </div>

    </main>
  );
}