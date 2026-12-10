import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Shield,
  Users,
  UserRound,
} from "lucide-react-native";

import AppLink from "@/components/AppLink";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";
import TeamHeader from "@/components/sports/TeamHeader";

import { useTeam } from "@/hooks/sports/useTeam";
import { useTeamMatches } from "@/hooks/sports/useTeamMatches";

interface TeamPlayersPageProps {
  params: {
    teamId: string;
  };
}

interface TeamPlayer {
  id: number;
  player_id: number;
  name: string;
  photo_url: string | null;
  nationality: string | null;
  age: number | null;
  injured: boolean;
  player_position: string | null;
  position: string | null;
  shirt_number: number | null;
  is_current: boolean;
  season_name: number | null;
}

interface PaginatedPlayers {
  count: number;
  next: string | null;
  previous: string | null;
  results: TeamPlayer[];
}

type PositionFilter =
  | "All"
  | "Goalkeepers"
  | "Defenders"
  | "Midfielders"
  | "Forwards";

const PAGE_SIZE = 20;

const POSITIONS: PositionFilter[] = [
  "All",
  "Goalkeepers",
  "Defenders",
  "Midfielders",
  "Forwards",
];

export default function TeamPlayersPage({
  params,
}: TeamPlayersPageProps) {
  const {
    team,
    loading: teamLoading,
    error: teamError,
    refetch: refetchTeam,
  } = useTeam({
    teamId: params.teamId,
  });

  const { matches } = useTeamMatches({
    teamId: params.teamId,
  });

  const [players, setPlayers] = useState<TeamPlayer[]>([]);
  const [count, setCount] = useState(0);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [position, setPosition] =
    useState<PositionFilter>("All");

  const [playersLoading, setPlayersLoading] =
    useState(true);

  const [playersError, setPlayersError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const matchCountry = useMemo(() => {
    for (const match of matches ?? []) {
      const country =
        match.competition?.country ??
        match.competition_country ??
        match.competition?.country_data;

      if (country?.name || country?.flag_url) {
        return country;
      }
    }

    return null;
  }, [matches]);

  const teamCountry = useMemo(() => {
    const country = team?.country;

    return {
      name: country?.name ?? matchCountry?.name ?? null,
      flag_url:
        country?.flag_url ??
        matchCountry?.flag_url ??
        null,
    };
  }, [team, matchCountry]);

  const fetchPlayers = useCallback(
    async (signal?: AbortSignal) => {
      if (!params.teamId) {
        setPlayersLoading(false);
        return;
      }

      setPlayersLoading(true);
      setPlayersError("");

      try {
        const query = new URLSearchParams({
          page: String(page),
          page_size: String(PAGE_SIZE),
        });

        if (search) {
          query.set("search", search);
        }

        if (position !== "All") {
          query.set(
            "position",
            position === "Goalkeepers"
              ? "Goalkeeper"
              : position.slice(0, -1)
          );
        }

        const apiUrl = process.env.EXPO_PUBLIC_API_URL;

        if (!apiUrl) {
          throw new Error("API URL is not configured.");
        }

        const response = await fetch(
          `${apiUrl}/api/sports/teams/${params.teamId}/players/?${query.toString()}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "Team not found."
              : "Unable to retrieve team players."
          );
        }

        const result: PaginatedPlayers =
          await response.json();

        setPlayers(result.results ?? []);
        setCount(result.count ?? 0);

        setTotalPages(
          Math.max(
            1,
            Math.ceil((result.count ?? 0) / PAGE_SIZE)
          )
        );
      } catch (error: unknown) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        setPlayersError(
          error instanceof Error
            ? error.message
            : "Something went wrong."
        );
      } finally {
        setPlayersLoading(false);
        setRefreshing(false);
      }
    },
    [params.teamId, page, search, position]
  );

  useEffect(() => {
    const controller = new AbortController();

    fetchPlayers(controller.signal);

    return () => controller.abort();
  }, [fetchPlayers]);

  const handleSearch = () => {
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handlePositionChange = (value: PositionFilter) => {
    setPosition(value);
    setPage(1);
  };

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      await Promise.all([
        refetchTeam?.(),
        fetchPlayers(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];

    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);

    for (let index = start; index <= end; index++) {
      pages.push(index);
    }

    return pages;
  }, [page, totalPages]);

  if (teamLoading && !team) {
    return <LoadingState />;
  }

  if (teamError) {
    return (
      <MessageState
        title="Unable to load team"
        message="We couldn't retrieve the team information."
        onRetry={() => refetchTeam?.()}
      />
    );
  }

  if (!team) {
    return (
      <MessageState
        title="Team not found"
        message="We couldn't find the requested team."
      />
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-28"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <SportsHeader
          title={`${team.name ?? "Team"} Squad`}
          subtitle="Players, positions and squad information"
        />

        <View className="px-4 py-5">
          {/* Navigation */}
          <View className="mb-5 flex-row items-center justify-between">
            <AppLink
              href={`/sports/teams/${params.teamId}`}
              className="flex-row items-center gap-2"
            >
              <ArrowLeft size={16} color="#6b7280" />

              <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
                Back to team
              </Text>
            </AppLink>

            <Pressable
              onPress={handleRefresh}
              disabled={refreshing || playersLoading}
              className={[
                "h-9 flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900",
                refreshing || playersLoading
                  ? "opacity-50"
                  : "",
              ].join(" ")}
            >
              {refreshing ? (
                <ActivityIndicator size="small" color="#6b7280" />
              ) : (
                <RefreshCw size={14} color="#6b7280" />
              )}

              <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
                Refresh
              </Text>
            </Pressable>
          </View>

          {/* Team information */}
          <TeamHeader
            team={team}
            teamId={params.teamId}
            country={teamCountry}
          />

          <View className="my-6">
            <SportsAd />
          </View>

          {/* Squad heading */}
          <View className="mb-5 flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
              <Users size={20} color="#4f46e5" />
            </View>

            <View className="flex-1">
              <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
                First team squad
              </Text>

              <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {count} registered players
              </Text>
            </View>
          </View>

          {/* Squad summary */}
          <View className="mb-6 flex-row flex-wrap gap-3">
            <View className="w-[48%]">
              <SquadSummary label="Total players" value={count} />
            </View>

            <View className="w-[48%]">
              <SquadSummary label="Goalkeepers" value={0} />
            </View>

            <View className="w-[48%]">
              <SquadSummary label="Defenders" value={0} />
            </View>

            <View className="w-[48%]">
              <SquadSummary label="Midfielders" value={0} />
            </View>
          </View>

          {/* Search */}
          <View className="mb-5">
            <View className="flex-row gap-2">
              <View className="h-12 min-w-0 flex-1 flex-row items-center rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900">
                <Search size={16} color="#9ca3af" />

                <TextInput
                  value={searchInput}
                  onChangeText={setSearchInput}
                  onSubmitEditing={handleSearch}
                  placeholder="Search players or nationality..."
                  placeholderTextColor="#9ca3af"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="search"
                  className="ml-2 h-full flex-1 text-sm text-gray-900 dark:text-white"
                />
              </View>

              <Pressable
                onPress={handleSearch}
                className="h-12 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4"
              >
                <Search size={16} color="#ffffff" />

                <Text className="text-xs font-bold text-white">
                  Search
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Position filters */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-6"
            contentContainerClassName="gap-2"
          >
            {POSITIONS.map((item) => (
              <PositionButton
                key={item}
                label={item}
                active={position === item}
                onPress={() => handlePositionChange(item)}
              />
            ))}
          </ScrollView>

          {/* Players */}
          {playersLoading ? (
            <PlayersLoading />
          ) : playersError ? (
            <MessageState
              title="Unable to load squad"
              message={playersError}
              onRetry={() => fetchPlayers()}
              compact
            />
          ) : players.length === 0 ? (
            <EmptyState
              filtered={Boolean(search || position !== "All")}
            />
          ) : (
            <>
              <View className="mb-4 flex-row items-center justify-between">
                <Text className="text-xs text-gray-500 dark:text-gray-400">
                  Showing {players.length} of {count} players
                </Text>

                <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  Page {page} of {totalPages}
                </Text>
              </View>

              <View className="gap-3">
                {players.map((player, index) => (
                  <React.Fragment key={`player-item-${player.id}`}>
                    <PlayerCard player={player} />

                    {(index + 1) % 4 === 0 &&
                      index + 1 < players.length && (
                        <View className="my-1">
                          <SportsAd />
                        </View>
                      )}
                  </React.Fragment>
                ))}
              </View>

              {/* Pagination */}
              {totalPages > 1 && (
                <View className="mt-8 flex-row flex-wrap items-center justify-center gap-2">
                  <Pressable
                    disabled={page <= 1}
                    onPress={() =>
                      setPage((current) =>
                        Math.max(1, current - 1)
                      )
                    }
                    className={[
                      "h-10 flex-row items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900",
                      page <= 1 ? "opacity-40" : "",
                    ].join(" ")}
                  >
                    <ChevronLeft size={16} color="#6b7280" />

                    <Text className="text-xs font-bold text-gray-600 dark:text-gray-300">
                      Previous
                    </Text>
                  </Pressable>

                  {pageNumbers.map((number) => (
                    <Pressable
                      key={number}
                      onPress={() => setPage(number)}
                      className={[
                        "h-10 min-w-10 items-center justify-center rounded-xl px-3",
                        page === number
                          ? "bg-indigo-600"
                          : "border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900",
                      ].join(" ")}
                    >
                      <Text
                        className={[
                          "text-xs font-bold",
                          page === number
                            ? "text-white"
                            : "text-gray-600 dark:text-gray-300",
                        ].join(" ")}
                      >
                        {number}
                      </Text>
                    </Pressable>
                  ))}

                  <Pressable
                    disabled={page >= totalPages}
                    onPress={() =>
                      setPage((current) =>
                        Math.min(totalPages, current + 1)
                      )
                    }
                    className={[
                      "h-10 flex-row items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900",
                      page >= totalPages ? "opacity-40" : "",
                    ].join(" ")}
                  >
                    <Text className="text-xs font-bold text-gray-600 dark:text-gray-300">
                      Next
                    </Text>

                    <ChevronRight size={16} color="#6b7280" />
                  </Pressable>
                </View>
              )}
            </>
          )}

          <View className="mt-8">
            <SportsAd />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function PlayerCard({
  player,
}: {
  player: TeamPlayer;
}) {
  const playerPosition =
    player.position ||
    player.player_position ||
    "Position unavailable";

  return (
    <AppLink
      href={`/sports/players/${player.player_id}`}
      className="flex-row items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
    >
      <View className="relative h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gray-100 dark:bg-gray-800">
        {player.photo_url ? (
          <Image
            source={{ uri: player.photo_url }}
            className="h-full w-full"
            resizeMode="cover"
          />
        ) : (
          <UserRound size={30} color="#9ca3af" />
        )}

        {player.shirt_number !== null && (
          <View className="absolute bottom-0 right-0 rounded-tl-lg bg-indigo-600 px-2 py-0.5">
            <Text className="text-[10px] font-black text-white">
              {player.shirt_number}
            </Text>
          </View>
        )}
      </View>

      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className="text-sm font-extrabold text-gray-900 dark:text-white"
        >
          {player.name}
        </Text>

        <Text className="mt-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
          {playerPosition}
        </Text>

        <Text
          numberOfLines={1}
          className="mt-1 text-[11px] text-gray-500 dark:text-gray-400"
        >
          {player.nationality || "Nationality unavailable"}
        </Text>
      </View>
    </AppLink>
  );
}

function SquadSummary({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <Text className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
        {label}
      </Text>

      <Text className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
        {value}
      </Text>
    </View>
  );
}

function PositionButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={[
        "rounded-xl px-4 py-2.5",
        active
          ? "bg-indigo-600"
          : "border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900",
      ].join(" ")}
    >
      <Text
        className={[
          "text-xs font-bold",
          active
            ? "text-white"
            : "text-gray-500 dark:text-gray-400",
        ].join(" ")}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function PlayersLoading() {
  return (
    <View className="gap-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <View
          key={index}
          className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
        >
          <View className="flex-row items-center gap-4">
            <View className="h-16 w-16 rounded-2xl bg-gray-200 dark:bg-gray-800" />

            <View className="flex-1 gap-3">
              <View className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-800" />
              <View className="h-3 w-20 rounded bg-gray-100 dark:bg-gray-800" />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

function EmptyState({
  filtered,
}: {
  filtered: boolean;
}) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white px-5 py-14 dark:border-gray-800 dark:bg-gray-900">
      <View className="items-center">
        <Shield size={36} color="#9ca3af" />

        <Text className="mt-4 text-base font-extrabold text-gray-900 dark:text-white">
          {filtered ? "No players found" : "No squad available"}
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          {filtered
            ? "Try another search or position filter."
            : "Player information is not available for this team yet."}
        </Text>
      </View>
    </View>
  );
}

function MessageState({
  title,
  message,
  onRetry,
  compact = false,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
  compact?: boolean;
}) {
  return (
    <View
      className={[
        "rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900",
        compact ? "" : "mx-4 my-16",
      ].join(" ")}
    >
      <View className="items-center">
        <Users size={36} color="#9ca3af" />

        <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
          {title}
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          {message}
        </Text>

        {onRetry && (
          <Pressable
            onPress={onRetry}
            className="mt-5 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5"
          >
            <RefreshCw size={14} color="#ffffff" />

            <Text className="text-xs font-bold text-white">
              Try again
            </Text>
          </Pressable>
        )}

        {!compact && (
          <AppLink
            href="/sports"
            className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5"
          >
            <Text className="text-xs font-bold text-white">
              Back to sports
            </Text>
          </AppLink>
        )}
      </View>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pb-28 pt-8"
        showsVerticalScrollIndicator={false}
      >
        <SportsHeader
          title="Team squad"
          subtitle="Loading players..."
        />

        <View className="mt-6 gap-5">
          <View className="h-32 rounded-3xl bg-gray-200 dark:bg-gray-800" />

          <View className="flex-row flex-wrap gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <View
                key={index}
                className="h-20 w-[48%] rounded-2xl bg-gray-200 dark:bg-gray-800"
              />
            ))}
          </View>

          <View className="gap-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <View
                key={index}
                className="h-24 rounded-2xl bg-gray-200 dark:bg-gray-800"
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}