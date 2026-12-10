"use client";

import { useMemo, useContext } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useNavigation } from "@/utils/useNavigation";
import { Loader2 } from "lucide-react";

import H2HMatchScreen from "@/components/challenges/head-to-head/H2HMatchScreen";
import { UserContext } from "@/components/UserContext";

type GameType = "signal" | "memory" | "shift";

function isGameType(value: string | null): value is GameType {
  return (
    value === "signal" ||
    value === "memory" ||
    value === "shift"
  );
}

export default function HeadToHeadMatchPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { back, replace } = useNavigation();

  const { user, loadingUser: authLoading } = useContext(UserContext)!;

  const matchId = useMemo(() => {
    const value = params?.matchId;

    if (Array.isArray(value)) {
      return value[0] ?? "";
    }

    return typeof value === "string" ? value : "";
  }, [params]);

  const gameParam = searchParams.get("game");

  const gameType = isGameType(gameParam)
    ? gameParam
    : null;

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
      </main>
    );
  }

  if (!user?.id || !matchId || !gameType) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-5 text-gray-900 dark:bg-gray-900 dark:text-white">
        <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6 text-center dark:border-gray-800 dark:bg-gray-900">
          <h1 className="text-lg font-semibold">
            Match unavailable
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-white/40">
            We could not determine the game for this match.
          </p>

          <button
            type="button"
            onClick={() =>
              replace("/challenges/head-to-head")
            }
            className="mt-6 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Back to Head-to-Head
          </button>
        </div>
      </main>
    );
  }

  const numericMatchId = Number(matchId);

  if (!Number.isSafeInteger(numericMatchId) || numericMatchId <= 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-5 dark:bg-gray-900">
        <div className="text-center">
          <p className="text-lg font-semibold text-gray-900 dark:text-white">
            Invalid match
          </p>

          <button
            type="button"
            onClick={() =>
              replace("/challenges/head-to-head")
            }
            className="mt-4 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white"
          >
            Back to Head-to-Head
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
      <div className="mx-auto w-full max-w-5xl px-3 py-4 sm:px-6 sm:py-6">
        <H2HMatchScreen
          matchId={numericMatchId}
          currentUserId={user.id}
          gameType={gameType}
          onBack={back}
          onContinue={() =>
            replace("/challenges/head-to-head")
          }
          onPlayAgain={() =>
            replace(
              `/challenges/head-to-head/create?game=${gameType}`
            )
          }
        />
      </div>
    </main>
  );
}