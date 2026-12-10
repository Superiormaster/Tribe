import { useMemo, useState } from "react";

import {
  ActivityIndicator,
  ScrollView,
  Text,
  Pressable,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";

import { useChallenges } from "@/hooks/challenges";

import ChallengeCard from "@/components/challenges/ChallengeCard";
import ChallengeFilters from "@/components/challenges/ChallengeFilters";
import ChallengeAd from "@/components/challenges/ChallengeAd";

import { useNavigation } from "@/utils/useNavigation";

import SeasonCard from "@/components/challenges/seasons/SeasonCard";
import { useChallengeSeasons } from "@/hooks/challenges/useChallengeSeasons";

import type {
  ChallengeDifficulty,
  ChallengeType,
} from "@/utils/types/challenges";

export default function ChallengesPage() {
  const [status, setStatus] = useState<
    "all" | "upcoming" | "live"
  >("all");

  const [type, setType] = useState<
    ChallengeType | "all"
  >("all");

  const [difficulty, setDifficulty] = useState<
    ChallengeDifficulty | "all"
  >("all");

  const { push } = useNavigation();

  const {
    seasons,
    loading: seasonsLoading,
  } = useChallengeSeasons();

  const featuredSeasons = useMemo(
    () => seasons.slice(0, 2),
    [seasons]
  );

  const {
    challenges,
    loading,
    error,
    refetch,
  } = useChallenges({
    status: status === "all" ? undefined : status,
    type: type === "all" ? undefined : type,
    difficulty:
      difficulty === "all" ? undefined : difficulty,
  });

  const filteredChallenges = useMemo(
    () => challenges,
    [challenges]
  );

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 40,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="w-full self-center max-w-6xl">
        {/* Header */}
        <View className="gap-5">
          <View>
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              Tribe Challenges
            </Text>

            <Text className="mt-1 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
              Test your knowledge
            </Text>

            <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
              Compete in trivia, football predictions, and other
              challenges to earn points, reputation, and TRBC rewards.
            </Text>
          </View>

          <View className="flex-row flex-wrap gap-2">
            <AppLink
              href="/challenges/leaderboard"
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 dark:border-gray-800 dark:bg-gray-900"
            >
              <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                Leaderboard
              </Text>
            </AppLink>

            <AppLink
              href="/challenges/stats"
              className="rounded-xl bg-indigo-600 px-4 py-2.5 dark:bg-indigo-500"
            >
              <Text className="text-sm font-semibold text-white">
                My stats
              </Text>
            </AppLink>
          </View>
        </View>

        {/* Filters */}
        <View className="mt-8">
          <ChallengeFilters
            status={status}
            type={type}
            difficulty={difficulty}
            onStatusChange={setStatus}
            onTypeChange={setType}
            onDifficultyChange={setDifficulty}
          />
        </View>

        {/* Quick categories */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-6"
          contentContainerStyle={{
            gap: 8,
            paddingBottom: 4,
          }}
        >
          <AppLink
            href="/challenges/football"
            className="shrink-0 rounded-full border border-gray-200 bg-white px-4 py-2 dark:border-gray-800 dark:bg-gray-900"
          >
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300">
              ⚽ Football
            </Text>
          </AppLink>

          <AppLink
            href="/challenges/trivia"
            className="shrink-0 rounded-full border border-gray-200 bg-white px-4 py-2 dark:border-gray-800 dark:bg-gray-900"
          >
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300">
              🧠 Trivia
            </Text>
          </AppLink>

          <AppLink
            href="/challenges/head-to-head"
            className="shrink-0 rounded-full border border-gray-200 bg-white px-4 py-2 dark:border-gray-800 dark:bg-gray-900"
          >
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300">
              ⚔️ Head to Head
            </Text>
          </AppLink>

          <AppLink
            href="/challenges/seasons"
            className="shrink-0 rounded-full border border-gray-200 bg-white px-4 py-2 dark:border-gray-800 dark:bg-gray-900"
          >
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300">
              🏆 Seasons
            </Text>
          </AppLink>
        </ScrollView>

        {/* Featured Head-to-Head Seasons */}
        {!seasonsLoading && featuredSeasons.length > 0 && (
          <View className="mt-10">
            <View className="mb-4 flex-row items-end justify-between gap-4">
              <View className="flex-1">
                <Text className="text-xs font-semibold uppercase tracking-widest text-indigo-500 dark:text-indigo-400">
                  Head-to-Head
                </Text>

                <Text className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                  Featured Seasons
                </Text>

                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Join a season and compete for the final TRBC reward pool.
                </Text>
              </View>

              <AppLink
                href="/challenges/seasons"
                className="shrink-0 py-1"
              >
                <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                  View all
                </Text>
              </AppLink>
            </View>

            <View className="gap-4">
              {featuredSeasons.map((season) => (
                <SeasonCard
                  key={season.id}
                  season={season}
                  onClick={() =>
                    push(`/challenges/seasons/${season.id}`)
                  }
                />
              ))}
            </View>
          </View>
        )}

        {/* Advertisement */}
        <View className="my-8">
          <ChallengeAd minHeight={100} />
        </View>

        {/* Available challenges */}
        <View className="mt-8">
          <View className="mb-4 flex-row items-center justify-between gap-4">
            <View className="flex-1">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Available challenges
              </Text>

              {!loading && (
                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {filteredChallenges.length}{" "}
                  {filteredChallenges.length === 1
                    ? "challenge"
                    : "challenges"}
                </Text>
              )}
            </View>

            {error && (
              <Pressable
                onPress={() => void refetch()}
                className="rounded-lg px-3 py-2"
              >
                <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                  Retry
                </Text>
              </Pressable>
            )}
          </View>

          {loading ? (
            <View className="gap-4">
              {[1, 2, 3, 4].map((item) => (
                <View
                  key={item}
                  className="h-64 rounded-2xl bg-gray-200 dark:bg-gray-800"
                />
              ))}
            </View>
          ) : error ? (
            <View className="rounded-2xl border border-red-200 bg-red-50 p-8 dark:border-red-900/50 dark:bg-red-950/20">
              <Text className="text-center font-medium text-red-700 dark:text-red-400">
                {error}
              </Text>
            </View>
          ) : filteredChallenges.length === 0 ? (
            <View className="rounded-2xl border border-gray-200 bg-white p-10 dark:border-gray-800 dark:bg-gray-900">
              <Text className="text-center text-sm text-gray-500 dark:text-gray-400">
                No challenges match your filters.
              </Text>
            </View>
          ) : (
            <View className="gap-4">
              {filteredChallenges.map((challenge) => (
                <ChallengeCard
                  key={challenge.id}
                  challenge={challenge}
                />
              ))}
            </View>
          )}
        </View>

        {/* Bottom advertisement */}
        <View className="mt-8">
          <ChallengeAd minHeight={100} />
        </View>
      </View>
    </ScrollView>
  );
}