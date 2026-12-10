"use client";

import {
  ShieldCheck,
  TrendingUp,
  Trophy,
  Swords,
  Brain,
  Target,
} from "lucide-react";

export interface ChallengeRating {
  game_type: string | null;
  total_points: number | string;
  completed_challenges: number;
  wins: number;
}

interface UserRatingCardProps {
  reputationPoints: number | string;
  reputationLevel: string;
  reputationLevelName: string;
  nextLevelName: string | null;
  pointsToNextLevel: number;
  challengeRatings: ChallengeRating[];
  loading?: boolean;
}

function safeNumber(value: number | string | null | undefined) {
  const number = Number(value ?? 0);

  return Number.isFinite(number) ? number : 0;
}

function getReputationTier(points: number) {
  if (points >= 5000) {
    return {
      label: "Highly Trusted",
      next: null,
      progress: 100,
    };
  }

  if (points >= 1500) {
    return {
      label: "Trusted",
      next: 5000,
      progress: ((points - 1500) / (5000 - 1500)) * 100,
    };
  }

  if (points >= 500) {
    return {
      label: "Established",
      next: 1500,
      progress: ((points - 500) / (1500 - 500)) * 100,
    };
  }

  if (points >= 100) {
    return {
      label: "Building Reputation",
      next: 500,
      progress: ((points - 100) / (500 - 100)) * 100,
    };
  }

  return {
    label: "Getting Started",
    next: 100,
    progress: (points / 100) * 100,
  };
}

const challengeTypes = [
  {
    key: "football",
    label: "Football",
    icon: Target,
  },
  {
    key: "quiz",
    label: "Quiz",
    icon: Brain,
  },
  {
    key: "head_to_head",
    label: "Head-to-Head",
    icon: Swords,
  },
];

export default function UserRatingCard({
  reputationPoints,
  reputationLevel,
  reputationLevelName,
  nextLevelName,
  pointsToNextLevel,
  challengeRatings,
  loading = false,
}: UserRatingCardProps) {
  const reputation = safeNumber(reputationPoints);
  const tier = getReputationTier(reputation);

  const safeChallengeRatings = Array.isArray(challengeRatings)
    ? challengeRatings
    : [];
  
  const ratingsByType = new Map(
    safeChallengeRatings.map((rating) => [
      rating.game_type,
      rating,
    ])
  );

  if (loading) {
    return (
      <section className="animate-pulse rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="h-5 w-40 rounded bg-gray-200 dark:bg-gray-800" />
        <div className="mt-5 h-10 w-32 rounded bg-gray-200 dark:bg-gray-800" />
        <div className="mt-5 grid grid-cols-3 gap-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-24 rounded-xl bg-gray-100 dark:bg-gray-800"
            />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="User reputation and challenge ratings"
      className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck
                size={20}
                className="text-indigo-600 dark:text-indigo-400"
              />

              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Tribe Reputation
              </h2>
            </div>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Your standing across the Tribe community.
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
            {reputationLevelName}
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
              {reputation.toLocaleString()}
              <span className="ml-2 text-sm font-medium text-gray-500 dark:text-gray-400">
                RP
              </span>
            </p>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              General reputation points
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
            <TrendingUp size={17} />

            <span>Earn reputation through positive activity</span>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between gap-3 text-xs text-gray-500 dark:text-gray-400">
            <span>{reputationLevelName}</span>
          
            {nextLevelName ? (
              <span>
                {Number(pointsToNextLevel ?? 0).toLocaleString()} RP to{" "}
                {nextLevelName}
              </span>
            ) : (
              <span>Highest reputation level</span>
            )}
          </div>

          <div
            className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
            role="progressbar"
            aria-label="Progress toward the next reputation tier"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(
              100,
              Math.max(0, tier.progress)
            )}
          >
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-500"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(0, tier.progress)
                )}%`,
              }}
            />
          </div>
        </div>
      </div>

      <div className="border-t border-gray-100 p-5 dark:border-gray-800 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Trophy
            size={18}
            className="text-amber-500"
          />

          <h3 className="font-semibold text-gray-900 dark:text-white">
            Challenge Ratings
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {challengeTypes.map((type) => {
            const Icon = type.icon;
            const rating = ratingsByType.get(type.key);

            const points = safeNumber(
              rating?.total_points
            );

            const completed = safeNumber(
              rating?.completed_challenges
            );

            const wins = safeNumber(rating?.wins);

            return (
              <div
                key={type.key}
                className="rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                    {type.label}
                  </span>

                  <Icon
                    size={18}
                    className="text-indigo-600 dark:text-indigo-400"
                  />
                </div>

                <p className="mt-3 text-xl font-bold text-gray-900 dark:text-white">
                  {points.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </p>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Challenge points
                </p>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-200 pt-3 text-xs dark:border-gray-700">
                  <span className="text-gray-500 dark:text-gray-400">
                    {completed.toLocaleString()} completed
                  </span>

                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {wins.toLocaleString()} wins
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-xs leading-5 text-gray-500 dark:text-gray-400">
          General reputation and challenge points are separate.
          Reputation may contribute to monetization eligibility
          under Tribe&apos;s existing rules. Challenge points reflect
          your performance in each challenge type.
        </p>
      </div>
    </section>
  );
}