import AppLink from "@/components/AppLink";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  RefreshCw,
  Search,
  Users,
} from "lucide-react-native";
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import TeamHeader from "@/components/sports/TeamHeader";
import PlayerCard from "@/components/sports/PlayerCard";

import { useTeam } from "@/hooks/sports/useTeam";
import type { Player } from "@/utils/sports/types/sports";

interface TeamPlayersPageProps {
  params: {
    teamId: string;
  };
}

export default function TeamPlayersPage({
  params,
}: TeamPlayersPageProps) {
  const [search, setSearch] = useState("");
  const [position, setPosition] =
    useState("all");

  const {
    team,
    data,
    loading: teamLoading,
    error: teamError,
    refetch: refetchTeam,
  } = useTeam({
    teamId: params.teamId,
  });

  const players = useMemo<Player[]>(() => {
    if (!data?.players) return [];

    return data.players.map(
      (item) => item.player
    );
  }, [data]);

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

    return Array.from(values);
  }, [players]);

  const filteredPlayers = useMemo(() => {
    let result = players;

    if (position !== "all") {
      result = result.filter((player: any) => {
        const playerPosition =
          player.position ??
          player.position_name ??
          "";

        return (
          String(playerPosition)
            .toLowerCase() ===
          position.toLowerCase()
        );
      });
    }

    if (search.trim()) {
      const query = search
        .trim()
        .toLowerCase();

      result = result.filter((player: any) => {
        const name =
          player.name?.toLowerCase() ?? "";

        const number = String(
          player.number ?? ""
        ).toLowerCase();

        const playerPosition =
          player.position?.toLowerCase() ??
          player.position_name?.toLowerCase() ??
          "";

        return (
          name.includes(query) ||
          number.includes(query) ||
          playerPosition.includes(query)
        );
      });
    }

    return result;
  }, [players, search, position]);

  if (teamLoading) {
    return <LoadingState />;
  }

  if (teamError) {
    return (
      <ErrorState
        onRetry={() => refetchTeam?.()}
      />
    );
  }

  if (!team) {
    return <NotFoundState />;
  }

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-950"
      contentContainerClassName="pb-10"
      showsVerticalScrollIndicator={false}
    >
      <SportsHeader
        title={`${team.name ?? "Team"} Players`}
        subtitle="Squad and player information"
      />

      <View className="px-4 py-5">

        <View className="mt-5 min-w-0">
          {/* Back + refresh */}
          <View className="mb-5 flex-row items-center justify-between">
            <AppLink
              href={`/sports/teams/${params.teamId}`}
              className="flex-row items-center gap-2"
            >
              <ArrowLeft
                size={16}
                color="#6b7280"
              />

              <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
                Back to team
              </Text>
            </AppLink>

            <Pressable
              onPress={() => refetchTeam?.()}
              disabled={teamLoading}
              className={[
                "h-9 flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900",
                teamLoading ? "opacity-60" : "",
              ].join(" ")}
            >
              <RefreshCw
                size={14}
                color={
                  teamLoading
                    ? "#9ca3af"
                    : "#6b7280"
                }
              />

              <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
                Refresh
              </Text>
            </Pressable>
          </View>

          {/* Team header */}
          <TeamHeader team={team} />

          {/* Ad */}
          <View className="my-6">
            <SportsAd />
          </View>

          {/* Page title */}
          <View className="mb-5">
            <View className="flex-row items-center gap-2">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
                <Users
                  size={20}
                  color="#4f46e5"
                />
              </View>

              <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
                Squad
              </Text>
            </View>

            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {players.length}{" "}
              {players.length === 1
                ? "player"
                : "players"}
            </Text>
          </View>

          {/* Search */}
          <View className="mb-4">
            <View className="relative">
              <View className="absolute left-3 top-0 z-10 h-11 items-center justify-center">
                <Search
                  size={16}
                  color="#9ca3af"
                />
              </View>

              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search players..."
                placeholderTextColor="#9ca3af"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-sm text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              />
            </View>
          </View>

          {/* Position filters */}
          {positions.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mb-6"
              contentContainerClassName="gap-2"
            >
              <PositionButton
                label="All"
                active={position === "all"}
                onClick={() =>
                  setPosition("all")
                }
              />

              {positions.map((item) => (
                <PositionButton
                  key={item}
                  label={item}
                  active={
                    position.toLowerCase() ===
                    item.toLowerCase()
                  }
                  onClick={() =>
                    setPosition(item)
                  }
                />
              ))}
            </ScrollView>
          )}

          {/* Players */}
          {filteredPlayers.length === 0 ? (
            <EmptyState
              search={search}
              position={position}
            />
          ) : (
            <PlayersGrid
              players={filteredPlayers}
            />
          )}
        </View>
      </View>
    </ScrollView>
  );
}

function PlayersGrid({
  players,
}: {
  players: any[];
}) {
  return (
    <View className="gap-4">
      {players.map((player) => (
        <PlayerCard
          key={player.id}
          player={player}
        />
      ))}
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

function LoadingState() {
  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-950"
      contentContainerClassName="pb-10"
      showsVerticalScrollIndicator={false}
    >
      <SportsHeader
        title="Players"
        subtitle="Loading squad..."
      />

      <SportsMobileNav />

      <View className="px-4 py-8">
        <SportsSidebar />

        <View className="mt-5">
          <View className="mb-6 rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
            <View className="flex-row items-center gap-4">
              <View className="h-16 w-16 rounded-2xl bg-gray-200 dark:bg-gray-800" />

              <View className="flex-1 gap-3">
                <View className="h-4 w-48 rounded bg-gray-200 dark:bg-gray-800" />

                <View className="h-3 w-28 rounded bg-gray-100 dark:bg-gray-800" />
              </View>
            </View>
          </View>

          <View className="gap-4">
            {Array.from({ length: 9 }).map(
              (_, index) => (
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
              )
            )}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function ErrorState({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-950"
      contentContainerClassName="pb-10"
      showsVerticalScrollIndicator={false}
    >
      <SportsHeader
        title="Players"
        subtitle="Squad information"
      />

      <SportsMobileNav />

      <View className="px-4 py-16">
        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <RefreshCw
              size={32}
              color="#9ca3af"
            />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Unable to load squad
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
              We couldn't retrieve the team
              players right now.
            </Text>

            <Pressable
              onPress={onRetry}
              className="mt-5 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 active:bg-indigo-700"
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
    </ScrollView>
  );
}

function NotFoundState() {
  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-950"
      contentContainerClassName="pb-10"
      showsVerticalScrollIndicator={false}
    >
      <SportsHeader
        title="Players"
        subtitle="Squad information"
      />

      <SportsMobileNav />

      <View className="px-4 py-16">
        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <Users
              size={40}
              color="#9ca3af"
            />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Team not found
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
              We couldn't find this team.
            </Text>

            <AppLink
              href="/sports"
              className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-white">
                Back to sports
              </Text>
            </AppLink>
          </View>
        </View>
      </View>
    </ScrollView>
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
    search || position !== "all";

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
            : "No squad available"}
        </Text>

        <Text className="mt-2 max-w-md text-center text-sm text-gray-500 dark:text-gray-400">
          {filtered
            ? "Try changing your search or position filter."
            : "Player information is not available for this team yet."}
        </Text>
      </View>
    </View>
  );
}