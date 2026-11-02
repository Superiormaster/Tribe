"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, RefreshCw, Share2, Users } from "lucide-react";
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
  
  const { showInvite } = useInviteSheet();
  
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
    } catch (error) {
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
    } catch (error) {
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
    } catch (error) {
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
    <main className="min-h-screen bg-gray-200 px-4 py-6 text-gray-700 dark:bg-[#090909] dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => push("/main/coins")}
              aria-label="Back to Tribe Coins"
              className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-300 bg-white text-gray-700 transition hover:bg-gray-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:hover:bg-white/10"
            >
              <ArrowLeft size={18} />
            </button>
    
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-400">
                Tribe Community
              </p>
    
              <h1 className="mt-1 text-xl font-semibold text-gray-700 dark:text-white sm:text-2xl">
                Invite & Earn
              </h1>
    
              <p className="mt-2 max-w-2xl text-xs leading-5 text-gray-600 dark:text-white/35">
                Track your referrals and see the progress
                of your TRBC rewards.
              </p>
            </div>
          </div>
    
          <button
            type="button"
            onClick={refreshAll}
            aria-label="Refresh referral dashboard"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-300 bg-white text-gray-600 transition hover:bg-gray-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/60 dark:hover:bg-white/10"
          >
            <RefreshCw size={16} />
          </button>
        </div>
  
        <button
          onClick={() => {
            showInvite();
          }}
          className="mt-4 w-full flex items-center gap-3 justify-center rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
            <Share2 size={20} />
            <span>Invite Friends</span>
        </button>
    
        {/* Statistics */}
        <ReferralStats
          summary={summary}
          loading={loadingSummary}
        />
    
        {summaryError && (
          <div className="mt-3 rounded-xl border border-red-500/20 bg-red-500/5 p-3">
            <p className="text-xs text-red-500">
              {summaryError}
            </p>
    
            <button
              type="button"
              onClick={() => void loadSummary()}
              className="mt-2 text-xs font-semibold text-indigo-500"
            >
              Try again
            </button>
          </div>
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
        <div className="pb-8 pt-2 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
            <Users size={19} />
          </div>
    
          <p className="text-[10px] leading-5 text-gray-500 dark:text-white/30">
            Referral rewards are subject to Tribe's
            eligibility and reward-crediting rules.
          </p>
        </div>
      </div>
    </main>
  
  );
}