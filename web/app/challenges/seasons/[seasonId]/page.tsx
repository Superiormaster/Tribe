"use client";

import { useCallback, useEffect, useMemo, useState, useContext } from "react";
import { useParams } from "next/navigation";
import { useNavigation } from "@/utils/useNavigation";
import {
  ArrowLeft,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Trophy,
  AlertTriangle,
  Clock,
} from "lucide-react";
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

export default function SeasonDetailPage() {
  const params = useParams();
  const { push } = useNavigation();

  const { user, loadingUser: authLoading } = useContext(UserContext)!;
  const [players, setPlayers] = useState<any[]>([]);

  const seasonId = useMemo(() => {
    const value = params?.seasonId;

    if (Array.isArray(value)) {
      return Number(value[0]);
    }

    return Number(value);
  }, [params]);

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
  // Automatically refresh season leaderboard
  // ----------------------------------------------------------
  
  useEffect(() => {
    if (!seasonId || !user?.id) {
      return;
    }
  
    let active = true;
  
    const refreshLeaderboard = async () => {
      try {
        const data = await getSeasonLeaderboard(seasonId);
  
        if (active) {
          setLeaderboard(data ?? null);
        }
      } catch (error) {
        // Keep the last successfully loaded leaderboard.
      }
    };
  
    // Fetch immediately.
    void refreshLeaderboard();
  
    // Keep the standings updated while the page is open.
    const interval = window.setInterval(
      refreshLeaderboard,
      10000
    );
  
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [seasonId, user?.id]);
  
  const loadSeasonData = useCallback(async () => {
    if (!seasonId || Number.isNaN(seasonId) || !user?.id) {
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
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to load season data."
      );
    } finally {
      setDataLoading(false);
    }
  }, [seasonId, user?.id]);

  useEffect(() => {
    loadSeasonData();
  }, [loadSeasonData]);

  const refresh = async () => {
    setActionError(null);

    await Promise.all([
      refetchSeason(),
      loadSeasonData(),
    ]);
  };

  const handleJoin = async () => {
    try {
      setActionLoading(true);
      setActionError(null);

      await joinChallengeSeason(seasonId);

      await refresh();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to join this season."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleWithdraw = async () => {
    try {
      setActionLoading(true);
      setActionError(null);

      await withdrawFromChallengeSeason(seasonId);

      await refresh();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to withdraw from this season."
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (authLoading || seasonLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />

          <p className="text-sm text-gray-500 dark:text-white/40">
            Loading season...
          </p>
        </div>
      </main>
    );
  }

  if (seasonError || !season) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-5 text-gray-900 dark:bg-gray-900 dark:text-white">
        <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6 text-center dark:border-gray-800 dark:bg-gray-800">
          <Trophy className="mx-auto h-8 w-8 text-gray-400 dark:text-white/25" />

          <h1 className="mt-4 text-lg font-semibold">
            Season unavailable
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-white/40">
            {seasonError || "This season could not be loaded."}
          </p>

          <button
            type="button"
            onClick={() => push("/challenges/seasons")}
            className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Back to seasons
          </button>
        </div>
      </main>
    );
  }

  if (!user?.id) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-5 text-gray-900 dark:bg-gray-900 dark:text-white">
        <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6 text-center dark:border-gray-800 dark:bg-gray-800">
          <h1 className="text-lg font-semibold">
            Sign in required
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-white/40">
            Please sign in to view this season.
          </p>
        </div>
      </main>
    );
  }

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

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-5 sm:px-6 lg:px-8">

        {/* Navigation */}
        <div className="mb-5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => push("/challenges/seasons")}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:bg-gray-700 dark:hover:text-white"
            aria-label="Back to seasons"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={refresh}
            disabled={dataLoading}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-400 transition hover:bg-gray-50 hover:text-gray-900 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-white/50 dark:hover:bg-gray-700 dark:hover:text-white"
            aria-label="Refresh season"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                dataLoading ? "animate-spin" : ""
              }`}
            />
          </button>
        </div>

        {/* Header */}
        <SeasonHeader season={season} />

        {/* Status */}
        <section className="mt-5">
          <SeasonStatus status={season.status} />
        </section>
        
        {/* Season Timeout Notice */}
        {season.timeout_notice && (
          <section className="mt-5">
            <div className="overflow-hidden rounded-3xl border border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/[0.06]">
        
              {/* Notice header */}
              <div className="flex items-start gap-3 border-b border-amber-200 px-5 py-4 dark:border-amber-500/15 sm:px-6">
        
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
                  <AlertTriangle className="h-5 w-5" />
                </div>
        
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold text-amber-900 dark:text-amber-300">
                    {season.timeout_notice.title || "Season ended"}
                  </h2>
        
                  <p className="mt-1 text-xs font-medium uppercase tracking-wider text-amber-700/70 dark:text-amber-400/60">
                    Season deadline reached
                  </p>
                </div>
        
                <Clock className="mt-1 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              </div>
        
              {/* Notice message */}
              <div className="px-5 py-5 sm:px-6">
        
                <p className="text-sm leading-7 text-amber-900/90 dark:text-amber-100/80">
                  {season.timeout_notice.message}
                </p>
        
                {/* Timeout details */}
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
        
                  <div className="rounded-2xl border border-amber-200 bg-white/70 p-4 dark:border-amber-500/10 dark:bg-black/10">
                    <p className="text-xs font-medium text-amber-700/70 dark:text-amber-400/60">
                      Match activity
                    </p>
        
                    <p className="mt-1 text-sm font-semibold text-amber-950 dark:text-amber-200">
                      {season.timeout_notice.played_matches
                        ? "Matches were played"
                        : "No matches were played"}
                    </p>
                  </div>
        
                  <div className="rounded-2xl border border-amber-200 bg-white/70 p-4 dark:border-amber-500/10 dark:bg-black/10">
                    <p className="text-xs font-medium text-amber-700/70 dark:text-amber-400/60">
                      Season points
                    </p>
        
                    <p className="mt-1 text-sm font-semibold text-amber-950 dark:text-amber-200">
                      {season.timeout_notice.points_finalized
                        ? "Finalized"
                        : "No points awarded"}
                    </p>
                  </div>
        
                  <div className="rounded-2xl border border-amber-200 bg-white/70 p-4 dark:border-amber-500/10 dark:bg-black/10">
                    <p className="text-xs font-medium text-amber-700/70 dark:text-amber-400/60">
                      TRBC eligibility
                    </p>
        
                    <p className="mt-1 text-sm font-semibold text-red-700 dark:text-red-400">
                      Not eligible
                    </p>
                  </div>
        
                  <div className="rounded-2xl border border-amber-200 bg-white/70 p-4 dark:border-amber-500/10 dark:bg-black/10">
                    <p className="text-xs font-medium text-amber-700/70 dark:text-amber-400/60">
                      TRBC distribution
                    </p>
        
                    <p className="mt-1 text-sm font-semibold text-red-700 dark:text-red-400">
                      No rewards distributed
                    </p>
                  </div>
        
                </div>
        
                {/* Important explanation */}
                <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-100/70 px-4 py-3 dark:bg-amber-500/[0.08]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
        
                  <p className="text-xs leading-6 text-amber-900/80 dark:text-amber-200/70">
                    This season was finalized because its scheduled
                    deadline passed. The timeout completion does not
                    qualify for TRBC rewards. Only applicable season
                    points are retained.
                  </p>
                </div>
        
              </div>
            </div>
          </section>
        )}

        <div className="my-6">
          <ChallengeAd />
        </div>

        {/* Join / withdraw */}
        {(canJoin || canWithdraw) && (
          <section className="mt-5">
            <div className="rounded-3xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-400/15 dark:bg-indigo-500/[0.05] sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-semibold text-gray-900 dark:text-white">
                    {canJoin
                      ? "Enter this season"
                      : "Your season entry"}
                  </h2>

                  <p className="mt-1 text-sm text-gray-500 dark:text-white/40">
                    {canJoin
                      ? "Join the competition and receive your scheduled fixtures."
                      : "You are currently registered for this season."}
                  </p>
                </div>

                {canJoin && (
                  <button
                    type="button"
                    onClick={handleJoin}
                    disabled={actionLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {actionLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogIn className="h-4 w-4" />
                    )}
                    Join Season
                  </button>
                )}

                {canWithdraw && (
                  <button
                    type="button"
                    onClick={handleWithdraw}
                    disabled={actionLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-gray-600 transition hover:bg-gray-50 hover:text-gray-900 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:bg-gray-700 dark:hover:text-white"
                  >
                    {actionLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogOut className="h-4 w-4" />
                    )}
                    Withdraw
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Error */}
        {actionError && (
          <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/[0.05] dark:text-red-300">
            {actionError}
          </div>
        )}

        {/* Player + fixtures */}
        <div className="mt-6 gap-6">
          <section className="space-y-6">
            <SeasonPlayers
              players={players}
              currentUserId={user.id}
              loading={dataLoading}
            />

            {isCreator && (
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
            )}
          </section>

          <div className="my-6">
            <ChallengeAd />
          </div>

          <section>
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
          </section>
        </div>

        <div className="my-6">
          <ChallengeAd />
        </div>

        {/* Leaderboard */}
        <section className="mt-8">
          <SeasonLeaderboard
            leaderboard={leaderboard}
            players={players}
            currentUserId={user.id}
            loading={dataLoading}
          />
        </section>

        <div className="my-6">
          <ChallengeAd />
        </div>

        {/* Rewards */}
        <section className="mt-8">
          <SeasonRewards
            rewards={rewards}
            currentUserId={user.id}
            currentUser={player}
            seasonCompleted={season.status === "completed"}
            rewardEligible={season.reward_eligible !== false}
            loading={dataLoading}
            myReward={myReward}
          />
        </section>
      </div>
    </main>
  );
}