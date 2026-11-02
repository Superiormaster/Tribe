"use client";

type ReputationCardProps = {
  reputationPoints?: number | null;
  totalChallenges?: number | null;
  wins?: number | null;
};

export default function ReputationCard({
  reputationPoints,
  totalChallenges,
  wins,
}: ReputationCardProps) {
  const safeReputationPoints = Number(reputationPoints ?? 0);
  const safeTotalChallenges = Number(totalChallenges ?? 0);
  const safeWins = Number(wins ?? 0);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Reputation
          </h2>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Reputation earned from your challenge activity.
          </p>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-xl dark:bg-amber-950/40">
          ⭐
        </div>
      </div>

      <div className="mt-6">
        <p className="text-3xl font-bold text-gray-900 dark:text-white">
          {safeReputationPoints.toLocaleString()}
        </p>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Reputation points
        </p>
      </div>

      {(totalChallenges !== undefined || wins !== undefined) && (
        <div className="mt-5 grid grid-cols-2 gap-3">
          {totalChallenges !== undefined && (
            <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/60">
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {safeTotalChallenges.toLocaleString()}
              </p>

              <p className="text-xs text-gray-500 dark:text-gray-400">
                Challenges
              </p>
            </div>
          )}

          {wins !== undefined && (
            <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/60">
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {safeWins.toLocaleString()}
              </p>

              <p className="text-xs text-gray-500 dark:text-gray-400">
                Wins
              </p>
            </div>
          )}
        </div>
      )}

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        Reputation is separate from TRBC and cannot be purchased.
      </p>
    </div>
  );
}