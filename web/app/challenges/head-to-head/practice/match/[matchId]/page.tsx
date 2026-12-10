"use client";

import {
  useContext,
  useMemo,
} from "react";

import {
  useParams,
} from "next/navigation";

import {
  Loader2,
} from "lucide-react";

import {
  useNavigation,
} from "@/utils/useNavigation";

import {
  UserContext,
} from "@/components/UserContext";

import PracticeMatchScreen from "@/components/challenges/head-to-head/PracticeMatchScreen";

export default function PracticeMatchPage() {
  const params = useParams();

  const {
    replace,
  } = useNavigation();

  const {
    user,
    loadingUser: authLoading,
  } = useContext(UserContext)!;

  const matchId = useMemo(() => {
    const value = params?.matchId;

    if (Array.isArray(value)) {
      return value[0] ?? "";
    }

    return typeof value === "string"
      ? value
      : "";
  }, [params]);

  const numericMatchId = Number(matchId);

  const isValidMatchId =
    Number.isSafeInteger(numericMatchId) &&
    numericMatchId > 0;

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
      </main>
    );
  }

  if (!user?.id) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-5 dark:bg-gray-900">
        <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6 text-center dark:border-gray-800 dark:bg-gray-900">
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
            Authentication required
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-white/40">
            Please sign in to continue your practice match.
          </p>

          <button
            type="button"
            onClick={() =>
              replace("/challenges/head-to-head")
            }
            className="mt-6 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white"
          >
            Back to Head-to-Head
          </button>
        </div>
      </main>
    );
  }

  if (!isValidMatchId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-5 dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
            Invalid practice match
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-white/40">
            The practice match ID is invalid.
          </p>

          <button
            type="button"
            onClick={() =>
              replace("/challenges/head-to-head")
            }
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white"
          >
            Back to Head-to-Head
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="mx-auto w-full max-w-5xl px-3 py-4 sm:px-6 sm:py-6">
        <PracticeMatchScreen
          matchId={numericMatchId}
          currentUserId={Number(user.id)}
          onBack={() =>
            replace("/challenges/head-to-head")
          }
          onContinue={() =>
            replace("/challenges/head-to-head")
          }
          onPlayAgain={() =>
            replace(
              `/challenges/head-to-head/practice/create?game_type=${encodeURIComponent(
                "signal"
              )}`
            )
          }
        />
      </div>
    </main>
  );
}