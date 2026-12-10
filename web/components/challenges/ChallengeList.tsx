"use client";

import type { Challenge } from "@/utils/types/challenges";
import ChallengeCard from "./ChallengeCard";

interface ChallengeListProps {
  challenges: Challenge[];
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
}

function LoadingCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-xl bg-gray-200 dark:bg-gray-800" />
        <div className="flex-1">
          <div className="h-3 w-24 rounded bg-gray-200 dark:bg-gray-800" />
          <div className="mt-2 h-5 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
        </div>
      </div>

      <div className="mt-5 h-10 rounded bg-gray-200 dark:bg-gray-800" />

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="h-16 rounded-xl bg-gray-200 dark:bg-gray-800" />
        <div className="h-16 rounded-xl bg-gray-200 dark:bg-gray-800" />
      </div>
    </div>
  );
}

export default function ChallengeList({
  challenges,
  loading = false,
  error = null,
  emptyMessage = "No challenges are available right now.",
}: ChallengeListProps) {
  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <LoadingCard />
        <LoadingCard />
        <LoadingCard />
        <LoadingCard />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/50 dark:bg-red-950/20">
        <p className="text-sm font-medium text-red-700 dark:text-red-400">
          {error}
        </p>
      </div>
    );
  }

  if (challenges.length === 0) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-gray-900">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {challenges.map((challenge) => (
        <ChallengeCard
          key={challenge.id}
          challenge={challenge}
        />
      ))}
    </div>
  );
}