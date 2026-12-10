import { Fragment, useMemo, useState } from "react";
import {
  ArrowLeft,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react-native";
import {
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";
import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";
import PlayerCard from "@/components/sports/PlayerCard";
import PlayerSearchModal from "@/components/sports/PlayerSearchModal";

import type {
  TeamSuggestion,
  CompetitionSuggestion,
} from "@/utils/sports/types/playerSearch";

import { usePlayers } from "@/hooks/sports/usePlayers";

export default function SportsPlayersPage() {
  const [search, setSearch] = useState("");
  const [draftSearch, setDraftSearch] = useState("");
  const [position, setPosition] = useState("all");

  const [searchModalOpen, setSearchModalOpen] =
    useState(false);

  const [selectedTeam, setSelectedTeam] =
    useState<TeamSuggestion | null>(null);

  const [selectedCompetition, setSelectedCompetition] =
    useState<CompetitionSuggestion | null>(null);

  const [selectedYear, setSelectedYear] =
    useState<number | null>(null);

  const {
    players,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    refetch,
  } = usePlayers({
    search,
    team: selectedTeam?.id ?? "",
    competition: selectedCompetition?.id ?? "",
    year: selectedYear ?? "",
  });

  const positions = useMemo(() => {
    const values = new Set<string>();

    players.forEach((player: any) => {
      const value =
        player.position ??
        player.position_name;

      if (value) {
        values.add(String(value));
      }
    });

    return Array.from(values).sort();
  }, [players]);

  const filteredPlayers = useMemo(() => {
    if (position === "all") {
      return players;
    }

    return players.filter((player) => {
      const playerPosition =
        player.position ??
        (player as any).position_name ??
        "";

      return (
        String(playerPosition).toLowerCase() ===
        position.toLowerCase()
      );
    });
  }, [players, position]);

  const handleRefresh = () => {
    void refetch();
  };

  const handleLoadMore = () => {
    if (!loadingMore && hasMore) {
      void loadMore();
    }
  };

  const clearFilters = () => {
    setSelectedTeam(null);
    setSelectedCompetition(null);
    setSelectedYear(null);
  };

  const playersWithAds = useMemo(() => {
    const items: Array<{
      type: "player" | "ad";
      key: string;
      player?: (typeof filteredPlayers)[number];
    }> = [];

    filteredPlayers.forEach((player, index) => {
      items.push({
        type: "player",
        key: `player-${player.id}`,
        player,
      });

      const isEveryFourthPlayer =
        (index + 1) % 4 === 0;

      const isNotLastPlayer =
        index + 1 < filteredPlayers.length;

      if (isEveryFourthPlayer && isNotLastPlayer) {
        items.push({
          type: "ad",
          key: `player-ad-${index + 1}`,
        });
      }
    });

    return items;
  }, [filteredPlayers]);

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <ErrorState onRetry={handleRefresh} />
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Players"
        subtitle="Explore players and player information"
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 20,
          paddingBottom: 112,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Back / Refresh */}
        <View className="mb-5 flex-row items-center justify-between gap-3">
          <AppLink
            href="/sports"
            className="flex-row items-center gap-2"
          >
            <ArrowLeft
              size={16}
              color="#6b7280"
            />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Back to sports
            </Text>
          </AppLink>

          <Pressable
            onPress={handleRefresh}
            disabled={loading}
            className={`h-9 flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900 ${
              loading ? "opacity-60" : ""
            }`}
          >
            <RefreshCw
              size={14}
              color="#6b7280"
            />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Refresh
            </Text>
          </Pressable>
        </View>

        {/* Header */}
        <View className="mb-6">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
              <Users
                size={20}
                color="#4f46e5"
              />
            </View>

            <View className="flex-1">
              <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
                Players
              </Text>

              <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {players.length}{" "}
                {players.length === 1 ? "player" : "players"}{" "}
                available
              </Text>
            </View>
          </View>
        </View>

        {/* Top ad */}
        <View className="mb-6">
          <SportsAd />
        </View>

        {/* Search */}
        <View className="mb-4">
          <Pressable
            onPress={() => {
              setDraftSearch(search);
              setSearchModalOpen(true);
            }}
            className="h-12 flex-row items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 dark:border-gray-800 dark:bg-gray-900"
          >
            <Search
              size={17}
              color="#6366f1"
            />

            <Text
              numberOfLines={1}
              className={`flex-1 text-sm ${
                search
                  ? "text-gray-900 dark:text-white"
                  : "text-gray-400"
              }`}
            >
              {search ||
                "Search players, teams, competitions..."}
            </Text>

            <View className="rounded-lg bg-gray-100 px-2 py-1 dark:bg-gray-800">
              <Text className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                Search
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Selected filters */}
        {(selectedTeam ||
          selectedCompetition ||
          selectedYear !== null) && (
          <View className="mb-5">
            <View className="flex-row flex-wrap gap-2">
              {selectedTeam && (
                <FilterChip
                  label={`Team: ${selectedTeam.name}`}
                  onRemove={() => setSelectedTeam(null)}
                />
              )}

              {selectedCompetition && (
                <FilterChip
                  label={`Competition: ${
                    selectedCompetition.short_name ||
                    selectedCompetition.name
                  }`}
                  onRemove={() =>
                    setSelectedCompetition(null)
                  }
                />
              )}

              {selectedYear !== null && (
                <FilterChip
                  label={`Season: ${selectedYear}`}
                  onRemove={() => setSelectedYear(null)}
                />
              )}
            </View>

            <Pressable
              onPress={clearFilters}
              className="mt-3 self-start px-2 py-1"
            >
              <Text className="text-xs font-bold text-gray-400">
                Clear filters
              </Text>
            </Pressable>
          </View>
        )}

        {/* Position filters */}
        {positions.length > 0 && (
          <View className="mb-6">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                gap: 8,
                paddingRight: 8,
              }}
            >
              <PositionButton
                label="All"
                active={position === "all"}
                onClick={() => setPosition("all")}
              />

              {positions.map((item) => (
                <PositionButton
                  key={item}
                  label={item}
                  active={
                    position.toLowerCase() ===
                    item.toLowerCase()
                  }
                  onClick={() => setPosition(item)}
                />
              ))}
            </ScrollView>
          </View>
        )}

        {/* Result count */}
        {(search || position !== "all") && (
          <Text className="mb-4 text-xs font-medium text-gray-500 dark:text-gray-400">
            Showing {filteredPlayers.length}{" "}
            {filteredPlayers.length === 1
              ? "player"
              : "players"}
          </Text>
        )}

        {/* Players */}
        {filteredPlayers.length === 0 ? (
          <EmptyState
            search={search}
            position={position}
          />
        ) : (
          <View className="gap-4">
            {playersWithAds.map((item) => {
              if (item.type === "ad") {
                return (
                  <View key={item.key}>
                    <SportsAd />
                  </View>
                );
              }

              return (
                <View key={item.key}>
                  <PlayerCard
                    player={item.player!}
                  />
                </View>
              );
            })}
          </View>
        )}

        {/* Load more */}
        {hasMore && filteredPlayers.length > 0 && (
          <View className="mt-6 items-center">
            <Pressable
              onPress={handleLoadMore}
              disabled={loadingMore}
              className={`flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 dark:border-gray-800 dark:bg-gray-900 ${
                loadingMore ? "opacity-60" : ""
              }`}
            >
              {loadingMore && (
                <RefreshCw
                  size={14}
                  color="#6b7280"
                />
              )}

              <Text className="text-xs font-bold text-gray-700 dark:text-gray-300">
                {loadingMore
                  ? "Loading more players..."
                  : "Load more players"}
              </Text>
            </Pressable>
          </View>
        )}

        {!hasMore && players.length > 0 && (
          <Text className="mt-6 text-center text-xs text-gray-400">
            You have reached the end of the players list.
          </Text>
        )}

        {/* Bottom ad */}
        <View className="mt-8">
          <SportsAd />
        </View>
      </ScrollView>

      {/* Player search modal */}
      <PlayerSearchModal
        open={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        search={draftSearch}
        onSearchChange={setDraftSearch}
        onSelectPlayer={(player) => {
          setSearch(player.name);
          setDraftSearch(player.name);
          setSelectedTeam(null);
          setSelectedCompetition(null);
          setSelectedYear(null);
          setSearchModalOpen(false);
        }}
        onSelectTeam={(team) => {
          setSelectedTeam(team);
          setSelectedCompetition(null);
          setSelectedYear(null);
          setSearch("");
          setDraftSearch("");
          setSearchModalOpen(false);
        }}
        onSelectCompetition={(competition) => {
          setSelectedCompetition(competition);
          setSelectedTeam(null);
          setSelectedYear(null);
          setSearch("");
          setDraftSearch("");
          setSearchModalOpen(false);
        }}
        onSelectYear={(year) => {
          setSelectedYear(year);
          setSelectedTeam(null);
          setSelectedCompetition(null);
          setSearch("");
          setDraftSearch("");
          setSearchModalOpen(false);
        }}
      />
    </View>
  );
}

function PositionButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Pressable
      onPress={onClick}
      className={`rounded-xl px-4 py-2.5 ${
        active
          ? "bg-indigo-600"
          : "border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
      }`}
    >
      <Text
        className={`text-xs font-bold ${
          active
            ? "text-white"
            : "text-gray-500 dark:text-gray-400"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function LoadingState() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Players"
        subtitle="Loading players..."
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 24,
          paddingBottom: 112,
        }}
      >
        <View className="mb-6 h-24 rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900" />

        <View className="mb-5 h-11 rounded-xl bg-gray-200 dark:bg-gray-800" />

        <View className="gap-4">
          {Array.from({ length: 9 }).map((_, index) => (
            <View
              key={index}
              className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
            >
              <View className="flex-row items-center gap-4">
                <View className="h-16 w-16 rounded-full bg-gray-200 dark:bg-gray-800" />

                <View className="flex-1 gap-2">
                  <View className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-800" />
                  <View className="h-2.5 w-20 rounded bg-gray-100 dark:bg-gray-800" />
                </View>
              </View>

              <View className="mt-5 h-8 w-full rounded-xl bg-gray-100 dark:bg-gray-800" />
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function ErrorState({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Players"
        subtitle="Player information"
      />

      <View className="flex-1 justify-center px-4">
        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <RefreshCw
              size={32}
              color="#9ca3af"
            />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Unable to load players
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
              We couldn't retrieve player information
              right now.
            </Text>

            <Pressable
              onPress={onRetry}
              className="mt-5 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5"
            >
              <RefreshCw
                size={14}
                color="#ffffff"
              />

              <Text className="text-xs font-bold text-white">
                Try again
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <View className="max-w-full flex-row items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 dark:border-indigo-900/50 dark:bg-indigo-950/30">
      <Text
        numberOfLines={1}
        className="flex-shrink text-xs font-bold text-indigo-700 dark:text-indigo-300"
      >
        {label}
      </Text>

      <Pressable
        onPress={onRemove}
        accessibilityLabel={`Remove ${label} filter`}
        className="shrink-0 rounded-md p-0.5"
      >
        <X
          size={14}
          color="#6366f1"
        />
      </Pressable>
    </View>
  );
}

function EmptyState({
  search,
  position,
}: {
  search: string;
  position: string;
}) {
  const filtered =
    search.trim() || position !== "all";

  return (
    <View className="rounded-2xl border border-gray-200 bg-white px-5 py-14 dark:border-gray-800 dark:bg-gray-900">
      <View className="items-center">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
          <Users
            size={24}
            color="#9ca3af"
          />
        </View>

        <Text className="mt-4 text-center text-base font-extrabold text-gray-900 dark:text-white">
          {filtered
            ? "No players found"
            : "No players available"}
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          {filtered
            ? "Try changing your search or position filter."
            : "Player information is not available yet."}
        </Text>
      </View>
    </View>
  );
}