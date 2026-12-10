"use client";

import type { Challenge } from "@/utils/types/challenges";

import ChallengeTypeIcon from "./ChallengeTypeIcon";
import ChallengeStatusBadge from "./ChallengeStatusBadge";

interface ChallengeHeaderProps {
  challenge: Challenge;
}

export default function ChallengeHeader({
  challenge,
}: ChallengeHeaderProps) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6">
      <div className="flex items-start gap-4">
        <ChallengeTypeIcon
          type={challenge.challenge_type}
          size="lg"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <ChallengeStatusBadge status={challenge.status} />

            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium capitalize text-gray-600 dark:bg-gray-800 dark:text-gray-400">
              {challenge.difficulty}
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
            {challenge.title}
          </h1>

          {challenge.description && (
            <p className="mt-3 max-w-3xl text-sm leading-6 text-gray-600 dark:text-gray-400 sm:text-base">
              {challenge.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}