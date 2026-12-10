import { useCallback, useEffect, useState } from "react";

import {
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  ArrowLeft,
  RefreshCw,
  Share2,
  Users,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";
import { apiRequest } from "@/utils/api";
import { useInviteSheet } from "@/components/invite/InviteContext";

import ReferralStats, {
  type ReferralSummary,
} from "@/components/referrals/ReferralStats";

import ReferralHowItWorks from "@/components/referrals/ReferralHowItWorks";

import ReferralHistory, {
  type ReferralRecord,
  type ReferralStatus,
} from "@/components/referrals/ReferralHistory";

import ReferralRewardsHistory, {
  type ReferralRewardRecord,
  type ReferralRewardStatus,
} from "@/components/referrals/ReferralRewardsHistory";

type ReferralFilter = "all" | ReferralStatus;
type RewardFilter = "all" | ReferralRewardStatus;

interface ApiList<T> {
  results?: T[];
  next?: string | null;
  previous?: string | null;
}

function extractResults<T>(
  response: T[] | ApiList<T>
): T[] {
  if (Array.isArray(response)) {
    return response;
  }

  if (
    response &&
    typeof response === "object" &&
    Array.isArray(response.results)
  ) {
    return response.results;
  }

  return [];
}

export default function ReferralDashboardPage() {
  const { push } = useNavigation();
  const { showInvite } = useInviteSheet();

  const [summary, setSummary] =
    useState<ReferralSummary | null>(null);

  const [referrals, setReferrals] =
    useState<ReferralRecord[]>([]);

  const [rewards, setRewards] =
    useState<ReferralRewardRecord[]>([]);

  const [referralFilter, setReferralFilter] =
    useState<ReferralFilter>("all");

  const [rewardFilter, setRewardFilter] =
    useState<RewardFilter>("all");

  const [loadingSummary, setLoadingSummary] =
    useState(true);

  const [loadingReferrals, setLoadingReferrals] =
    useState(true);

  const [loadingRewards, setLoadingRewards] =
    useState(true);

  const [summaryError, setSummaryError] =
    useState<string | null>(null);

  const [referralError, setReferralError] =
    useState<string | null>(null);

  const [rewardError, setRewardError] =
    useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoadingSummary(true);
    setSummaryError(null);

    try {
      const data = await apiRequest(
        "api/referrals/summary/",
        { method: "GET" }
      );

      setSummary(data as ReferralSummary);
    } catch (error: unknown) {
      console.error(
        "Failed to load referral summary:",
        error
      );

      setSummaryError(
        "Unable to load referral statistics."
      );
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  const loadReferrals = useCallback(async () => {
    setLoadingReferrals(true);
    setReferralError(null);

    try {
      const query =
        referralFilter === "all"
          ? ""
          : `?status=${encodeURIComponent(referralFilter)}`;

      const response = await apiRequest(
        `api/referrals/history/${query}`,
        { method: "GET" }
      );

      setReferrals(
        extractResults(
          response as
            | ReferralRecord[]
            | ApiList<ReferralRecord>
        )
      );
    } catch (error: unknown) {
      console.error(
        "Failed to load referrals:",
        error
      );

      setReferralError(
        "Unable to load referral history."
      );
    } finally {
      setLoadingReferrals(false);
    }
  }, [referralFilter]);

  const loadRewards = useCallback(async () => {
    setLoadingRewards(true);
    setRewardError(null);

    try {
      const query =
        rewardFilter === "all"
          ? ""
          : `?status=${encodeURIComponent(rewardFilter)}`;

      const response = await apiRequest(
        `api/referrals/rewards/${query}`,
        { method: "GET" }
      );

      setRewards(
        extractResults(
          response as
            | ReferralRewardRecord[]
            | ApiList<ReferralRewardRecord>
        )
      );
    } catch (error: unknown) {
      console.error(
        "Failed to load referral rewards:",
        error
      );

      setRewardError(
        "Unable to load reward history."
      );
    } finally {
      setLoadingRewards(false);
    }
  }, [rewardFilter]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    void loadReferrals();
  }, [loadReferrals]);

  useEffect(() => {
    void loadRewards();
  }, [loadRewards]);

  const refreshAll = () => {
    void Promise.all([
      loadSummary(),
      loadReferrals(),
      loadRewards(),
    ]);
  };

  return (
    <ScrollView
      className="flex-1 bg-gray-200 dark:bg-[#090909]"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 32,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mx-auto w-full max-w-5xl">
        {/* Header */}
        <View className="mb-6 flex-row items-start justify-between gap-3">
          <View className="flex-1 flex-row items-start gap-3">
            <Pressable
              onPress={() => push("/main/coins")}
              accessibilityRole="button"
              accessibilityLabel="Back to Tribe Coins"
              className="mt-1 h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-300 bg-white dark:border-white/10 dark:bg-white/[0.04]"
            >
              <ArrowLeft
                size={18}
                color="#6B7280"
              />
            </Pressable>

            <View className="flex-1">
              <Text className="text-[10px] font-semibold uppercase tracking-widest text-indigo-400">
                Tribe Community
              </Text>

              <Text className="mt-1 text-xl font-semibold text-gray-700 dark:text-white">
                Invite & Earn
              </Text>

              <Text className="mt-2 text-xs leading-5 text-gray-600 dark:text-white/35">
                Track your referrals and see the progress
                of your TRBC rewards.
              </Text>
            </View>
          </View>

          <Pressable
            onPress={refreshAll}
            accessibilityRole="button"
            accessibilityLabel="Refresh referral dashboard"
            className="h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-300 bg-white dark:border-white/10 dark:bg-white/[0.04]"
          >
            <RefreshCw
              size={16}
              color="#9CA3AF"
            />
          </Pressable>
        </View>

        {/* Invite Friends */}
        <Pressable
          onPress={showInvite}
          accessibilityRole="button"
          className="mt-4 w-full flex-row items-center justify-center gap-3 rounded-xl bg-indigo-600 px-4 py-3 active:bg-indigo-700"
        >
          <Share2
            size={20}
            color="#FFFFFF"
          />

          <Text className="text-sm font-semibold text-white">
            Invite Friends
          </Text>
        </Pressable>

        {/* Statistics */}
        <ReferralStats
          summary={summary}
          loading={loadingSummary}
        />

        {summaryError && (
          <View className="mt-3 rounded-xl border border-red-500/20 bg-red-500/5 p-3">
            <Text className="text-xs text-red-500">
              {summaryError}
            </Text>

            <Pressable
              onPress={() => void loadSummary()}
              className="mt-2 self-start"
            >
              <Text className="text-xs font-semibold text-indigo-500">
                Try again
              </Text>
            </Pressable>
          </View>
        )}

        {/* How referrals work */}
        <ReferralHowItWorks />

        {/* Referral history */}
        <ReferralHistory
          referrals={referrals}
          loading={loadingReferrals}
          error={referralError}
          activeFilter={referralFilter}
          onFilterChange={setReferralFilter}
          onRetry={() => void loadReferrals()}
        />

        {/* Reward transactions */}
        <ReferralRewardsHistory
          rewards={rewards}
          loading={loadingRewards}
          error={rewardError}
          activeFilter={rewardFilter}
          onFilterChange={setRewardFilter}
          onRetry={() => void loadRewards()}
        />

        {/* Footer */}
        <View className="pb-8 pt-2">
          <View className="mb-3 h-10 w-10 self-center items-center justify-center rounded-xl bg-indigo-500/10">
            <Users
              size={19}
              color="#6366F1"
            />
          </View>

          <Text className="text-center text-[10px] leading-5 text-gray-500 dark:text-white/30">
            Referral rewards are subject to Tribe's
            eligibility and reward-crediting rules.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}