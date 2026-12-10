import AppLink from "@/components/AppLink";

import {
  useState,
} from "react";

import {
  useSportsSearch,
  type CategoryPagination,
} from "@/hooks/sports/useSportsSearch";

import {
  ArrowLeft,
  CalendarDays,
  Search,
  Trophy,
  Users,
  ChevronRight,
  X,
} from "lucide-react-native";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

type SearchTab =
  | "all"
  | "teams"
  | "competitions"
  | "matches";

export default function SportsSearchPage() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");

  const [activeTab, setActiveTab] =
    useState<SearchTab>("all");
  
  const [page, setPage] = useState(1);
  
  const PAGE_SIZE = 8;

  // Backend search
  const {
    results,
    counts,
    pagination,
    total,
    loading: isLoading,
    error,
    refetch,
  } = useSportsSearch(
    submittedQuery,
    "all",
    Boolean(submittedQuery.trim()),
    page,
    PAGE_SIZE
  );

  const filteredTeams = results.teams ?? [];

  const filteredCompetitions =
    results.competitions ?? [];

  const filteredMatches = results.matches ?? [];

  const totalResults =
    counts.teams +
    counts.competitions +
    counts.matches;

  function handleSubmit() {
    const trimmed = query.trim();
  
    if (!trimmed) {
      clearSearch();
      return;
    }
  
    setPage(1);
    setActiveTab("all");
    setSubmittedQuery(trimmed);
  }
  
  function clearSearch() {
    setQuery("");
    setSubmittedQuery("");
    setActiveTab("all");
    setPage(1);
  }
  
  const activeTabCount =
    activeTab === "teams"
      ? counts.teams
      : activeTab === "competitions"
        ? counts.competitions
        : activeTab === "matches"
          ? counts.matches
          : totalResults;

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Search Sports"
        subtitle="Find teams, competitions and matches"
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 112 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-7xl px-4 py-5">
          {/* Back */}
          <AppLink
            href="/sports"
            className="mb-5 flex-row items-center gap-2 self-start"
          >
            <ArrowLeft size={16} color="#6B7280" />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Sports home
            </Text>
          </AppLink>

          {/* Search Box */}
          <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <View className="w-full">
              <View className="mb-5 items-center">
                <Text className="text-2xl font-black text-gray-900 dark:text-white">
                  Search sports
                </Text>

                <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
                  Search for teams, competitions or matches.
                </Text>
              </View>

              <View className="flex-row items-center rounded-2xl border border-gray-200 bg-gray-50 px-3 dark:border-gray-700 dark:bg-gray-950">
                <Search size={20} color="#9CA3AF" />

                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  onSubmitEditing={handleSubmit}
                  returnKeyType="search"
                  placeholder="Search Arsenal, Premier League..."
                  placeholderTextColor="#9CA3AF"
                  className="h-14 min-w-0 flex-1 px-3 text-sm font-medium text-gray-900 dark:text-white"
                  accessibilityLabel="Search teams, competitions and matches"
                />

                {query.length > 0 && (
                  <Pressable
                    onPress={clearSearch}
                    className="mr-2 rounded-lg p-2"
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                  >
                    <X size={17} color="#9CA3AF" />
                  </Pressable>
                )}

                <Pressable
                  onPress={handleSubmit}
                  className="rounded-xl bg-indigo-600 px-4 py-3 active:bg-indigo-700"
                  accessibilityRole="button"
                >
                  <Text className="text-xs font-bold text-white">
                    Search
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* Top Ad */}
          <View className="my-6">
            <SportsAd />
          </View>

          {/* Results */}
          {!submittedQuery ? (
            <SearchSuggestions />
          ) : (
            <View>
              <View className="mb-5 flex-row items-center justify-between">
                <View className="min-w-0 flex-1">
                  <Text className="text-lg font-extrabold text-gray-900 dark:text-white">
                    Search results
                  </Text>

                  <Text
                    className="mt-1 text-xs text-gray-500 dark:text-gray-400"
                    numberOfLines={2}
                  >
                    Results for "{submittedQuery}"
                  </Text>
                </View>

                {!isLoading && (
                  <View className="ml-3 rounded-full bg-gray-100 px-3 py-1 dark:bg-gray-800">
                    <Text className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                      {totalResults} results
                    </Text>
                  </View>
                )}
              </View>

              <SearchTabs
                activeTab={activeTab}
                setActiveTab={(tab) => {
                  setActiveTab(tab);
                  setPage(1);
                }}
                teams={counts.teams}
                competitions={counts.competitions}
                matches={counts.matches}
              />

              {isLoading ? (
                <LoadingState />
              ) : error ? (
                <View className="items-center rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950">
                  <Text className="text-sm font-bold text-red-600 dark:text-red-400">
                    Search failed
                  </Text>
              
                  <Text className="mt-2 text-center text-xs text-red-500">
                    {error}
                  </Text>
              
                  <Pressable
                    onPress={() => void refetch()}
                    className="mt-4 rounded-xl bg-red-600 px-4 py-2"
                  >
                    <Text className="text-xs font-bold text-white">
                      Try again
                    </Text>
                  </Pressable>
                </View>
              ) : activeTabCount === 0 ? (
                <EmptyState query={submittedQuery} />
              ) : (
                <>
                  <SearchResults
                    activeTab={activeTab}
                    teams={filteredTeams}
                    competitions={filteredCompetitions}
                    matches={filteredMatches}
                    onViewAll={(tab) => {
                      setActiveTab(tab);
                      setPage(1);
                    }}
                  />

                  {activeTab !== "all" && (
                    <SearchPagination
                      pagination={pagination[activeTab]}
                      loading={isLoading}
                      onPageChange={setPage}
                    />
                  )}
                </>
              )}
            </View>
          )}

          {/* Bottom Ad */}
          <View className="mt-8">
            <SportsAd />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Search Suggestions                                                         */
