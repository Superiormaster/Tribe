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
  LogIn,
  LogOut,
  RefreshCw,
  Trophy,
  AlertTriangle,
  Clock,
} from "lucide-react-native";
import { useLocalSearchParams } from "expo-router";

import { useNavigation } from "@/utils/useNavigation";

import ChallengeAd from "@/components/challenges/ChallengeAd";

import SeasonHeader from "@/components/challenges/seasons/SeasonHeader";
import SeasonStatus from "@/components/challenges/seasons/SeasonStatus";
import SeasonPlayers from "@/components/challenges/seasons/SeasonPlayers";
import SeasonFixtureList from "@/components/challenges/seasons/SeasonFixtureList";
import SeasonLeaderboard from "@/components/challenges/seasons/SeasonLeaderboard";
import SeasonRewards from "@/components/challenges/seasons/SeasonRewards";
import SeasonManagement from "@/components/challenges/seasons/SeasonManagement";

import { useChallengeSeason } from "@/hooks/challenges/useChallengeSeason";
import { useChallengeSeasonManagement } from "@/hooks/challenges/useChallengeSeasonManagement";

import {
  getSeasonFixtures,
  getSeasonRewards,
  getMySeasonReward,
  getMySeasonPlayer,
  getSeasonPlayers,
  joinChallengeSeason,
  withdrawFromChallengeSeason,
} from "@/lib/challenges/seasons";

import { getSeasonLeaderboard } from "@/lib/challenges/leaderboard";

import { UserContext } from "@/components/UserContext";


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

