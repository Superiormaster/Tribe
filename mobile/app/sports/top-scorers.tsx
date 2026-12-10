import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useEffect, useState } from "react";

import {
  Goal,
  RefreshCw,
  Trophy,
  Users,
} from "lucide-react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";
import PlayerCard from "@/components/sports/PlayerCard";

import { useCompetitionLeaderboards } from "@/hooks/sports/useCompetitionLeaderboards";

import type {
  LeaderboardCompetition,
} from "@/utils/sports/types/sports";

type LeaderboardTab = "scorers" | "assists";

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

export default function TopScorersScreen() {
  const [competitions, setCompetitions] = useState<
    LeaderboardCompetition[]
  >([]);

  const [competitionId, setCompetitionId] = useState("");
  const [season, setSeason] = useState("");

  const [activeTab, setActiveTab] =
    useState<LeaderboardTab>("scorers");

  const [competitionsLoading, setCompetitionsLoading] =
    useState(true);

  const [competitionsError, setCompetitionsError] =
    useState<string | null>(null);

  const {
    competition,
    availableSeasons,
    selectedSeason,
    scorers,
    assists,
    loading,
    error,
    refetch,
  } = useCompetitionLeaderboards({
    competitionId,
    season: season || undefined,
    enabled: Boolean(competitionId),
  });

  // --------------------------------------------------
  // LOAD COMPETITIONS
  // --------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function fetchCompetitions() {
      setCompetitionsLoading(true);
      setCompetitionsError(null);

      try {
        if (!API_URL) {
          throw new Error(
            "API URL is not configured."
          );
        }

        const response = await fetch(
          `${API_URL}/api/sports/competitions/`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch competitions (${response.status}).`
          );
        }

        const data = await response.json();

        const rows = Array.isArray(data)
          ? data
          : data?.results ??
            data?.competitions ??
            [];

        if (!Array.isArray(rows)) {
          throw new Error(
            "Invalid competitions response."
          );
        }

        const activeCompetitions =
          rows.filter(
            (
              item: LeaderboardCompetition & {
                is_active?: boolean;
              }
            ) =>
              item.provider_id &&
              item.name &&
              item.is_active !== false
          );

        if (cancelled) return;

        setCompetitions(activeCompetitions);

        if (activeCompetitions.length > 0) {
          setCompetitionId(
            String(activeCompetitions[0].provider_id)
          );
        }
      } catch (err: unknown) {
        if (cancelled) return;

        setCompetitionsError(
          err instanceof Error
            ? err.message
            : "Failed to load competitions."
        );
      } finally {
        if (!cancelled) {
          setCompetitionsLoading(false);
        }
      }
    }

    fetchCompetitions();

    return () => {
      cancelled = true;
    };
  }, []);

  // --------------------------------------------------
  // COMPETITION CHANGE
  // --------------------------------------------------

  function handleCompetitionChange(value: string) {
    setCompetitionId(value);
    setSeason("");
    setActiveTab("scorers");
  }

  // --------------------------------------------------
  // SEASON CHANGE
  // --------------------------------------------------

  function handleSeasonChange(value: string) {
    setSeason(value);
    setActiveTab("scorers");
  }

  const isInitialLoading =
    competitionsLoading || loading;

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Top Scorers"
        subtitle="Leading goalscorers and assist providers across competitions"
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pt-5 pb-10"
        showsVerticalScrollIndicator={false}
      >
        {/* PAGE HEADING */}

        <View className="mb-6 flex-row items-center">
          <View className="mr-3 h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
            <Trophy
              size={20}
              color="#4f46e5"
            />
          </View>

          <View className="flex-1">
            <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
              Player Leaderboards
            </Text>

            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Discover the leading scorers and assist providers.
            </Text>
          </View>
        </View>

        {/* TOP AD */}

        <View className="mb-6">
          <SportsAd />
        </View>

        {/* FILTERS */}

        <View className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          {/* COMPETITION */}

          <View>
            <Text className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
              Competition
            </Text>

            {competitionsLoading ? (
              <View className="flex-row items-center py-3">
                <ActivityIndicator
                  size="small"
                  color="#4f46e5"
                />

                <Text className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                  Loading competitions...
                </Text>
              </View>
            ) : competitions.length === 0 ? (
              <Text className="py-2 text-sm text-gray-500 dark:text-gray-400">
                No competitions available.
              </Text>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2"
              >
                {competitions.map((item) => {
                  const value = String(item.provider_id);
                  const selected =
                    competitionId === value;

                  return (
                    <Pressable
                      key={item.id}
                      onPress={() =>
                        handleCompetitionChange(value)
                      }
                      className={`rounded-lg border px-4 py-3 ${
                        selected
                          ? "border-indigo-600 bg-indigo-600"
                          : "border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800"
                      }`}
                    >
                      <Text
                        numberOfLines={1}
                        className={`text-sm font-semibold ${
                          selected
                            ? "text-white"
                            : "text-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {item.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* SEASON */}

          <View className="mt-5">
            <Text className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
              Season
            </Text>

            {loading ? (
              <View className="flex-row items-center py-3">
                <ActivityIndicator
                  size="small"
                  color="#4f46e5"
                />

                <Text className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                  Loading seasons...
                </Text>
              </View>
            ) : availableSeasons.length === 0 ? (
              <Text className="py-2 text-sm text-gray-500 dark:text-gray-400">
                {competitionId
                  ? "No seasons available."
                  : "Select a competition first."}
              </Text>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2"
              >
                {availableSeasons.map((item) => {
                  const value = String(item.season);
                  const selected = season === value;

                  return (
                    <Pressable
                      key={item.id}
                      onPress={() =>
                        handleSeasonChange(value)
                      }
                      disabled={loading}
                      className={`rounded-lg border px-4 py-3 ${
                        selected
                          ? "border-indigo-600 bg-indigo-600"
                          : "border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800"
                      }`}
                    >
                      <Text
                        className={`text-sm font-semibold ${
                          selected
                            ? "text-white"
                            : "text-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {item.name}
                        {item.is_current
                          ? " (Current)"
                          : ""}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* SELECTED COMPETITION */}

          {competition && (
            <View className="mt-4 flex-row items-center border-t border-gray-100 pt-4 dark:border-gray-800">
              {competition.logo_url ? (
                <Image
                  source={{
                    uri: competition.logo_url,
                  }}
                  className="mr-3 h-8 w-8"
                  resizeMode="contain"
                />
              ) : null}

              <View className="flex-1">
                <Text className="text-sm font-bold text-gray-900 dark:text-white">
                  {competition.name}
                </Text>

                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {selectedSeason?.name ??
                    "Choose a season"}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* COMPETITION ERROR */}

        {competitionsError && (
          <View className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
            <Text className="text-sm text-red-700 dark:text-red-400">
              {competitionsError}
            </Text>
          </View>
        )}

        {/* LOADING */}

        {isInitialLoading && (
          <View className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
            <ActivityIndicator
              size="small"
              color="#4f46e5"
            />

            <Text className="mt-3 text-center text-sm text-gray-500 dark:text-gray-400">
              Loading leaderboard...
            </Text>

            <View className="mt-5 gap-3">
              {Array.from({ length: 6 }).map(
                (_, index) => (
                  <View
                    key={index}
                    className="h-20 rounded-lg bg-gray-100 dark:bg-gray-800"
                  />
                )
              )}
            </View>
          </View>
        )}

        {/* LEADERBOARD ERROR */}

        {!loading && error && (
          <View className="rounded-xl border border-red-200 bg-red-50 p-6 dark:border-red-900/50 dark:bg-red-950/30">
            <Text className="text-sm font-medium text-red-700 dark:text-red-400">
              {error}
            </Text>

            <Pressable
              onPress={refetch}
              className="mt-4 flex-row items-center self-start rounded-lg bg-red-600 px-4 py-2.5"
            >
              <RefreshCw
                size={15}
                color="#ffffff"
              />

              <Text className="ml-2 text-sm font-semibold text-white">
                Try again
              </Text>
            </Pressable>
          </View>
        )}

        {/* NO SEASONS */}

        {!loading &&
          !error &&
          competitionId &&
          availableSeasons.length === 0 && (
            <View className="items-center rounded-xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
              <Trophy
                size={32}
                color="#9ca3af"
              />

              <Text className="mt-3 text-center text-lg font-bold text-gray-900 dark:text-white">
                No leaderboard seasons available
              </Text>

              <Text className="mt-2 text-center text-sm leading-5 text-gray-500 dark:text-gray-400">
                There are currently no synchronized leaderboard records for this competition.
              </Text>
            </View>
          )}

        {/* SELECT SEASON */}

        {!loading &&
          !error &&
          availableSeasons.length > 0 &&
          !season && (
            <View className="items-center rounded-xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
              <Goal
                size={32}
                color="#4f46e5"
              />

              <Text className="mt-3 text-lg font-bold text-gray-900 dark:text-white">
                Select a season
              </Text>

              <Text className="mt-2 text-center text-sm leading-5 text-gray-500 dark:text-gray-400">
                Choose a season above to view its top scorers and assist providers.
              </Text>
            </View>
          )}

        {/* LEADERBOARD */}

        {!loading &&
          !error &&
          season && (
            <View className="gap-6">
              {/* TABS */}

              <View className="flex-row gap-3">
                <LeaderboardTabButton
                  title="Top Scorers"
                  count={scorers.length}
                  active={activeTab === "scorers"}
                  onPress={() =>
                    setActiveTab("scorers")
                  }
                  icon="goals"
                />

                <LeaderboardTabButton
                  title="Top Assists"
                  count={assists.length}
                  active={activeTab === "assists"}
                  onPress={() =>
                    setActiveTab("assists")
                  }
                  icon="assists"
                />
              </View>

              {/* TOP SCORERS */}

              {activeTab === "scorers" && (
                <LeaderboardSection
                  title="Leading Goalscorers"
                  icon="goals"
                  emptyMessage="No scoring statistics are available for this season."
                >
                  {scorers.map((item, index) => (
                    <View
                      key={item.id}
                      className="relative"
                    >
                      <View className="absolute left-3 top-3 z-10 h-7 w-7 items-center justify-center rounded-full bg-indigo-600">
                        <Text className="text-xs font-bold text-white">
                          {item.rank || index + 1}
                        </Text>
                      </View>

                      <PlayerCard
                        player={item.player}
                        stats={{
                          goals: item.goals,
                          assists: item.assists,
                          appearances: item.appearances,
                          rating: item.rating,
                        }}
                      />

                      <View className="absolute bottom-3 left-12 right-4 flex-row items-center">
                        {item.team.logo_url ? (
                          <Image
                            source={{
                              uri: item.team.logo_url,
                            }}
                            className="mr-2 h-4 w-4"
                            resizeMode="contain"
                          />
                        ) : null}

                        <Text
                          numberOfLines={1}
                          className="flex-1 text-xs text-gray-500 dark:text-gray-400"
                        >
                          {item.team.name}
                          {" · "}
                          {item.assists} assists
                        </Text>
                      </View>
                    </View>
                  ))}
                </LeaderboardSection>
              )}

              {/* TOP ASSISTS */}

              {activeTab === "assists" && (
                <LeaderboardSection
                  title="Leading Assist Providers"
                  icon="assists"
                  emptyMessage="No assist statistics are available for this season."
                >
                  {assists.map((item, index) => (
                    <View
                      key={item.id}
                      className="relative"
                    >
                      <View className="absolute left-3 top-3 z-10 h-7 w-7 items-center justify-center rounded-full bg-indigo-600">
                        <Text className="text-xs font-bold text-white">
                          {index + 1}
                        </Text>
                      </View>

                      <PlayerCard
                        player={item.player}
                        stats={{
                          goals: item.goals,
                          assists: item.assists,
                          appearances: item.appearances,
                          rating: item.rating,
                        }}
                      />

                      <View className="absolute bottom-3 left-12 right-4 flex-row items-center">
                        {item.team.logo_url ? (
                          <Image
                            source={{
                              uri: item.team.logo_url,
                            }}
                            className="mr-2 h-4 w-4"
                            resizeMode="contain"
                          />
                        ) : null}

                        <Text
                          numberOfLines={1}
                          className="flex-1 text-xs text-gray-500 dark:text-gray-400"
                        >
                          {item.team.name}
                          {" · "}
                          {item.goals} goals
                        </Text>
                      </View>
                    </View>
                  ))}
                </LeaderboardSection>
              )}

              <SportsAd />
            </View>
          )}

        {/* BOTTOM AD */}

        <View className="my-8">
          <SportsAd />
        </View>
      </ScrollView>
    </View>
  );
}

// --------------------------------------------------
// LEADERBOARD TAB BUTTON
// --------------------------------------------------

function LeaderboardTabButton({
  title,
  count,
  active,
  onPress,
  icon,
}: {
  title: string;
  count: number;
  active: boolean;
  onPress: () => void;
  icon: "goals" | "assists";
}) {
  const Icon = icon === "goals" ? Goal : Users;

  return (
    <Pressable
      onPress={onPress}
      className={`min-h-[64px] flex-1 flex-row items-center justify-center rounded-xl border px-2 py-3 ${
        active
          ? "border-indigo-600 bg-indigo-600"
          : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
      }`}
    >
      <Icon
        size={18}
        color={active ? "#ffffff" : "#6b7280"}
      />

      <Text
        numberOfLines={1}
        className={`ml-2 text-xs font-bold ${
          active
            ? "text-white"
            : "text-gray-600 dark:text-gray-300"
        }`}
      >
        {title}
      </Text>

      <View
        className={`ml-2 rounded-full px-2 py-1 ${
          active
            ? "bg-white/20"
            : "bg-gray-100 dark:bg-gray-800"
        }`}
      >
        <Text
          className={`text-xs font-bold ${
            active
              ? "text-white"
              : "text-gray-600 dark:text-gray-300"
          }`}
        >
          {count}
        </Text>
      </View>
    </Pressable>
  );
}

// --------------------------------------------------
// REUSABLE LEADERBOARD SECTION
// --------------------------------------------------

function LeaderboardSection({
  title,
  icon,
  emptyMessage,
  children,
}: {
  title: string;
  icon: "goals" | "assists";
  emptyMessage: string;
  children: React.ReactNode;
}) {
  const hasChildren =
    Array.isArray(children)
      ? children.length > 0
      : Boolean(children);

  const Icon = icon === "goals" ? Goal : Users;

  return (
    <View className="mb-8">
      <View className="mb-4 flex-row items-center">
        <Icon
          size={20}
          color="#4f46e5"
        />

        <Text className="ml-2 text-base font-extrabold text-gray-900 dark:text-white">
          {title}
        </Text>
      </View>

      {hasChildren ? (
        <View className="gap-3">
          {children}
        </View>
      ) : (
        <View className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <Text className="text-center text-sm text-gray-500 dark:text-gray-400">
            {emptyMessage}
          </Text>
        </View>
      )}
    </View>
  );
}