/* -------------------------------------------------------------------------- */

function SearchSuggestions() {
  const suggestions = [
    {
      icon: Users,
      title: "Search teams",
      description: "Find football clubs and national teams.",
    },
    {
      icon: Trophy,
      title: "Search competitions",
      description: "Find leagues, cups and tournaments.",
    },
    {
      icon: CalendarDays,
      title: "Search matches",
      description: "Find fixtures and previous results.",
    },
  ];

  return (
    <View>
      <Text className="mb-4 text-base font-extrabold text-gray-900 dark:text-white">
        What are you looking for?
      </Text>

      <View className="gap-3">
        {suggestions.map((item) => {
          const Icon = item.icon;

          return (
            <View
              key={item.title}
              className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
            >
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950">
                <Icon size={20} color="#4F46E5" />
              </View>

              <Text className="mt-4 text-sm font-extrabold text-gray-900 dark:text-white">
                {item.title}
              </Text>

              <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                {item.description}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Search Tabs                                                                */
/* -------------------------------------------------------------------------- */

function SearchTabs({
  activeTab,
  setActiveTab,
  teams,
  competitions,
  matches,
}: {
  activeTab: SearchTab;
  setActiveTab: (tab: SearchTab) => void;
  teams: number;
  competitions: number;
  matches: number;
}) {
  const tabs = [
    {
      key: "all" as SearchTab,
      label: "All",
      count: teams + competitions + matches,
    },
    {
      key: "teams" as SearchTab,
      label: "Teams",
      count: teams,
    },
    {
      key: "competitions" as SearchTab,
      label: "Competitions",
      count: competitions,
    },
    {
      key: "matches" as SearchTab,
      label: "Matches",
      count: matches,
    },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="mb-5 border-b border-gray-200 dark:border-gray-800"
    >
      <View className="flex-row">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;

          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              className="relative flex-row items-center gap-2 px-4 py-3"
            >
              <Text
                className={`text-xs font-bold ${
                  isActive
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-gray-500 dark:text-gray-400"
                }`}
              >
                {tab.label}
              </Text>

              <View
                className={`rounded-full px-1.5 py-0.5 ${
                  isActive
                    ? "bg-indigo-50 dark:bg-indigo-950"
                    : "bg-gray-100 dark:bg-gray-800"
                }`}
              >
                <Text
                  className={`text-[9px] font-bold ${
                    isActive
                      ? "text-indigo-600 dark:text-indigo-400"
                      : "text-gray-400"
                  }`}
                >
                  {tab.count}
                </Text>
              </View>

              {isActive && (
                <View className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              )}
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

function SearchPagination({
  pagination,
  onPageChange,
  loading,
}: {
  pagination?: CategoryPagination;
  onPageChange: (page: number) => void;
  loading: boolean;
}) {
  if (!pagination || pagination.total_pages <= 1) {
    return null;
  }

  return (
    <View className="mt-6 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <Text className="mb-4 text-center text-xs font-medium text-gray-500 dark:text-gray-400">
        Page{" "}
        <Text className="font-extrabold text-gray-900 dark:text-white">
          {pagination.page}
        </Text>{" "}
        of{" "}
        <Text className="font-extrabold text-gray-900 dark:text-white">
          {pagination.total_pages}
        </Text>
        {" · "}
        {pagination.count} results
      </Text>

      <View className="flex-row items-center justify-between">
        <Pressable
          disabled={!pagination.has_previous || loading}
          onPress={() => {
            if (pagination.previous_page !== null) {
              onPageChange(pagination.previous_page);
            }
          }}
          className={`rounded-xl border border-gray-200 px-5 py-3 dark:border-gray-700 ${
            !pagination.has_previous || loading
              ? "opacity-40"
              : "active:bg-gray-100 dark:active:bg-gray-800"
          }`}
        >
          <Text className="text-xs font-bold text-gray-700 dark:text-gray-300">
            Previous
          </Text>
        </Pressable>

        <View className="rounded-xl bg-indigo-50 px-4 py-3 dark:bg-indigo-950">
          <Text className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
            {pagination.page}
          </Text>
        </View>

        <Pressable
          disabled={!pagination.has_next || loading}
          onPress={() => {
            if (pagination.next_page !== null) {
              onPageChange(pagination.next_page);
            }
          }}
          className={`rounded-xl bg-indigo-600 px-5 py-3 ${
            !pagination.has_next || loading
              ? "opacity-40"
              : "active:bg-indigo-700"
          }`}
        >
          <Text className="text-xs font-bold text-white">
            Next
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Search Results                                                             */
/* -------------------------------------------------------------------------- */

function SearchResults({
  activeTab,
  teams,
  competitions,
  matches,
  onViewAll,
}: {
  activeTab: SearchTab;
  teams: any[];
  competitions: any[];
  matches: any[];
  onViewAll: (tab: SearchTab) => void;
}) {
  if (activeTab === "teams") {
    return (
      <View className="gap-2">
        {teams.map((team) => (
          <TeamResult key={team.id} team={team} />
        ))}
      </View>
    );
  }

  if (activeTab === "competitions") {
    return (
      <View className="gap-2">
        {competitions.map((competition) => (
          <CompetitionResult
            key={competition.id}
            competition={competition}
          />
        ))}
      </View>
    );
  }

  if (activeTab === "matches") {
    return (
      <View className="gap-2">
        {matches.map((match) => (
          <MatchResult key={match.id} match={match} />
        ))}
      </View>
    );
  }

  return (
    <View className="gap-7">
      {teams.length > 0 && (
        <ResultSection
          title="Teams"
          onViewAll={() => onViewAll("teams")}
        >
          {teams.slice(0, 5).map((team) => (
            <TeamResult key={team.id} team={team} />
          ))}
        </ResultSection>
      )}

      {competitions.length > 0 && (
        <ResultSection
          title="Competitions"
          onViewAll={() => onViewAll("competitions")}
        >
          {competitions.slice(0, 5).map((competition) => (
            <CompetitionResult
              key={competition.id}
              competition={competition}
            />
          ))}
        </ResultSection>
      )}

      {matches.length > 0 && (
        <ResultSection
          title="Matches"
          onViewAll={() => onViewAll("matches")}
        >
          {matches.slice(0, 5).map((match) => (
            <MatchResult key={match.id} match={match} />
          ))}
        </ResultSection>
      )}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Result Section                                                             */
/* -------------------------------------------------------------------------- */

function ResultSection({
  title,
  onViewAll,
  children,
}: {
  title: string;
  onViewAll: () => void;
  children: React.ReactNode;
}) {
  return (
    <View>
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-sm font-extrabold text-gray-900 dark:text-white">
          {title}
        </Text>

        <Pressable
          onPress={onViewAll}
          accessibilityRole="button"
          accessibilityLabel={`View all ${title.toLowerCase()}`}
          className="rounded-lg px-2 py-1"
        >
          <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
            View all
          </Text>
        </Pressable>
      </View>

      <View className="gap-2">
        {children}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Team Result                                                                */
/* -------------------------------------------------------------------------- */

function TeamResult({
  team,
}: {
  team: any;
}) {
  const logo =
    team.logo ??
    team.logo_url ??
    team.logoUrl ??
    team.image;

  return (
    <AppLink
      href={`/sports/teams/${team.id}`}
      className="flex-row items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
    >
      <View className="h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800">
        {logo ? (
          <Image
            source={{ uri: logo }}
            className="h-8 w-8"
            resizeMode="contain"
          />
        ) : (
          <Users size={20} color="#9CA3AF" />
        )}
      </View>

      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className="text-sm font-extrabold text-gray-900 dark:text-white"
        >
          {team.name ?? team.team_name ?? "Unknown team"}
        </Text>

        <Text
          numberOfLines={1}
          className="mt-1 text-xs text-gray-500 dark:text-gray-400"
        >
          {team.country?.name ??
            team.country ??
            team.short_name ??
            "Football team"}
        </Text>
      </View>

      <ChevronRight size={17} color="#D1D5DB" />
    </AppLink>
  );
}

/* -------------------------------------------------------------------------- */
/* Competition Result                                                         */
/* -------------------------------------------------------------------------- */

function CompetitionResult({
  competition,
}: {
  competition: any;
}) {
  const logo =
    competition.logo ??
    competition.logo_url ??
    competition.logoUrl ??
    competition.image;

  return (
    <AppLink
      href={`/sports/competitions/${competition.id}`}
      className="flex-row items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
    >
      <View className="h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-indigo-50 dark:bg-indigo-950">
        {logo ? (
          <Image
            source={{ uri: logo }}
            className="h-8 w-8"
            resizeMode="contain"
          />
        ) : (
          <Trophy size={20} color="#4F46E5" />
        )}
      </View>

      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className="text-sm font-extrabold text-gray-900 dark:text-white"
        >
          {competition.name ??
            competition.competition_name ??
            "Competition"}
        </Text>

        <Text
          numberOfLines={1}
          className="mt-1 text-xs text-gray-500 dark:text-gray-400"
        >
          {competition.country?.name ??
            competition.country ??
            competition.type ??
            "Football competition"}
        </Text>
      </View>

      <ChevronRight size={17} color="#D1D5DB" />
    </AppLink>
  );
}

/* -------------------------------------------------------------------------- */
/* Match Result                                                               */
/* -------------------------------------------------------------------------- */

function MatchResult({
  match,
}: {
  match: any;
}) {
  const home =
    match.home_team ??
    match.homeTeam ??
    {};

  const away =
    match.away_team ??
    match.awayTeam ??
    {};

  const homeScore =
    match.home_score ??
    match.homeScore ??
    match.scores?.home;

  const awayScore =
    match.away_score ??
    match.awayScore ??
    match.scores?.away;

  return (
    <AppLink
      href={`/sports/matches/${match.id}`}
      className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
    >
      <View className="mb-3 flex-row items-center justify-between">
        <Text
          numberOfLines={1}
          className="mr-2 flex-1 text-[10px] font-bold uppercase tracking-wide text-gray-400"
        >
          {match.competition?.name ??
            match.league?.name ??
            "Football"}
        </Text>

        <Text className="text-[10px] font-semibold text-gray-400">
          {formatMatchDate(match)}
        </Text>
      </View>

      <View className="flex-row items-center gap-3">
        <Text
          numberOfLines={1}
          className="min-w-0 flex-1 text-right text-sm font-extrabold text-gray-900 dark:text-white"
        >
          {home.name ?? "Home"}
        </Text>

        <View className="flex-row items-center">
          <Text className="text-sm font-black text-gray-900 dark:text-white">
            {homeScore ?? "-"}
          </Text>

          <Text className="mx-2 text-sm font-black text-gray-400">
            :
          </Text>

          <Text className="text-sm font-black text-gray-900 dark:text-white">
            {awayScore ?? "-"}
          </Text>
        </View>

        <Text
          numberOfLines={1}
          className="min-w-0 flex-1 text-left text-sm font-extrabold text-gray-900 dark:text-white"
        >
          {away.name ?? "Away"}
        </Text>
      </View>
    </AppLink>
  );
}

/* -------------------------------------------------------------------------- */
/* Empty State                                                                */
/* -------------------------------------------------------------------------- */

function EmptyState({
  query,
}: {
  query: string;
}) {
  return (
    <View className="items-center rounded-3xl border border-gray-200 bg-white px-6 py-16 dark:border-gray-800 dark:bg-gray-900">
      <View className="h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
        <Search size={24} color="#9CA3AF" />
      </View>

      <Text className="mt-4 text-lg font-extrabold text-gray-900 dark:text-white">
        No results found
      </Text>

      <Text className="mt-2 text-center text-sm leading-6 text-gray-500 dark:text-gray-400">
        We couldn't find anything matching "{query}". Try another team,
        competition or match.
      </Text>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Loading State                                                              */
/* -------------------------------------------------------------------------- */

function LoadingState() {
  return (
    <View className="gap-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <View
          key={index}
          className="h-20 items-center justify-center rounded-2xl bg-gray-200 dark:bg-gray-800"
        >
          {index === 0 && (
            <ActivityIndicator size="small" color="#6366F1" />
          )}
        </View>
      ))}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Match Date                                                                 */
/* -------------------------------------------------------------------------- */

function formatMatchDate(match: any) {
  const value =
    match.start_time ??
    match.startTime ??
    match.date ??
    match.match_date ??
    match.kickoff;

  if (!value) return "Upcoming";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Upcoming";
  }

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}