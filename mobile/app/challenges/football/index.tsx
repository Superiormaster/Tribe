import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  SectionList,
  Text,
  View,
} from "react-native";
import { ArrowLeft } from "lucide-react-native";

import AppLink from "@/components/AppLink";
import ChallengeAd from "@/components/challenges/ChallengeAd";
import FootballInstructionsModal from "@/components/challenges/football/FootballInstructionsModal";

import {
  getFootballMatches,
  type FootballMatch,
} from "@/lib/challenges";


interface MatchSection {
  title: string;
  dateKey: string;
  data: FootballMatch[];
}


function formatKickoff(date: string) {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "Time unavailable";
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}


function getTeamName(team: unknown): string {
  if (typeof team === "string") {
    return team;
  }

  if (
    team &&
    typeof team === "object" &&
    "name" in team &&
    typeof team.name === "string"
  ) {
    return team.name;
  }

  return "Unknown team";
}


function getCompetitionName(
  competition: unknown
): string {
  if (
    competition &&
    typeof competition === "object" &&
    "name" in competition &&
    typeof competition.name === "string"
  ) {
    return competition.name;
  }

  return "Football";
}


function getLocalDateKey(date: string): string {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "unknown";
  }

  const year = value.getFullYear();

  const month = String(
    value.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    value.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}


function getDateGroupLabel(dateKey: string): string {
  if (dateKey === "unknown") {
    return "DATE UNAVAILABLE";
  }

  const today = new Date();

  const tomorrow = new Date();
  tomorrow.setDate(
    tomorrow.getDate() + 1
  );

  const todayKey = getLocalDateKey(
    today.toISOString()
  );

  const tomorrowKey = getLocalDateKey(
    tomorrow.toISOString()
  );

  if (dateKey === todayKey) {
    return "TODAY";
  }

  if (dateKey === tomorrowKey) {
    return "TOMORROW";
  }

  const [year, month, day] =
    dateKey.split("-").map(Number);

  const date = new Date(
    year,
    month - 1,
    day
  );

  return new Intl.DateTimeFormat(
    undefined,
    {
      weekday: "long",
      month: "long",
      day: "numeric",
    }
  ).format(date).toUpperCase();
}


function MatchCard({
  match,
}: {
  match: FootballMatch;
}) {
  const homeTeam = getTeamName(
    match.home_team
  );

  const awayTeam = getTeamName(
    match.away_team
  );

  const competitionName =
    getCompetitionName(match.competition);

  return (
    <AppLink
      href={`/challenges/football/create?match=${match.id}`}
      className="mb-3 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
    >
      <View className="flex-row items-center justify-between gap-4">

        <View className="min-w-0 flex-1">

          <Text
            numberOfLines={1}
            className="mb-3 text-xs font-semibold text-indigo-600 dark:text-indigo-400"
          >
            {competitionName}
          </Text>

          <Text
            numberOfLines={1}
            className="text-base font-bold text-gray-900 dark:text-white"
          >
            {homeTeam}
          </Text>

          <Text className="my-1 text-xs font-medium text-gray-400">
            VS
          </Text>

          <Text
            numberOfLines={1}
            className="text-base font-bold text-gray-900 dark:text-white"
          >
            {awayTeam}
          </Text>

        </View>

        <View className="shrink-0 items-end">

          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            {formatKickoff(match.kickoff_at)}
          </Text>

          <Text className="mt-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            Predict & Stake →
          </Text>

        </View>

      </View>
    </AppLink>
  );
}


function LoadingSkeleton() {
  return (
    <View className="gap-3">
      {Array.from({ length: 10 }).map((_, index) => (
        <View
          key={index}
          className="h-24 rounded-2xl bg-gray-200 dark:bg-gray-800"
        />
      ))}
    </View>
  );
}