export default function SeasonDetailPage() {
  const { push } = useNavigation();

  const { user, loadingUser: authLoading } = useContext(UserContext)!;

  // Read the season ID from the Expo Router URL.
  const { seasonId: routeSeasonId } = useLocalSearchParams<{
    seasonId?: string | string[];
  }>();
  
  const routeId = Array.isArray(routeSeasonId)
    ? routeSeasonId[0]
    : routeSeasonId;
  
  const seasonId = Number(routeId);
  
  const validSeasonId =
    Number.isSafeInteger(seasonId) && seasonId > 0;

  const [players, setPlayers] = useState<any[]>([]);

  const {
    season,
    loading: seasonLoading,
    error: seasonError,
    refetch: refetchSeason,
  } = useChallengeSeason({
    seasonId,
  });

  const {
    open,
    lock,
    start,
    complete,
    cancel,
    loading: managementLoading,
  } = useChallengeSeasonManagement(seasonId);

  const [player, setPlayer] = useState<any>(null);
  const [fixtures, setFixtures] = useState<any[]>([]);
  const [leaderboard, setLeaderboard] = useState<any>(null);
  const [rewards, setRewards] = useState<any[]>([]);
  const [myReward, setMyReward] = useState<any>(null);

  const [dataLoading, setDataLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // ----------------------------------------------------------
  // AUTOMATIC LEADERBOARD REFRESH
  // ----------------------------------------------------------

  useEffect(() => {
    if (
      !seasonId ||
      Number.isNaN(seasonId) ||
      !user?.id
    ) {
      return;
    }

    let active = true;

    const refreshLeaderboard = async () => {
      try {
        const data = await getSeasonLeaderboard(seasonId);

        if (active) {
          setLeaderboard(data ?? null);
        }
      } catch {
        // Keep the last successfully loaded leaderboard.
      }
    };

    // Fetch immediately.
    void refreshLeaderboard();

    // Keep standings updated while the app is active.
    const interval = setInterval(() => {
      if (active && AppState.currentState === "active") {
        void refreshLeaderboard();
      }
    }, 10000);

    // Refresh when the user returns to the app.
    const appStateSubscription = AppState.addEventListener(
      "change",
      (nextAppState) => {
        if (active && nextAppState === "active") {
          void refreshLeaderboard();
        }
      }
    );

    return () => {
      active = false;
      clearInterval(interval);
      appStateSubscription.remove();
    };
  }, [seasonId, user?.id]);

  // ----------------------------------------------------------
  // LOAD SEASON DATA
  // ----------------------------------------------------------

  const loadSeasonData = useCallback(async () => {
    if (
      !seasonId ||
      Number.isNaN(seasonId) ||
      !user?.id
    ) {
      return;
    }

    try {
      setDataLoading(true);
      setActionError(null);

      const results = await Promise.allSettled([
        getMySeasonPlayer(seasonId),
        getSeasonPlayers(seasonId),
        getSeasonFixtures(seasonId),
        getSeasonLeaderboard(seasonId),
        getSeasonRewards(seasonId),
        getMySeasonReward(seasonId),
      ]);

      const [
        playerResult,
        playersResult,
        fixturesResult,
        leaderboardResult,
        rewardsResult,
        myRewardResult,
      ] = results;

      if (playerResult.status === "fulfilled") {
        setPlayer(playerResult.value ?? null);
      } else {
        setPlayer(null);
      }

      if (playersResult.status === "fulfilled") {
        setPlayers(
          Array.isArray(playersResult.value)
            ? playersResult.value
            : []
        );
      } else {
        setPlayers([]);
      }

      if (fixturesResult.status === "fulfilled") {
        setFixtures(
          Array.isArray(fixturesResult.value)
            ? fixturesResult.value
            : []
        );
      } else {
        setFixtures([]);
      }

      if (leaderboardResult.status === "fulfilled") {
        setLeaderboard(leaderboardResult.value ?? null);
      } else {
        setLeaderboard(null);
      }

      if (rewardsResult.status === "fulfilled") {
        setRewards(
          Array.isArray(rewardsResult.value)
            ? rewardsResult.value
            : []
        );
      } else {
        setRewards([]);
      }

      if (myRewardResult.status === "fulfilled") {
        setMyReward(myRewardResult.value ?? null);
      } else {
        setMyReward(null);
      }
    } catch (error: unknown) {
      setActionError(
        getErrorMessage(error, "Unable to load season data.")
      );
    } finally {
      setDataLoading(false);
    }
  }, [seasonId, user?.id]);

  useEffect(() => {
    void loadSeasonData();
  }, [loadSeasonData]);

  // ----------------------------------------------------------
  // REFRESH
  // ----------------------------------------------------------

  const refresh = async () => {
    setActionError(null);

    await Promise.all([
      refetchSeason(),
      loadSeasonData(),
    ]);
  };

  // ----------------------------------------------------------
  // JOIN SEASON
  // ----------------------------------------------------------

  const handleJoin = async () => {
    try {
      setActionLoading(true);
      setActionError(null);

      await joinChallengeSeason(seasonId);

      await refresh();
    } catch (error: unknown) {
      setActionError(
        getErrorMessage(error, "Unable to join this season.")
      );
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------------
  // WITHDRAW FROM SEASON
  // ----------------------------------------------------------

  const handleWithdraw = async () => {
    try {
      setActionLoading(true);
      setActionError(null);

      await withdrawFromChallengeSeason(seasonId);

      await refresh();
    } catch (error: unknown) {
      setActionError(
        getErrorMessage(error, "Unable to withdraw from this season.")
      );
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------------
  // LOADING
  // ----------------------------------------------------------

  if (authLoading || seasonLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900">
        <ActivityIndicator
          size="large"
          color="#4F46E5"
        />

        <Text className="mt-3 text-sm text-gray-500 dark:text-white/40">
          Loading season...
        </Text>
      </View>
    );
  }
  
  if (!validSeasonId) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-5 dark:bg-gray-900">
        <Text className="text-lg font-semibold text-gray-900 dark:text-white">
          Invalid season
        </Text>
  
        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          The season ID is missing or invalid.
        </Text>
  
        <Pressable
          onPress={() => push("/challenges/seasons")}
          className="mt-5 rounded-xl bg-indigo-600 px-5 py-3"
        >
          <Text className="font-semibold text-white">
            Back to seasons
          </Text>
        </Pressable>
      </View>
    );
  }

  // ----------------------------------------------------------
  // SEASON UNAVAILABLE
  // ----------------------------------------------------------

  if (seasonError || !season) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-5 dark:bg-gray-900">
        <View className="w-full max-w-md items-center rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-800">
          <Trophy
            size={32}
            color="#9CA3AF"
          />

          <Text className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
            Season unavailable
          </Text>

          <Text className="mt-2 text-center text-sm leading-6 text-gray-500 dark:text-white/40">
            {seasonError || "This season could not be loaded."}
          </Text>

          <Pressable
            onPress={() => push("/challenges/seasons")}
            className="mt-6 rounded-xl bg-indigo-600 px-5 py-3"
          >
            <Text className="text-sm font-semibold text-white">
              Back to seasons
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // ----------------------------------------------------------
  // AUTHENTICATION
  // ----------------------------------------------------------

  if (!user?.id) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-5 dark:bg-gray-900">
        <View className="w-full max-w-md items-center rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-800">
          <Text className="text-lg font-semibold text-gray-900 dark:text-white">
            Sign in required
          </Text>

          <Text className="mt-2 text-center text-sm leading-6 text-gray-500 dark:text-white/40">
            Please sign in to view this season.
          </Text>
        </View>
      </View>
    );
  }

  // ----------------------------------------------------------
  // SEASON STATE
  // ----------------------------------------------------------

  const isCreator = user.id === season.created_by;

  const isParticipant =
    player?.status === "active" ||
    player?.status === "completed";

  const canJoin =
    season.status === "open" &&
    !isParticipant;

  const canWithdraw =
    season.status === "open" &&
    player?.status === "active";

  // ----------------------------------------------------------
  // MAIN SCREEN
  // ----------------------------------------------------------

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 20,
        paddingBottom: 64,
      }}
    >
      <View className="w-full max-w-6xl self-center">

        {/* Navigation */}
        <View className="mb-5 flex-row items-center justify-between">
          <Pressable
            onPress={() => push("/challenges/seasons")}
            accessibilityRole="button"
            accessibilityLabel="Back to seasons"
            className="h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
          >
            <ArrowLeft
              size={20}
              color="#6B7280"
            />
          </Pressable>

          <Pressable
            onPress={refresh}
            disabled={dataLoading}
            accessibilityRole="button"
            accessibilityLabel="Refresh season"
            className="h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
          >
            <RefreshCw
              size={16}
              color="#9CA3AF"
            />
          </Pressable>
        </View>

        {/* Header */}
        <SeasonHeader season={season} />

        {/* Status */}
        <View className="mt-5">
          <SeasonStatus status={season.status} />
        </View>

        {/* Season Timeout Notice */}
        {season.timeout_notice && (
          <View className="mt-5 overflow-hidden rounded-3xl border border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/[0.06]">

            {/* Notice header */}
            <View className="flex-row items-start gap-3 border-b border-amber-200 px-5 py-4 dark:border-amber-500/15">
              <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-500/10">
                <AlertTriangle
                  size={20}
                  color="#B45309"
                />
              </View>

              <View className="min-w-0 flex-1">
                <Text className="font-semibold text-amber-900 dark:text-amber-300">
                  {season.timeout_notice.title || "Season ended"}
                </Text>

                <Text className="mt-1 text-xs font-medium uppercase tracking-wider text-amber-700/70 dark:text-amber-400/60">
                  Season deadline reached
                </Text>
              </View>

              <Clock
                size={20}
                color="#D97706"
              />
            </View>

            {/* Notice message */}
            <View className="px-5 py-5">
              <Text className="text-sm leading-7 text-amber-900/90 dark:text-amber-100/80">
                {season.timeout_notice.message}
              </Text>

              {/* Timeout details */}
              <View className="mt-5 flex-row flex-wrap gap-3">

                <View className="w-[48%] flex-1 rounded-2xl border border-amber-200 bg-white/70 p-4 dark:border-amber-500/10 dark:bg-black/10">
                  <Text className="text-xs font-medium text-amber-700/70 dark:text-amber-400/60">
                    Match activity
                  </Text>

                  <Text className="mt-1 text-sm font-semibold text-amber-950 dark:text-amber-200">
                    {season.timeout_notice.played_matches
                      ? "Matches were played"
                      : "No matches were played"}
                  </Text>
                </View>

                <View className="w-[48%] flex-1 rounded-2xl border border-amber-200 bg-white/70 p-4 dark:border-amber-500/10 dark:bg-black/10">
                  <Text className="text-xs font-medium text-amber-700/70 dark:text-amber-400/60">
                    Season points
                  </Text>

                  <Text className="mt-1 text-sm font-semibold text-amber-950 dark:text-amber-200">
                    {season.timeout_notice.points_finalized
                      ? "Finalized"
                      : "No points awarded"}
                  </Text>
                </View>

                <View className="w-[48%] flex-1 rounded-2xl border border-amber-200 bg-white/70 p-4 dark:border-amber-500/10 dark:bg-black/10">
                  <Text className="text-xs font-medium text-amber-700/70 dark:text-amber-400/60">
                    TRBC eligibility
                  </Text>

                  <Text className="mt-1 text-sm font-semibold text-red-700 dark:text-red-400">
                    Not eligible
                  </Text>
                </View>

                <View className="w-[48%] flex-1 rounded-2xl border border-amber-200 bg-white/70 p-4 dark:border-amber-500/10 dark:bg-black/10">
                  <Text className="text-xs font-medium text-amber-700/70 dark:text-amber-400/60">
                    TRBC distribution
                  </Text>

                  <Text className="mt-1 text-sm font-semibold text-red-700 dark:text-red-400">
                    No rewards distributed
                  </Text>
                </View>
              </View>

              {/* Important explanation */}
              <View className="mt-4 flex-row items-start gap-2 rounded-xl bg-amber-100/70 px-4 py-3 dark:bg-amber-500/[0.08]">
                <AlertTriangle
                  size={16}
                  color="#B45309"
                />

                <Text className="flex-1 text-xs leading-6 text-amber-900/80 dark:text-amber-200/70">
                  This season was finalized because its scheduled
                  deadline passed. The timeout completion does not
                  qualify for TRBC rewards. Only applicable season
                  points are retained.
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Advertisement */}
        <View className="my-6">
          <ChallengeAd />
        </View>

        {/* Join / withdraw */}
        {(canJoin || canWithdraw) && (
          <View className="mt-5 rounded-3xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-400/15 dark:bg-indigo-500/[0.05]">
            <View className="gap-4">
              <View>
                <Text className="font-semibold text-gray-900 dark:text-white">
                  {canJoin
                    ? "Enter this season"
                    : "Your season entry"}
                </Text>

                <Text className="mt-1 text-sm text-gray-500 dark:text-white/40">
                  {canJoin
                    ? "Join the competition and receive your scheduled fixtures."
                    : "You are currently registered for this season."}
                </Text>
              </View>

              {canJoin && (
                <Pressable
                  onPress={handleJoin}
                  disabled={actionLoading}
                  className={`min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 ${
                    actionLoading ? "opacity-50" : "active:bg-indigo-700"
                  }`}
                >
                  {actionLoading ? (
                    <ActivityIndicator
                      size="small"
                      color="#FFFFFF"
                    />
                  ) : (
                    <LogIn
                      size={16}
                      color="#FFFFFF"
                    />
                  )}

                  <Text className="text-sm font-semibold text-white">
                    Join Season
                  </Text>
                </Pressable>
              )}

              {canWithdraw && (
                <Pressable
                  onPress={handleWithdraw}
                  disabled={actionLoading}
                  className={`min-h-12 flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 dark:border-gray-700 dark:bg-gray-800 ${
                    actionLoading ? "opacity-50" : "active:bg-gray-50"
                  }`}
                >
                  {actionLoading ? (
                    <ActivityIndicator
                      size="small"
                      color="#6B7280"
                    />
                  ) : (
                    <LogOut
                      size={16}
                      color="#6B7280"
                    />
                  )}

                  <Text className="text-sm font-medium text-gray-600 dark:text-white/60">
                    Withdraw
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        )}

        {/* Error */}
        {actionError && (
          <View className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-500/20 dark:bg-red-500/[0.05]">
            <Text className="text-sm text-red-600 dark:text-red-300">
              {actionError}
            </Text>
          </View>
        )}

        {/* Players */}
        <View className="mt-6">
          <SeasonPlayers
            players={players}
            currentUserId={user.id}
            loading={dataLoading}
          />

          {/* Season management */}
          {isCreator && (
            <View className="mt-6">
              <SeasonManagement
                season={season}
                currentUserId={user.id}
                onOpen={async () => {
                  await open();
                  await refresh();
                }}
                onLock={async () => {
                  await lock();
                  await refresh();
                }}
                onStart={async () => {
                  await start();
                  await refresh();
                }}
                onComplete={async () => {
                  await complete();
                  await refresh();
                }}
                onCancel={async () => {
                  await cancel();
                  await refresh();
                }}
                loading={managementLoading}
              />
            </View>
          )}
        </View>

        {/* Advertisement */}
        <View className="my-6">
          <ChallengeAd />
        </View>

        {/* Fixtures */}
        <View>
          <SeasonFixtureList
            fixtures={fixtures}
            currentUserId={user.id}
            loading={dataLoading}
            onEnter={(fixture) =>
              push(
                `/challenges/seasons/${season.id}/play/${fixture.id}`
              )
            }
          />
        </View>

        {/* Advertisement */}
        <View className="my-6">
          <ChallengeAd />
        </View>

        {/* Leaderboard */}
        <View className="mt-8">
          <SeasonLeaderboard
            leaderboard={leaderboard}
            players={players}
            currentUserId={user.id}
            loading={dataLoading}
          />
        </View>

        {/* Advertisement */}
        <View className="my-6">
          <ChallengeAd />
        </View>

        {/* Rewards */}
        <View className="mt-8">
          <SeasonRewards
            rewards={rewards}
            currentUserId={user.id}
            currentUser={player}
            seasonCompleted={season.status === "completed"}
            rewardEligible={season.reward_eligible !== false}
            loading={dataLoading}
            myReward={myReward}
          />
        </View>
      </View>
    </ScrollView>
  );
}