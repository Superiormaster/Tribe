import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useContext,
} from "react";

import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  ArrowLeft,
  CheckCircle2,
  Play,
  ShieldAlert,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import H2HMatchScreen from "@/components/challenges/head-to-head/H2HMatchScreen";
import { UserContext } from "@/components/UserContext";

import {
  getSeasonFixture,
  enterSeasonFixture,
  readySeasonFixture,
  getSeasonFixtureMatch,
} from "@/lib/challenges/seasons";

import { heartbeatHeadToHead } from "@/lib/challenges/headToHead";

import type {
  HeadToHeadGameType,
  HeadToHeadMatch,
  HeadToHeadSeasonFixture,
} from "@/utils/types/challenges";

type FixtureState = {
  fixture: HeadToHeadSeasonFixture | null;
  match: HeadToHeadMatch | null;
};

interface SeasonFixturePlayPageProps {
  seasonId?: string | number;
  fixtureId?: string | number;
}

function getId(value?: string | number | null): number {
  if (value === undefined || value === null || value === "") {
    return NaN;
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

function getErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return fallback;
}

export default function SeasonFixturePlayPage({
  seasonId: seasonIdProp,
  fixtureId: fixtureIdProp,
}: SeasonFixturePlayPageProps) {
  const { push } = useNavigation();

  const { user, loadingUser: authLoading } = useContext(UserContext)!;

  const seasonId = useMemo(
    () => getId(seasonIdProp),
    [seasonIdProp]
  );

  const fixtureId = useMemo(
    () => getId(fixtureIdProp),
    [fixtureIdProp]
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
    if (!user?.id || !fixtureId || Number.isNaN(fixtureId)) {
      return;
    }

    let mounted = true;

    const sendPresenceHeartbeat = async () => {
      if (AppState.currentState !== "active") {
        return;
      }

      try {
        await heartbeatHeadToHead();
      } catch (error: unknown) {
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
    const interval = setInterval(() => {
      if (mounted && AppState.currentState === "active") {
        void sendPresenceHeartbeat();
      }
    }, 10000);

    // Refresh immediately when the user returns to the app.
    const appStateSubscription = AppState.addEventListener(
      "change",
      (nextAppState) => {
        if (mounted && nextAppState === "active") {
          void sendPresenceHeartbeat();
        }
      }
    );

    return () => {
      mounted = false;

      clearInterval(interval);
      appStateSubscription.remove();
    };
  }, [user?.id, fixtureId]);

  // -------------------------------------------------
  // LOAD FIXTURE
  // -------------------------------------------------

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
    } catch (err: unknown) {
      setError(
        getErrorMessage(err, "Unable to load this fixture.")
      );
    } finally {
      setLoading(false);
    }
  }, [seasonId, fixtureId]);

  useEffect(() => {
    void loadFixture();
  }, [loadFixture]);

  // -------------------------------------------------
  // ENTER FIXTURE
  // -------------------------------------------------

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
    } catch (err: unknown) {
      setError(
        getErrorMessage(err, "Unable to enter this fixture.")
      );
    } finally {
      setEntering(false);
    }
  };

  // -------------------------------------------------
  // READY FIXTURE
  // -------------------------------------------------

  const handleReady = async () => {
    try {
      setReadying(true);
      setError(null);

      await readySeasonFixture(fixtureId);

      await loadFixture();
    } catch (err: unknown) {
      setError(
        getErrorMessage(err, "Unable to ready this fixture.")
      );
    } finally {
      setReadying(false);
    }
  };

  // -------------------------------------------------
  // LOADING
  // -------------------------------------------------

  if (authLoading || loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900">
        <ActivityIndicator size="large" color="#4F46E5" />

        <Text className="mt-3 text-sm text-gray-500 dark:text-white/40">
          Loading fixture...
        </Text>
      </View>
    );
  }

  if (!user?.id) {
    return null;
  }

  // -------------------------------------------------
  // FIXTURE UNAVAILABLE
  // -------------------------------------------------

  if (!state.fixture) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-5 dark:bg-gray-900">
        <View className="w-full max-w-md items-center rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-800">
          <ShieldAlert
            size={32}
            color="#9CA3AF"
          />

          <Text className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
            Fixture unavailable
          </Text>

          <Text className="mt-2 text-center text-sm leading-6 text-gray-500 dark:text-white/40">
            This fixture could not be loaded.
          </Text>

          <Pressable
            onPress={() =>
              push(`/challenges/seasons/${seasonId}`)
            }
            className="mt-6 rounded-xl bg-indigo-600 px-5 py-3"
          >
            <Text className="text-sm font-semibold text-white">
              Back to season
            </Text>
          </Pressable>
        </View>
      </View>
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
      <View className="flex-1 bg-gray-50 dark:bg-gray-900">
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            width: "100%",
            maxWidth: 1024,
            alignSelf: "center",
            paddingHorizontal: 12,
            paddingVertical: 16,
          }}
        >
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
        </ScrollView>
      </View>
    );
  }

  // -------------------------------------------------
  // FIXTURE DETAILS
  // -------------------------------------------------

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 20,
        paddingBottom: 64,
      }}
    >
      <View className="w-full max-w-2xl self-center">
        {/* Back button */}
        <Pressable
          onPress={() =>
            push(`/challenges/seasons/${seasonId}`)
          }
          accessibilityRole="button"
          accessibilityLabel="Back to season"
          className="h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
        >
          <ArrowLeft
            size={20}
            color="#6B7280"
          />
        </Pressable>

        <View className="mt-5 overflow-hidden rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          {/* Header */}
          <View className="flex-row items-center justify-between gap-4">
            <View className="flex-1">
              <Text className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                Season fixture
              </Text>

              <Text className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                Day {fixture.season_day}
              </Text>
            </View>

            <View className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800">
              <Text className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-white/50">
                {gameType ?? "Game"}
              </Text>
            </View>
          </View>

          {/* Fixture information */}
          <View className="mt-8 flex-row gap-3">
            <View className="flex-1 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <Text className="text-xs text-gray-400 dark:text-white/30">
                Fixture
              </Text>

              <Text className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
                #{fixture.fixture_number}
              </Text>
            </View>

            <View className="flex-1 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <Text className="text-xs text-gray-400 dark:text-white/30">
                Status
              </Text>

              <Text className="mt-1 text-sm font-medium capitalize text-gray-900 dark:text-white">
                {fixture.status}
              </Text>
            </View>
          </View>

          {/* Players */}
          <View className="mt-5 flex-row gap-3">
            <View className="flex-1 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <Text className="text-xs font-medium text-gray-400 dark:text-white/35">
                Player 1
              </Text>

              <Text
                numberOfLines={1}
                className="mt-2 text-base font-semibold text-gray-900 dark:text-white"
              >
                {fixture.player_one_username || "Unknown player"}
              </Text>

              <Text className="mt-1 text-xs text-gray-400 dark:text-white/35">
                {fixture.player_one_points} points
              </Text>
            </View>

            <View className="flex-1 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <Text className="text-xs font-medium text-gray-400 dark:text-white/35">
                Player 2
              </Text>

              <Text
                numberOfLines={1}
                className="mt-2 text-base font-semibold text-gray-900 dark:text-white"
              >
                {fixture.player_two_username || "Unknown player"}
              </Text>

              <Text className="mt-1 text-xs text-gray-400 dark:text-white/35">
                {fixture.player_two_points} points
              </Text>
            </View>
          </View>

          {/* Match duration */}
          <View className="mt-5 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/[0.05]">
            <Text className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              Allocated match duration
            </Text>

            <Text className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {durationMinutes} minutes
            </Text>

            <Text className="mt-1 text-xs text-gray-500 dark:text-white/40">
              Your match has a fixed gameplay time limit.
            </Text>
          </View>

          {/* Opponent availability */}
          <View className="mt-4 flex-row items-center justify-between rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
            <View>
              <Text className="text-xs text-gray-400 dark:text-white/35">
                Opponent availability
              </Text>

              <Text className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                {fixture.opponent_online
                  ? "Online now"
                  : "Currently offline"}
              </Text>
            </View>

            <View
              className={`h-3 w-3 rounded-full ${
                fixture.opponent_online
                  ? "bg-emerald-500"
                  : "bg-gray-400"
              }`}
            />
          </View>

          {/* Error */}
          {error && (
            <View className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-500/15 dark:bg-red-500/[0.05]">
              <Text className="text-sm text-red-600 dark:text-red-300">
                {error}
              </Text>
            </View>
          )}

          {/* Non-participant */}
          {!isPlayer && (
            <View className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <Text className="text-sm text-gray-500 dark:text-white/40">
                You are not a participant in this fixture.
              </Text>
            </View>
          )}

          {/* Completed */}
          {isCompleted && (
            <View className="mt-6 flex-row items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/15 dark:bg-emerald-500/[0.05]">
              <CheckCircle2
                size={20}
                color="#059669"
              />

              <View className="flex-1">
                <Text className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                  Fixture completed
                </Text>

                <Text className="mt-1 text-xs text-gray-500 dark:text-white/35">
                  The result has been recorded by the season.
                </Text>
              </View>
            </View>
          )}

          {/* Missed or cancelled */}
          {(isMissed || isCancelled) && (
            <View className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <Text className="text-sm font-medium text-gray-900 dark:text-white">
                Fixture {fixture.status}
              </Text>

              <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/35">
                This fixture is no longer available for play.
              </Text>
            </View>
          )}

          {/* Enter fixture */}
          {isPlayer &&
            !isCompleted &&
            !isMissed &&
            !isCancelled &&
            !match && (
              <View className="mt-6">
                <Text className="text-sm leading-6 text-gray-500 dark:text-white/45">
                  Enter this fixture when you are ready. The match
                  is created and managed by the server.
                </Text>

                <Pressable
                  onPress={handleEnter}
                  disabled={entering}
                  className={`mt-5 min-h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 ${
                    entering ? "opacity-50" : "active:bg-indigo-700"
                  }`}
                >
                  {entering ? (
                    <ActivityIndicator
                      size="small"
                      color="#FFFFFF"
                    />
                  ) : (
                    <Play
                      size={16}
                      color="#FFFFFF"
                    />
                  )}

                  <Text className="text-sm font-semibold text-white">
                    Enter Fixture
                  </Text>
                </Pressable>
              </View>
            )}

          {/* Ready */}
          {isPlayer &&
            !isCompleted &&
            !isMissed &&
            !isCancelled &&
            match && (
              <View className="mt-6">
                <Text className="text-sm leading-6 text-gray-500 dark:text-white/45">
                  Your match is ready. Confirm that you are ready
                  to play.
                </Text>

                <Pressable
                  onPress={handleReady}
                  disabled={readying}
                  className={`mt-5 min-h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 ${
                    readying ? "opacity-50" : "active:bg-indigo-700"
                  }`}
                >
                  {readying ? (
                    <ActivityIndicator
                      size="small"
                      color="#FFFFFF"
                    />
                  ) : (
                    <CheckCircle2
                      size={16}
                      color="#FFFFFF"
                    />
                  )}

                  <Text className="text-sm font-semibold text-white">
                    Ready
                  </Text>
                </Pressable>
              </View>
            )}
        </View>
      </View>
    </ScrollView>
  );
}