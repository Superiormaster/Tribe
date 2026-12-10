"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  getMyReputation,
  type MyReputation,
} from "@/lib/reputation";

import { getMyChallengeStats } from "@/lib/challenges/stats";

import type { ChallengeStats } from "@/utils/types/challenges";

export interface UserRatingsData {
  reputation: MyReputation;
  challengeRatings: ChallengeStats[];
}

export default function useUserRatings(enabled = true) {
  const queryClient = useQueryClient();

  const query = useQuery<UserRatingsData>({
    queryKey: ["analytics", "user-ratings"],

    queryFn: async () => {
      console.log("========== USER RATINGS: FETCH START ==========");
    
      const [reputation, challengeStatsResponse] =
        await Promise.all([
          getMyReputation(),
          getMyChallengeStats(),
        ]);
    
      console.log(
        "USER REPUTATION RESPONSE:",
        reputation
      );
    
      console.log(
        "RAW CHALLENGE STATS RESPONSE:",
        challengeStatsResponse
      );
    
      console.log(
        "CHALLENGE GAME STATS:",
        challengeStatsResponse?.game_stats
      );
    
      console.log(
        "IS GAME STATS ARRAY:",
        Array.isArray(challengeStatsResponse?.game_stats)
      );
    
      const challengeRatings = Array.isArray(
        challengeStatsResponse?.game_stats
      )
        ? challengeStatsResponse.game_stats
        : [];
    
      console.log(
        "NORMALIZED CHALLENGE RATINGS:",
        challengeRatings
      );
    
      const result = {
        reputation,
        challengeRatings,
      };
    
      console.log(
        "FINAL USER RATINGS DATA:",
        result
      );
    
      console.log("========== USER RATINGS: FETCH END ==========");
    
      return result;
    },

    enabled,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    retry: 2,
    networkMode: "always",
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    refetchOnMount: true,
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["analytics", "user-ratings"],
    });

    return query.refetch();
  };

  return {
    ...query,
    ratings: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refresh,
  };
}