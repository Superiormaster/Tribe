"use client";

import AppLink from "@/components/AppLink";
import { useParams } from "next/navigation";


export default function FootballChallengeCreatedPage() {
  const params = useParams();

  const challengeId = Number(params.id);


  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="mx-auto max-w-xl px-4 py-12">

        <div className="rounded-3xl border border-gray-200 bg-white p-6 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-8">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-3xl dark:bg-green-950/30">
            ✓
          </div>

          <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Football Challenge
          </p>

          <h1 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            Challenge Created
          </h1>

          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            Your football challenge is now available for participants.
          </p>


          <div className="mt-6 rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              Challenge #{challengeId}
            </p>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Waiting for participants...
            </p>
          </div>


          <AppLink
            href={`/challenges/football/${challengeId}`}
            className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            View Challenge
          </AppLink>


          <AppLink
            href="/challenges/football"
            className="mt-3 inline-flex w-full items-center justify-center rounded-xl border border-gray-200 px-5 py-3.5 text-sm font-semibold text-gray-700 dark:border-gray-800 dark:text-gray-300"
          >
            Create Another
          </AppLink>

        </div>

      </div>
    </main>
  );
}