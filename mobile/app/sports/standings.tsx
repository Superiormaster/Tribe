import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";
import LeagueTable from "@/components/sports/LeagueTable";

import { useCompetitions } from "@/hooks/sports/useCompetitions";
import { useStandings } from "@/hooks/sports/useStandings";
import { useCompetitionSeasons } from "@/hooks/sports/useCompetitionSeasons";

export default function SportsStandingsPage() {
  const {
    competitions,
    loading: competitionsLoading,
    error: competitionsError,
    refetch: refetchCompetitions,
  } = useCompetitions();

  const [competitionId, setCompetitionId] = useState<string>("");
  const [selectedSeason, setSelectedSeason] = useState<string>("");

  /*
   * Select the first available competition
   * when competitions finish loading.
   */
  useEffect(() => {
    if (!competitionId && competitions.length > 0) {
      setCompetitionId(String(competitions[0].id));
    }
  }, [competitions, competitionId]);

  const {
    seasons,
    loading: seasonsLoading,
    error: seasonsError,
    refetch: refetchSeasons,
  } = useCompetitionSeasons(competitionId);

  useEffect(() => {
    if (seasons.length === 0) {
      setSelectedSeason("");
      return;
    }

    const currentSeason = seasons.find(
      (item) => item.is_current,
    );

    setSelectedSeason(
      String(currentSeason?.season ?? seasons[0].season),
    );
  }, [seasons]);

  const {
    standings,
    competition,
    season,
    loading: standingsLoading,
    error: standingsError,
    refetch: refetchStandings,
  } = useStandings({
    competitionId,
    season: selectedSeason,
    enabled: Boolean(competitionId && selectedSeason),
  });

  const selectedCompetition = useMemo(
    () =>
      competitions.find(
        (item) => String(item.id) === competitionId,
      ) ?? null,
    [competitions, competitionId],
  );

  const handleCompetitionChange = (value: string) => {
    setCompetitionId(value);
    setSelectedSeason("");
  };

  const handleRetry = async () => {
    if (competitions.length === 0) {
      await refetchCompetitions();
      return;
    }

    await refetchStandings();
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-6 pb-28"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full">
          <View className="mb-6">
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
              Standings
            </Text>

            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Check league tables and competition rankings.
            </Text>
          </View>

          <SportsAd />

          {/* Competitions loading */}
          {competitionsLoading ? (
            <View className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <View className="h-5 w-40 rounded bg-gray-200 dark:bg-gray-800" />

              <View className="mt-3 h-11 w-full rounded-lg bg-gray-200 dark:bg-gray-800" />
            </View>
          ) : null}

          {/* Competitions error */}
          {!competitionsLoading && competitionsError ? (
            <View className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
              <Text className="text-sm font-medium text-red-700 dark:text-red-400">
                {competitionsError}
              </Text>

              <Pressable
                onPress={handleRetry}
                className="mt-3 self-start rounded-lg bg-red-600 px-4 py-2.5"
              >
                <Text className="text-sm font-medium text-white">
                  Try again
                </Text>
              </Pressable>
            </View>
          ) : null}

          {/* No competitions */}
          {!competitionsLoading &&
          !competitionsError &&
          competitions.length === 0 ? (
            <View className="rounded-xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
              <Text className="text-center text-lg font-semibold text-gray-900 dark:text-white">
                No competitions available
              </Text>

              <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
                There are currently no competitions available for
                standings.
              </Text>

              <Pressable
                onPress={() => refetchCompetitions()}
                className="mt-4 self-center rounded-lg bg-indigo-600 px-4 py-2.5"
              >
                <Text className="text-sm font-medium text-white">
                  Refresh
                </Text>
              </Pressable>
            </View>
          ) : null}

          {competitions.length > 0 ? (
            <>
              {/* Competition selector */}
              <View className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <Text className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                  Competition
                </Text>

                <View className="gap-2">
                  {competitions.map((item) => {
                    const value = String(item.id);
                    const selected = competitionId === value;

                    return (
                      <Pressable
                        key={value}
                        onPress={() =>
                          handleCompetitionChange(value)
                        }
                        className={`flex-row items-center justify-between rounded-lg border px-3 py-3 ${
                          selected
                            ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30"
                            : "border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-950"
                        }`}
                      >
                        <Text
                          className={`flex-1 text-sm font-medium ${
                            selected
                              ? "text-indigo-700 dark:text-indigo-300"
                              : "text-gray-800 dark:text-gray-200"
                          }`}
                        >
                          {item.name}
                        </Text>

                        {selected ? (
                          <View className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Season selector */}
              <View className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <Text className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                  Season
                </Text>

                {seasonsLoading ? (
                  <View className="flex-row items-center gap-2 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                    <ActivityIndicator
                      size="small"
                      color="#4F46E5"
                    />

                    <Text className="text-sm text-gray-500 dark:text-gray-400">
                      Loading seasons...
                    </Text>
                  </View>
                ) : seasons.length === 0 ? (
                  <View className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                    <Text className="text-sm text-gray-500 dark:text-gray-400">
                      No seasons available
                    </Text>
                  </View>
                ) : (
                  <View className="flex-row flex-wrap gap-2">
                    {seasons.map((item) => {
                      const value = String(item.season);
                      const selected = selectedSeason === value;

                      return (
                        <Pressable
                          key={value}
                          onPress={() => setSelectedSeason(value)}
                          className={`rounded-lg border px-4 py-2.5 ${
                            selected
                              ? "border-indigo-600 bg-indigo-600"
                              : "border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-950"
                          }`}
                        >
                          <Text
                            className={`text-sm font-semibold ${
                              selected
                                ? "text-white"
                                : "text-gray-700 dark:text-gray-300"
                            }`}
                          >
                            {item.season}
                            {item.is_current ? " (Current)" : ""}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                {seasonsError ? (
                  <View className="mt-3 flex-row items-center justify-between gap-3">
                    <Text className="flex-1 text-xs text-red-600 dark:text-red-400">
                      {seasonsError}
                    </Text>

                    <Pressable
                      onPress={() => refetchSeasons()}
                      className="px-2 py-1"
                    >
                      <Text className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                        Retry
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>

              {/* Standings error */}
              {standingsError ? (
                <View className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
                  <Text className="text-sm font-medium text-red-700 dark:text-red-400">
                    {standingsError}
                  </Text>

                  <Pressable
                    onPress={() => refetchStandings()}
                    className="mt-3 self-start rounded-lg bg-red-600 px-4 py-2.5"
                  >
                    <Text className="text-sm font-medium text-white">
                      Try again
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              {/* Selected competition */}
              {selectedCompetition ? (
                <View className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <View className="flex-row items-center gap-3">
                    {selectedCompetition.logo_url ? (
                      <Image
                        source={{
                          uri: selectedCompetition.logo_url,
                        }}
                        className="h-9 w-9"
                        resizeMode="contain"
                      />
                    ) : null}

                    <View className="flex-1">
                      <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                        {competition?.name ??
                          selectedCompetition.name}
                      </Text>

                      <Text className="text-sm text-gray-500 dark:text-gray-400">
                        {season
                          ? `Season ${season}`
                          : "Current standings"}
                      </Text>
                    </View>
                  </View>
                </View>
              ) : null}

              {/* Standings table */}
              {standingsLoading ? (
                <View className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
                  <View className="h-6 w-48 rounded bg-gray-200 dark:bg-gray-800" />

                  <View className="mt-5 gap-3">
                    {Array.from({ length: 8 }).map((_, index) => (
                      <View
                        key={index}
                        className="h-12 rounded-lg bg-gray-100 dark:bg-gray-800"
                      />
                    ))}
                  </View>
                </View>
              ) : standings.length > 0 ? (
                <LeagueTable
                  standings={standings}
                  limit={0}
                  showViewAll={false}
                />
              ) : (
                !standingsError && (
                  <View className="rounded-xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
                    <Text className="text-center text-lg font-semibold text-gray-900 dark:text-white">
                      No standings available
                    </Text>

                    <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
                      No table data is currently available for this
                      competition.
                    </Text>
                  </View>
                )
              )}
            </>
          ) : null}

          <View className="mt-8">
            <SportsAd />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}