"use client";

import { useCallback, useEffect, useMemo, useState, useContext } from "react";
import { useParams } from "next/navigation";
import { useNavigation } from "@/utils/useNavigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Play,
  ShieldAlert,
} from "lucide-react";

import H2HMatchScreen from "@/components/challenges/head-to-head/H2HMatchScreen";
import { UserContext } from "@/components/UserContext";

import {
  getSeasonFixture,
  enterSeasonFixture,
  readySeasonFixture,
  getSeasonFixtureMatch,
} from "@/lib/challenges/seasons";

import {
  heartbeatHeadToHead,
} from "@/lib/challenges/headToHead";

import type {
  HeadToHeadGameType,
  HeadToHeadMatch,
  HeadToHeadSeasonFixture,
} from "@/utils/types/challenges";

type FixtureState = {
  fixture: HeadToHeadSeasonFixture | null;
  match: HeadToHeadMatch | null;
};

function getId(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return Number(value[0]);
  }

  return Number(value);
}

function isGameType(value: unknown): value is HeadToHeadGameType {
  return (
    value === "signal" ||
    value === "memory" ||
    value === "shift"
  );
}

export default function SeasonFixturePlayPage() {
  const params = useParams();
  const { push } = useNavigation();

  const { user, loadingUser: authLoading } = useContext(UserContext)!;

  const seasonId = useMemo(
    () => getId(params?.seasonId),
    [params]
  );

  const fixtureId = useMemo(
    () => getId(params?.fixtureId),
    [params]
  );

  const [state, setState] = useState<FixtureState>({
    fixture: null,
    match: null,
  });

  const [loading, setLoading] = useState(true);
  const [entering, setEntering] = useState(false);
  const [readying, setReadying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // -------------------------------------------------
  // SEASON FIXTURE PRESENCE
  // -------------------------------------------------
  
  useEffect(() => {
    if (!user?.id || !fixtureId) {
      return;
    }
  
    let mounted = true;
  
    const sendPresenceHeartbeat = async () => {
      if (document.visibilityState !== "visible") {
        return;
      }
  
      try {
        await heartbeatHeadToHead();
      } catch (error) {
        // Presence failure must not interrupt fixture access.
        console.error(
          "Season fixture presence heartbeat failed:",
          error
        );
      }
    };
  
    // Register presence immediately.
    void sendPresenceHeartbeat();
  
    // Refresh presence every 10 seconds.
    const interval = window.setInterval(() => {
      if (mounted) {
        void sendPresenceHeartbeat();
      }
    }, 10000);
  
    // Refresh immediately when the user returns to the page.
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void sendPresenceHeartbeat();
      }
    };
  
    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );
  
    return () => {
      mounted = false;
  
      window.clearInterval(interval);
  
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [user?.id, fixtureId]);
  
  const loadFixture = useCallback(async () => {
    if (
      !seasonId ||
      Number.isNaN(seasonId) ||
      !fixtureId ||
      Number.isNaN(fixtureId)
    ) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const fixture = await getSeasonFixture(fixtureId);

      if (!fixture || typeof fixture !== "object" || !fixture.id) {
        throw new Error("The server returned an invalid fixture.");
      }
      
      setState({
        fixture,
        match: null,
      });

      /*
       * If a match already exists, retrieve it.
       *
       * This is useful when the player reloads the page after
       * entering or being made ready for the fixture.
       */
      try {
        const match = await getSeasonFixtureMatch(fixtureId);

        if (match) {
          setState((current) => ({
            ...current,
            match,
          }));
        }
      } catch {
        /*
         * No match yet is not necessarily an error.
         *
         * The player may still need to enter/ready the fixture.
         */
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load this fixture."
      );
    } finally {
      setLoading(false);
    }
  }, [seasonId, fixtureId]);

  useEffect(() => {
    loadFixture();
  }, [loadFixture]);

  const handleEnter = async () => {
    try {
      setEntering(true);
      setError(null);

      await enterSeasonFixture(fixtureId);

      /*
       * Entering a fixture may create or activate the match.
       * Fetch both again instead of assuming the backend state.
       */
      await loadFixture();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to enter this fixture."
      );
    } finally {
      setEntering(false);
    }
  };

  const handleReady = async () => {
    try {
      setReadying(true);
      setError(null);

      await readySeasonFixture(fixtureId);

      await loadFixture();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to ready this fixture."
      );
    } finally {
      setReadying(false);
    }
  };

  if (authLoading || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />

          <p className="text-sm text-gray-500 dark:text-white/40">
            Loading fixture...
          </p>
        </div>
      </main>
    );
  }

  if (!user?.id) {
    return null;
  }

  if (!state.fixture) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-5 text-gray-900 dark:bg-gray-900 dark:text-white">
        <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6 text-center dark:border-gray-800 dark:bg-gray-800">
          <ShieldAlert className="mx-auto h-8 w-8 text-gray-400 dark:text-white/25" />

          <h1 className="mt-4 text-lg font-semibold">
            Fixture unavailable
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-white/40">
            This fixture could not be loaded.
          </p>

          <button
            type="button"
            onClick={() =>
              push(`/challenges/seasons/${seasonId}`)
            }
            className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Back to season
          </button>
        </div>
      </main>
    );
  }

  const fixture = state.fixture;
  const match = state.match;

  const gameType = isGameType(fixture.game_type)
    ? fixture.game_type
    : null;

  const isPlayer =
    fixture.player_one === user.id ||
    fixture.player_two === user.id;

  const isCompleted = fixture.status === "completed";
  const isMissed = fixture.status === "missed";
  const isCancelled = fixture.status === "cancelled";
  
  const durationMinutes =
    fixture.duration_minutes ??
    (fixture.duration_seconds
      ? fixture.duration_seconds / 60
      : 0);

  /*
   * A match exists once the backend has created one.
   *
   * At that point the shared H2H screen takes over.
   */
  if (
    match &&
    gameType &&
    ["live", "active", "completed", "expired", "cancelled"].includes(
      match.status
    )
  ) {
    return (
      <main className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
        <div className="mx-auto w-full max-w-5xl px-3 py-4 sm:px-6 sm:py-6">
          <H2HMatchScreen
            matchId={match.id}
            currentUserId={user.id}
            gameType={gameType}
            onBack={() =>
              push(`/challenges/seasons/${seasonId}`)
            }
            onContinue={() =>
              push(`/challenges/seasons/${seasonId}`)
            }
            onPlayAgain={() =>
              push(`/challenges/seasons/${seasonId}`)
            }
          />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
      <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-5 sm:px-6">

        <button
          type="button"
          onClick={() =>
            push(`/challenges/seasons/${seasonId}`)
          }
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:bg-gray-700 dark:hover:text-white"
          aria-label="Back to season"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <section className="relative mt-5 overflow-hidden rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 sm:p-8">
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-indigo-600/5 blur-3xl dark:bg-indigo-600/10" />

          <div className="relative">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
                  Season fixture
                </p>

                <h1 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                  Day {fixture.season_day}
                </h1>
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-medium uppercase tracking-wider text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white/50">
                {gameType ?? "Game"}
              </div>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                <p className="text-xs text-gray-400 dark:text-white/30">
                  Fixture
                </p>

                <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
                  #{fixture.fixture_number}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                <p className="text-xs text-gray-400 dark:text-white/30">
                  Status
                </p>

                <p className="mt-1 text-sm font-medium capitalize text-gray-900 dark:text-white">
                  {fixture.status}
                </p>
              </div>
            </div>

            {/* Players */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                <p className="text-xs font-medium text-gray-400 dark:text-white/35">
                  Player 1
                </p>
            
                <p className="mt-2 truncate text-base font-semibold text-gray-900 dark:text-white">
                  {fixture.player_one_username || "Unknown player"}
                </p>
            
                <p className="mt-1 text-xs text-gray-400 dark:text-white/35">
                  {fixture.player_one_points} points
                </p>
              </div>
            
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                <p className="text-xs font-medium text-gray-400 dark:text-white/35">
                  Player 2
                </p>
            
                <p className="mt-2 truncate text-base font-semibold text-gray-900 dark:text-white">
                  {fixture.player_two_username || "Unknown player"}
                </p>
            
                <p className="mt-1 text-xs text-gray-400 dark:text-white/35">
                  {fixture.player_two_points} points
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/[0.05]">
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                Allocated match duration
              </p>
            
              <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {durationMinutes} minutes
              </p>
            
              <p className="mt-1 text-xs text-gray-500 dark:text-white/40">
                Your match has a fixed gameplay time limit.
              </p>
            </div>
  
            <div className="mt-4 flex items-center justify-between rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <div>
                <p className="text-xs text-gray-400 dark:text-white/35">
                  Opponent availability
                </p>
            
                <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                  {fixture.opponent_online
                    ? "Online now"
                    : "Currently offline"}
                </p>
              </div>
            
              <span
                className={`h-3 w-3 rounded-full ${
                  fixture.opponent_online
                    ? "bg-emerald-500"
                    : "bg-gray-400"
                }`}
              />
            </div>

            {error && (
              <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-500/15 dark:bg-red-500/[0.05] dark:text-red-300">
                {error}
              </div>
            )}

            {!isPlayer && (
              <div className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white/40">
                You are not a participant in this fixture.
              </div>
            )}

            {isCompleted && (
              <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/15 dark:bg-emerald-500/[0.05]">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />

                <div>
                  <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                    Fixture completed
                  </p>

                  <p className="mt-1 text-xs text-gray-500 dark:text-white/35">
                    The result has been recorded by the season.
                  </p>
                </div>
              </div>
            )}

            {(isMissed || isCancelled) && (
              <div className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Fixture {fixture.status}
                </p>

                <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/35">
                  This fixture is no longer available for play.
                </p>
              </div>
            )}

            {isPlayer &&
              !isCompleted &&
              !isMissed &&
              !isCancelled &&
              !match && (
                <div className="mt-6">
                  <p className="text-sm leading-6 text-gray-500 dark:text-white/45">
                    Enter this fixture when you are ready. The match
                    is created and managed by the server.
                  </p>

                  <button
                    type="button"
                    onClick={handleEnter}
                    disabled={entering}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {entering ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                    Enter Fixture
                  </button>
                </div>
              )}

            {isPlayer &&
              !isCompleted &&
              !isMissed &&
              !isCancelled &&
              match && (
                <div className="mt-6">
                  <p className="text-sm leading-6 text-gray-500 dark:text-white/45">
                    Your match is ready. Confirm that you are ready
                    to play.
                  </p>

                  <button
                    type="button"
                    onClick={handleReady}
                    disabled={readying}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {readying ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Ready
                  </button>
                </div>
              )}
          </div>
        </section>
      </div>
    </main>
  );
}