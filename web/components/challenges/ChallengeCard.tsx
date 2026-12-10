"use client";

import AppLink from "@/components/AppLink";
import type { Challenge } from "@/utils/types/challenges";

import ChallengeTypeIcon from "./ChallengeTypeIcon";
import ChallengeStatusBadge from "./ChallengeStatusBadge";
import ChallengePrizePool from "./ChallengePrizePool";
import ChallengeParticipants from "./ChallengeParticipants";
import ChallengeCountdown from "./ChallengeCountdown";

interface ChallengeCardProps {
  challenge: Challenge;
  className?: string;
}

export default function ChallengeCard({
  challenge,
  className = "",
}: ChallengeCardProps) {
  const challengeType = challenge.challenge_type ?? "";

  const href =
    challengeType === "football"
      ? `/challenges/football/${challenge.id}`
      : challengeType === "head_to_head"
        ? `/challenges/head-to-head/${challenge.id}`
        : `/challenges/trivia/${challenge.id}`;

  return (
    <article
      className={`group overflow-hidden rounded-2xl border border-gray-200 bg-white transition hover:-translate-y-0.5 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 ${className}`}
    >
      <AppLink
        href={href}
        className="block p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <ChallengeTypeIcon type={challengeType} />

            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {challengeType.replace(/_/g, " ")}
              </p>

              <h3 className="mt-1 truncate text-lg font-bold text-gray-900 transition group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                {challenge.title}
              </h3>
            </div>
          </div>

          <ChallengeStatusBadge status={challenge.status} />
        </div>

        {challenge.description && (
          <p className="mt-4 line-clamp-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
            {challenge.description}
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <ChallengePrizePool
            amount={challenge.prize_pool}
            entryFee={challenge.entry_fee}
          />

          <ChallengeParticipants
            current={challenge.participant_count}
            maximum={challenge.max_participants}
          />
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 border-t border-gray-100 pt-4 dark:border-gray-800">
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Difficulty
            </p>

            <p className="mt-1 text-sm font-semibold capitalize text-gray-800 dark:text-gray-200">
              {challenge.difficulty}
            </p>
          </div>

          <ChallengeCountdown
            startsAt={challenge.starts_at}
            endsAt={challenge.ends_at}
            status={challenge.status}
          />
        </div>
      </AppLink>
    </article>
  );
}