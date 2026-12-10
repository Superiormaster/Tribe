"use client";

import { useEffect, useState } from "react";

import AppLink from "@/components/AppLink";

import {
  getMyFootballBets,
  deleteMyFootballBet,
  type FootballBetsPage,
} from "@/lib/challenges/football";

import FootballBetCard from "@/components/challenges/football/FootballBetCard";

export default function FootballBetsPage() {
  const [data, setData] =
    useState<FootballBetsPage | null>(null);

  const [page, setPage] =
    useState(1);

  const [loading, setLoading] =
    useState(true);

  const [deletingId, setDeletingId] =
    useState<number | null>(null);
  
  const [deleteError, setDeleteError] =
    useState<string | null>(null);

  const [error, setError] =
    useState<string | null>(null);


  async function loadBets(targetPage: number) {
    if (targetPage < 1) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result =
        await getMyFootballBets(targetPage);

      setData(result);
      setPage(targetPage);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your football bet history."
      );
    } finally {
      setLoading(false);
    }
  }
  
  async function handleDeleteBet(challengeId: number) {
    const confirmed = window.confirm(
      "Permanently delete this completed football bet from your history? This action cannot be undone."
    );
  
    if (!confirmed) {
      return;
    }
  
    try {
      setDeletingId(challengeId);
      setDeleteError(null);
  
      await deleteMyFootballBet(challengeId);
  
      // Remove the deleted bet immediately from the frontend.
      setData((current) => {
        if (!current) {
          return current;
        }
  
        return {
          ...current,
          count: Math.max(0, current.count - 1),
          bets: current.bets.filter(
            (bet) => bet.challenge_id !== challengeId
          ),
        };
      });
  
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : "Unable to delete this football bet."
      );
    } finally {
      setDeletingId(null);
    }
  }


  useEffect(() => {
    void loadBets(1);
  }, []);


  const hasPrevious =
    Boolean(data?.previous);

  const hasNext =
    Boolean(data?.next);


  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900">

      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">

        <AppLink
          href="/challenges/football"
          className="text-sm font-medium text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
        >
          ← Football
        </AppLink>


        <div className="mt-6">

          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Football
          </p>

          <h1 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
            Bet History
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            View the football challenges you have entered, your predictions,
            stakes and results.
          </p>

          {data && data.count > 0 && (
            <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
              {data.count} football bet{data.count === 1 ? "" : "s"} total
            </p>
          )}

        </div>


        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
            {error}
          </div>
        )}
  
        {deleteError && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
            {deleteError}
          </div>
        )}


        {loading && (
          <div className="mt-6 space-y-4">

            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-2xl bg-white dark:bg-gray-900"
              />
            ))}

          </div>
        )}


        {!loading &&
          data &&
          data.bets.length === 0 && (
            <div className="mt-8 rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center dark:border-gray-700 dark:bg-gray-900">

              <div className="text-4xl">
                ⚽
              </div>

              <h2 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">
                No football bets yet
              </h2>

              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
                Your football challenges will appear here after you place
                your first prediction.
              </p>

              <AppLink
                href="/challenges/football"
                className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Find a Match
              </AppLink>

            </div>
          )}


        {!loading &&
          data &&
          data.bets.length > 0 && (
            <>
              <div className="mt-6 space-y-4">

                {data.bets.map((bet) => (
                  <FootballBetCard
                    key={bet.id}
                    bet={bet}
                    onDelete={handleDeleteBet}
                    deleting={deletingId === bet.challenge_id}
                  />
                ))}

              </div>


              {(hasPrevious || hasNext) && (
                <div className="mt-6 flex items-center justify-between gap-3">

                  <button
                    type="button"
                    disabled={!hasPrevious || loading}
                    onClick={() =>
                      void loadBets(page - 1)
                    }
                    className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    Previous
                  </button>


                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    Page {page}
                  </span>


                  <button
                    type="button"
                    disabled={!hasNext || loading}
                    onClick={() =>
                      void loadBets(page + 1)
                    }
                    className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    Next
                  </button>

                </div>
              )}

            </>
          )}

      </div>

    </main>
  );
}