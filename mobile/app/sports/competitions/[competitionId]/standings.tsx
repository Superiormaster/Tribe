import AppLink from "@/components/AppLink";
import CompetitionHeader from "@/components/sports/CompetitionHeader";
import LeagueTable from "@/components/sports/LeagueTable";

import { useCompetition } from "@/hooks/sports/useCompetition";
import { useCompetitionStandings } from "@/hooks/sports/useCompetitionStandings";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  AlertCircle,
  ArrowLeft,
  RefreshCw,
  Trophy,
} from "lucide-react-native";

import { useLocalSearchParams } from "expo-router";

export default function CompetitionStandingsPage() {
  const { competitionId: routeCompetitionId } =
    useLocalSearchParams<{ competitionId: string | string[] }>();

  const competitionId = Array.isArray(routeCompetitionId)
    ? routeCompetitionId[0] ?? ""
    : routeCompetitionId ?? "";

  const {
    competition,
    loading: competitionLoading,
    error: competitionError,
  } = useCompetition({
    competitionId,
  });

  const {
    data,
    loading: standingsLoading,
    error: standingsError,
    refetch,
  } = useCompetitionStandings({
    competitionId,
  });

  const standings = data?.results ?? [];
  const season = data?.season;

  const loading = competitionLoading || standingsLoading;
  const error = competitionError || standingsError;

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 py-6 pb-28"
      >
        {/* Back navigation */}
        <View className="mb-5">
          <AppLink
            href={`/sports/competitions/${competitionId}`}
            className="flex-row items-center gap-2 self-start"
          >
            <ArrowLeft size={16} color="#6B7280" />

            <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Back to competition
            </Text>
          </AppLink>
        </View>

        {/* Competition header */}
        {competition && (
          <View className="mb-6">
            <CompetitionHeader
              competition={competition}
              showBackButton={false}
            />
          </View>
        )}

        {/* Page heading */}
        <View className="mb-6 flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950/40">
            <Trophy size={21} color="#4F46E5" />
          </View>

          <View className="min-w-0 flex-1">
            <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
              {competition
                ? `${competition.name} Standings`
                : "Competition Standings"}
            </Text>

            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {season
                ? `League table for the ${season} season`
                : "Current team positions and performance"}
            </Text>
          </View>
        </View>

        {/* Error state */}
        {error && !loading && (
          <View className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/20">
            <View className="flex-row items-start gap-3">
              <AlertCircle
                size={20}
                color="#DC2626"
                style={{ marginTop: 2 }}
              />

              <View className="min-w-0 flex-1">
                <Text className="font-semibold text-red-700 dark:text-red-400">
                  Unable to load standings
                </Text>

                <Text className="mt-1 text-sm text-red-600 dark:text-red-300">
                  {error}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => refetch?.()}
              className="mt-4 flex-row items-center justify-center gap-2 self-start rounded-lg bg-red-600 px-4 py-2.5"
            >
              <RefreshCw size={15} color="#FFFFFF" />

              <Text className="text-sm font-semibold text-white">
                Try again
              </Text>
            </Pressable>
          </View>
        )}

        {/* Standings table */}
        <LeagueTable
          standings={standings}
          title="League Table"
          limit={0}
          loading={loading}
          showViewAll={false}
        />

        {/* Refresh button */}
        {!loading && !error && standings.length > 0 && (
          <View className="mt-5 items-end">
            <Pressable
              onPress={() => refetch?.()}
              className="flex-row items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 dark:border-gray-800 dark:bg-gray-900"
            >
              <RefreshCw size={16} color="#6B7280" />

              <Text className="text-sm font-semibold text-gray-600 dark:text-gray-300">
                Refresh standings
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}