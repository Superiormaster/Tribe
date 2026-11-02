import React, {
  useMemo,
  useState,
} from "react";

import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  Image,
} from "react-native";

import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Shield,
  Trophy,
  Users,
} from "lucide-react-native";

import AppLink from "@/components/AppLink";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import { useTeams } from "@/hooks/sports/useTeams";

type Team = {
  id: string | number;
  provider_id?: string | number;
  name?: string;
  short_name?: string;
  shortName?: string;
  logo_url?: string;
  image?: string;
  crest?: string;
  competition?: {
    id?: string | number;
    name?: string;
  };
  league?: {
    id?: string | number;
    name?: string;
  };
};

export default function TeamsPage() {
  const {
    teams,
    loading,
    error,
    refetch,
  } = useTeams();

  const [search, setSearch] =
    useState("");

  const [refreshing, setRefreshing] =
    useState(false);

  const teamList = useMemo<Team[]>(() => {
    if (!teams) return [];

    if (Array.isArray(teams)) {
      return teams;
    }

    if (Array.isArray((teams as any).results)) {
      return (teams as any).results;
    }

    if (Array.isArray((teams as any).teams)) {
      return (teams as any).teams;
    }

    return [];
  }, [teams]);

  const filteredTeams = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    if (!query) {
      return teamList;
    }

    return teamList.filter((team) => {
      const name =
        team.name ??
        team.short_name ??
        team.shortName ??
        "";

      const competition =
        team.competition?.name ??
        team.league?.name ??
        "";

      return (
        name
          .toLowerCase()
          .includes(query) ||
        competition
          .toLowerCase()
          .includes(query)
      );
    });
  }, [teamList, search]);

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      await refetch?.();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-950"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
        />
      }
      contentContainerClassName="pb-8"
    >
      <SportsHeader
        title="Teams"
        subtitle="Explore teams, fixtures, results and standings"
      />

      <View className="px-4 py-5">
        {/* Back */}
        <View className="mb-5 flex-row items-center justify-between">
          <AppLink
            href="/sports"
            className="flex-row items-center gap-2"
          >
            <ArrowLeft
              size={15}
              color="#6b7280"
            />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Sports
            </Text>
          </AppLink>

          <Pressable
            onPress={handleRefresh}
            disabled={loading || refreshing}
            className="flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-800 dark:bg-gray-900"
          >
            <RefreshCw
              size={14}
              color={
                loading || refreshing
                  ? "#9ca3af"
                  : "#6b7280"
              }
            />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Refresh
            </Text>
          </Pressable>
        </View>

        {/* Heading */}
        <View className="rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <View className="flex-row items-center justify-between gap-4">
            <View className="flex-1">
              <View className="mb-3 h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/30">
                <Users
                  size={21}
                  color="#4f46e5"
                />
              </View>

              <Text className="text-2xl font-black text-gray-900 dark:text-white">
                Teams
              </Text>

              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Browse teams and explore their matches,
                results, players and league standings.
              </Text>
            </View>

            <View className="items-end">
              <Text className="text-2xl font-black text-gray-900 dark:text-white">
                {teamList.length}
              </Text>

              <Text className="text-xs font-semibold text-gray-400">
                Teams
              </Text>
            </View>
          </View>
        </View>

        {/* Ad */}
        <View className="my-6">
          <SportsAd />
        </View>

        {/* Search */}
        <View className="mb-6">
          <View className="relative">
            <Search
              size={17}
              color="#9ca3af"
              style={{
                position: "absolute",
                left: 15,
                top: 15,
                zIndex: 2,
              }}
            />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search teams..."
              placeholderTextColor="#9ca3af"
              className="h-12 rounded-2xl border border-gray-200 bg-white pl-11 pr-4 text-sm font-medium text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
            />
          </View>
        </View>

        {/* Loading */}
        {loading && (
          <TeamsLoading />
        )}

        {/* Error */}
        {!loading && error && (
          <TeamsError
            onRetry={handleRefresh}
          />
        )}

        {/* Empty */}
        {!loading &&
          !error &&
          filteredTeams.length === 0 && (
            <TeamsEmpty
              searched={Boolean(
                search.trim()
              )}
            />
          )}

        {/* Teams */}
        {!loading &&
          !error &&
          filteredTeams.length > 0 && (
            <View className="gap-4">
              {filteredTeams.map(
                (team) => (
                  <TeamCard
                    key={String(team.id)}
                    team={team}
                  />
                )
              )}
            </View>
          )}

        {/* Bottom ad */}
        <View className="mt-8">
          <SportsAd />
        </View>
      </View>
    </ScrollView>
  );
}

function TeamCard({
  team,
}: {
  team: Team;
}) {
  const logo =
    team.logo_url ??
    team.image ??
    team.crest;

  const name =
    team.name ??
    team.short_name ??
    team.shortName ??
    "Team";

  const competition =
    team.competition?.name ??
    team.league?.name;

  return (
    <AppLink
      href={`/sports/teams/${team.provider_id}`}
      className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
    >
      <View className="flex-row items-center gap-4">
        <View className="h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gray-50 dark:bg-gray-800">
          {logo ? (
            <Image
              source={{ uri: logo }}
              className="h-10 w-10"
              resizeMode="contain"
            />
          ) : (
            <Shield
              size={25}
              color="#9ca3af"
            />
          )}
        </View>

        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-sm font-black text-gray-900 dark:text-white"
          >
            {name}
          </Text>

          {competition && (
            <View className="mt-1 flex-row items-center gap-1.5">
              <Trophy
                size={12}
                color="#9ca3af"
              />

              <Text
                numberOfLines={1}
                className="flex-1 text-xs font-semibold text-gray-500 dark:text-gray-400"
              >
                {competition}
              </Text>
            </View>
          )}
        </View>

        <ChevronRight
          size={17}
          color="#d1d5db"
        />
      </View>

      <View className="mt-5 flex-row items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
        <Text className="text-[10px] font-black uppercase tracking-wide text-gray-400">
          Team profile
        </Text>

        <Text className="text-[10px] font-black text-indigo-600 dark:text-indigo-400">
          View team
        </Text>
      </View>
    </AppLink>
  );
}

function TeamsLoading() {
  return (
    <View className="gap-4">
      {Array.from({ length: 6 }).map(
        (_, index) => (
          <View
            key={index}
            className="h-36 rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
          />
        )
      )}
    </View>
  );
}

function TeamsError({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-6 py-14 dark:border-gray-800 dark:bg-gray-900">
      <AlertCircle
        size={36}
        color="#9ca3af"
      />

      <Text className="mt-4 text-center text-lg font-black text-gray-900 dark:text-white">
        Unable to load teams
      </Text>

      <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
        We couldn't retrieve the team list right now.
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
  );
}

function TeamsEmpty({
  searched,
}: {
  searched: boolean;
}) {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-6 py-14 dark:border-gray-800 dark:bg-gray-900">
      <Users
        size={36}
        color="#d1d5db"
      />

      <Text className="mt-4 text-center text-lg font-black text-gray-900 dark:text-white">
        {searched
          ? "No teams found"
          : "No teams available"}
      </Text>

      <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
        {searched
          ? "Try searching for another team."
          : "There are no teams available right now."}
      </Text>
    </View>
  );
}