export default function FootballChallengesPage() {

  const [matches, setMatches] =
    useState<FootballMatch[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [loadingMore, setLoadingMore] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [page, setPage] =
    useState(1);

  const [hasMore, setHasMore] =
    useState(true);

  const loadingMoreRef = useRef(false);

  const [instructionsOpen, setInstructionsOpen] =
    useState(false);


  const groupedMatches = useMemo<MatchSection[]>(() => {
    const groups = matches.reduce<
      Record<string, FootballMatch[]>
    >((result, match) => {
      const dateKey = getLocalDateKey(
        match.kickoff_at
      );

      if (!result[dateKey]) {
        result[dateKey] = [];
      }

      result[dateKey].push(match);

      return result;
    }, {});

    return Object.entries(groups).map(
      ([dateKey, data]) => ({
        title: getDateGroupLabel(dateKey),
        dateKey,
        data,
      })
    );
  }, [matches]);


  const loadMatches = useCallback(
    async (
      pageToLoad: number,
      initial = false
    ) => {
      try {
        if (initial) {
          setLoading(true);
        } else {
          setLoadingMore(true);
        }

        setError(null);

        const response =
          await getFootballMatches(
            undefined,
            pageToLoad
          );

        setMatches((current) => {
          if (initial) {
            return response.matches;
          }

          const existingIds = new Set(
            current.map((match) => match.id)
          );

          const newMatches =
            response.matches.filter(
              (match) =>
                !existingIds.has(match.id)
            );

          return [
            ...current,
            ...newMatches,
          ];
        });

        setPage(pageToLoad);

        setHasMore(
          Boolean(response.next)
        );

      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load football matches."
        );
      } finally {
        if (initial) {
          setLoading(false);
        } else {
          setLoadingMore(false);
        }
      }
    },
    []
  );


  useEffect(() => {
    void loadMatches(1, true);
  }, [loadMatches]);


  const handleLoadMore = useCallback(() => {
    if (
      loading ||
      loadingMoreRef.current ||
      loadingMore ||
      !hasMore
    ) {
      return;
    }

    loadingMoreRef.current = true;

    void loadMatches(page + 1).finally(() => {
      loadingMoreRef.current = false;
    });
  }, [
    loading,
    loadingMore,
    hasMore,
    page,
    loadMatches,
  ]);


  const renderHeader = useMemo(() => (
    <View>

      <View className="mb-5 flex-row items-center justify-between">

        <AppLink
          href="/challenges"
          className="py-2 flex flex-row items-center gap-3"
        >
          <ArrowLeft
            size={20}
            color="#6B7280"
            strokeWidth={2}
          />
          <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
            All Challenges
          </Text>
        </AppLink>

        <AppLink
          href="/challenges/football/bets"
          className="py-2"
        >
          <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
            Stake List
          </Text>
        </AppLink>

      </View>


      <View className="mb-6">

        <View className="gap-4">

          <View className="flex-row items-center gap-3">

            <Text className="text-3xl">
              ⚽
            </Text>

            <View className="flex-1">

              <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                Football Challenges
              </Text>

              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Choose a match and create your prediction challenge.
              </Text>

            </View>

          </View>


          <View className="self-start">

            <View className="rounded-xl border border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/40">

              <Text
                onPress={() => setInstructionsOpen(true)}
                className="px-4 py-3 text-sm font-semibold text-indigo-700 dark:text-indigo-300"
              >
                ⓘ  How it works
              </Text>

            </View>

          </View>

        </View>

      </View>


      <View className="mb-6">
        <ChallengeAd />
      </View>


      {error && (
        <View className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
          <Text className="text-sm text-red-700 dark:text-red-400">
            {error}
          </Text>
        </View>
      )}

    </View>
  ), [error]);


  const renderEmpty = () => {
    if (loading) {
      return null;
    }

    return (
      <View className="items-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 dark:border-gray-700 dark:bg-gray-900">

        <Text className="text-4xl">
          ⚽
        </Text>

        <Text className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
          No matches available
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          There are currently no football matches available for challenges.
        </Text>

      </View>
    );
  };


  const renderSectionHeader = ({
    section,
  }: {
    section: MatchSection;
  }) => (
    <View className="bg-gray-50 py-3 dark:bg-gray-900">

      <Text className="text-sm font-bold tracking-wide text-indigo-600 dark:text-indigo-400">
        {section.title}
      </Text>

      {section.dateKey !== "unknown" && (
        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {section.dateKey}
        </Text>
      )}

    </View>
  );


  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View className="min-h-20 flex-row items-center justify-center gap-2">

          <ActivityIndicator
            size="small"
            color="#4F46E5"
          />

          <Text className="text-sm text-gray-500 dark:text-gray-400">
            Loading more matches...
          </Text>

        </View>
      );
    }

    if (!hasMore && matches.length > 0) {
      return (
        <View className="py-6">
          <Text className="text-center text-xs text-gray-400">
            You have reached the end of the available matches.
          </Text>
        </View>
      );
    }

    return <View className="h-6" />;
  };


  return (
    <View className="min-h-0 flex-1 bg-gray-50 dark:bg-gray-900">

      {loading ? (
        <SectionList
          sections={[]}
          renderItem={() => null}
          ListHeaderComponent={
            <View className="px-4 py-6">
              {renderHeader}
              <LoadingSkeleton />
            </View>
          }
          keyExtractor={(_, index) => String(index)}
          className="flex-1"
          contentContainerStyle={{
            paddingBottom: 24,
          }}
        />
      ) : (
        <SectionList
          sections={groupedMatches}
          renderItem={({ item }) => (
            <MatchCard match={item} />
          )}
          renderSectionHeader={renderSectionHeader}
          keyExtractor={(item) => String(item.id)}
          ListHeaderComponent={
            <View className="px-4 pt-6">
              {renderHeader}
            </View>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: 24,
            flexGrow: 1,
          }}
          className="flex-1"
        />
      )}

      <FootballInstructionsModal
        open={instructionsOpen}
        onClose={() => setInstructionsOpen(false)}
      />

    </View>
  );
}