import AppLink from "@/components/AppLink";
import { ReactNode, useMemo, useState } from "react";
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
  Pressable,
  Image,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import { useTeams } from "@/hooks/sports/useTeams";
import { useCompetitions } from "@/hooks/sports/useCompetitions";
import { useMatches } from "@/hooks/sports/useMatches";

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

  const {
    teams = [],
    loading: teamsLoading,
  } = useTeams();

  const {
    competitions = [],
    loading: competitionsLoading,
  } = useCompetitions();

  const {
    matches = [],
    loading: matchesLoading,
  } = useMatches();

  const isLoading =
    teamsLoading ||
    competitionsLoading ||
    matchesLoading;

  const normalizedQuery =
    submittedQuery.trim().toLowerCase();

  const filteredTeams = useMemo(() => {
    if (!normalizedQuery) return [];

    return teams
      .filter((team: any) => {
        const name =
          team.name ??
          team.team_name ??
          "";

        const shortName =
          team.short_name ??
          team.shortName ??
          "";

        return (
          String(name)
            .toLowerCase()
            .includes(normalizedQuery) ||
          String(shortName)
            .toLowerCase()
            .includes(normalizedQuery)
        );
      })
      .slice(0, 8);
  }, [teams, normalizedQuery]);

  const filteredCompetitions = useMemo(() => {
    if (!normalizedQuery) return [];

    return competitions
      .filter((competition: any) => {
        const name =
          competition.name ??
          competition.competition_name ??
          "";

        return String(name)
          .toLowerCase()
          .includes(normalizedQuery);
      })
      .slice(0, 8);
  }, [competitions, normalizedQuery]);

  const filteredMatches = useMemo(() => {
    if (!normalizedQuery) return [];

    return matches
      .filter((match: any) => {
        const home =
          match.home_team?.name ??
          match.homeTeam?.name ??
          "";

        const away =
          match.away_team?.name ??
          match.awayTeam?.name ??
          "";

        const competition =
          match.competition?.name ??
          match.league?.name ??
          "";

        return (
          String(home)
            .toLowerCase()
            .includes(normalizedQuery) ||
          String(away)
            .toLowerCase()
            .includes(normalizedQuery) ||
          String(competition)
            .toLowerCase()
            .includes(normalizedQuery)
        );
      })
      .slice(0, 8);
  }, [matches, normalizedQuery]);

  const totalResults =
    filteredTeams.length +
    filteredCompetitions.length +
    filteredMatches.length;

  function handleSubmit() {
    setSubmittedQuery(query.trim());
    setActiveTab("all");
  }

  function clearSearch() {
    setQuery("");
    setSubmittedQuery("");
    setActiveTab("all");
  }

  return (
    <View className="min-h-screen flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Search Sports"
        subtitle="Find teams, competitions and matches"
      />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-4 py-5"
      >
        <View className="mx-auto w-full max-w-7xl">
          <View className="gap-8">

            <View className="min-w-0 flex-1">

              {/* Search box */}
              <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                <View className="mx-auto w-full max-w-3xl">
                  <View className="mb-5 items-center">
                    <Text className="text-2xl font-black text-gray-900 dark:text-white">
                      Search sports
                    </Text>

                    <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
                      Search for teams, competitions or
                      matches.
                    </Text>
                  </View>

                  <View className="relative">
                    <View className="absolute left-4 top-0 z-10 h-14 items-center justify-center">
                      <Search
                        size={20}
                        color="#9ca3af"
                      />
                    </View>

                    <TextInput
                      value={query}
                      onChangeText={setQuery}
                      onSubmitEditing={handleSubmit}
                      returnKeyType="search"
                      placeholder="Search Arsenal, Premier League..."
                      placeholderTextColor="#9ca3af"
                      className="h-14 w-full rounded-2xl border border-gray-200 bg-gray-50 pl-12 pr-24 text-sm font-medium text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                    />

                    {query.length > 0 && (
                      <Pressable
                        onPress={clearSearch}
                        accessibilityRole="button"
                        accessibilityLabel="Clear search"
                        className="absolute right-[76px] top-0 z-10 h-14 w-10 items-center justify-center rounded-lg"
                      >
                        <X
                          size={17}
                          color="#9ca3af"
                        />
                      </Pressable>
                    )}

                    <Pressable
                      onPress={handleSubmit}
                      accessibilityRole="button"
                      className="absolute right-2 top-2 h-10 rounded-xl bg-indigo-600 px-4 items-center justify-center active:bg-indigo-700"
                    >
                      <Text className="text-xs font-bold text-white">
                        Search
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>

              {/* Ad */}
              <View className="my-6">
                <SportsAd />
              </View>

              {/* Results */}
              {!submittedQuery ? (
                <SearchSuggestions />
              ) : (
                <View>
                  <View className="mb-5 flex-row items-center justify-between">
                    <View className="min-w-0 flex-1 pr-3">
                      <Text className="text-lg font-extrabold text-gray-900 dark:text-white">
                        Search results
                      </Text>

                      <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Results for "{submittedQuery}"
                      </Text>
                    </View>

                    {!isLoading && (
                      <View className="rounded-full bg-gray-100 px-3 py-1 dark:bg-gray-800">
                        <Text className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                          {totalResults} results
                        </Text>
                      </View>
                    )}
                  </View>

                  <SearchTabs
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                    teams={filteredTeams.length}
                    competitions={
                      filteredCompetitions.length
                    }
                    matches={filteredMatches.length}
                  />

                  {isLoading ? (
                    <LoadingState />
                  ) : totalResults === 0 ? (
                    <EmptyState query={submittedQuery} />
                  ) : (
                    <SearchResults
                      activeTab={activeTab}
                      teams={filteredTeams}
                      competitions={
                        filteredCompetitions
                      }
                      matches={filteredMatches}
                    />
                  )}
                </View>
              )}

              <View className="mt-8">
                <SportsAd />
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function SearchSuggestions() {
  const suggestions = [
    {
      icon: Users,
      title: "Search teams",
      description:
        "Find football clubs and national teams.",
    },
    {
      icon: Trophy,
      title: "Search competitions",
      description:
        "Find leagues, cups and tournaments.",
    },
    {
      icon: CalendarDays,
      title: "Search matches",
      description:
        "Find fixtures and previous results.",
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
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
                <Icon
                  size={20}
                  color="#4f46e5"
                />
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
          const active = activeTab === tab.key;

          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              className="relative flex-row items-center gap-2 px-4 py-3"
            >
              <Text
                className={
                  active
                    ? "text-xs font-bold text-indigo-600 dark:text-indigo-400"
                    : "text-xs font-bold text-gray-500 dark:text-gray-400"
                }
              >
                {tab.label}
              </Text>

              <View
                className={
                  active
                    ? "rounded-full bg-indigo-50 px-1.5 py-0.5 dark:bg-indigo-950/40"
                    : "rounded-full bg-gray-100 px-1.5 py-0.5 dark:bg-gray-800"
                }
              >
                <Text
                  className={
                    active
                      ? "text-[9px] text-indigo-600 dark:text-indigo-400"
                      : "text-[9px] text-gray-400"
                  }
                >
                  {tab.count}
                </Text>
              </View>

              {active && (
                <View className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              )}
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

function SearchResults({
  activeTab,
  teams,
  competitions,
  matches,
}: {
  activeTab: SearchTab;
  teams: any[];
  competitions: any[];
  matches: any[];
}) {
  if (activeTab === "teams") {
    return (
      <View className="gap-2">
        {teams.map((team) => (
          <TeamResult
            key={team.id}
            team={team}
          />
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
          <MatchResult
            key={match.id}
            match={match}
          />
        ))}
      </View>
    );
  }

  return (
    <View className="gap-7">
      {teams.length > 0 && (
        <ResultSection
          title="Teams"
          href="/sports/teams"
        >
          {teams.slice(0, 5).map((team) => (
            <TeamResult
              key={team.id}
              team={team}
            />
          ))}
        </ResultSection>
      )}

      {competitions.length > 0 && (
        <ResultSection
          title="Competitions"
          href="/sports/competitions"
        >
          {competitions
            .slice(0, 5)
            .map((competition) => (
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
          href="/sports/matches"
        >
          {matches.slice(0, 5).map((match) => (
            <MatchResult
              key={match.id}
              match={match}
            />
          ))}
        </ResultSection>
      )}
    </View>
  );
}

function ResultSection({
  title,
  href,
  children,
}: {
  title: string;
  href: string;
  children: ReactNode;
}) {
  return (
    <View>
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-sm font-extrabold text-gray-900 dark:text-white">
          {title}
        </Text>

        <AppLink
          href={href}
          className="px-1 py-1"
        >
          <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
            View all
          </Text>
        </AppLink>
      </View>

      <View className="gap-2">
        {children}
      </View>
    </View>
  );
}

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
            resizeMode="contain"
            className="h-8 w-8"
          />
        ) : (
          <Users
            size={20}
            color="#9ca3af"
          />
        )}
      </View>

      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          className="text-sm font-extrabold text-gray-900 dark:text-white"
        >
          {team.name ??
            team.team_name ??
            "Unknown team"}
        </Text>

        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          className="mt-1 text-xs text-gray-500 dark:text-gray-400"
        >
          {team.country?.name ??
            team.country ??
            team.short_name ??
            "Football team"}
        </Text>
      </View>

      <ChevronRight
        size={16}
        color="#d1d5db"
      />
    </AppLink>
  );
}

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
      <View className="h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
        {logo ? (
          <Image
            source={{ uri: logo }}
            resizeMode="contain"
            className="h-8 w-8"
          />
        ) : (
          <Trophy
            size={20}
            color="#4f46e5"
          />
        )}
      </View>

      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          className="text-sm font-extrabold text-gray-900 dark:text-white"
        >
          {competition.name ??
            competition.competition_name ??
            "Competition"}
        </Text>

        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          className="mt-1 text-xs text-gray-500 dark:text-gray-400"
        >
          {competition.country?.name ??
            competition.country ??
            competition.type ??
            "Football competition"}
        </Text>
      </View>

      <ChevronRight
        size={16}
        color="#d1d5db"
      />
    </AppLink>
  );
}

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
          className="flex-1 pr-3 text-[10px] font-bold uppercase tracking-wide text-gray-400"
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
        <View className="min-w-0 flex-1 items-end">
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="text-right text-sm font-extrabold text-gray-900 dark:text-white"
          >
            {home.name ?? "Home"}
          </Text>
        </View>

        <View className="min-w-[70px] items-center">
          <Text className="text-sm font-black text-gray-900 dark:text-white">
            {homeScore ?? "-"}
            <Text className="text-gray-400">
              {" : "}
            </Text>
            {awayScore ?? "-"}
          </Text>
        </View>

        <View className="min-w-0 flex-1 items-start">
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="text-left text-sm font-extrabold text-gray-900 dark:text-white"
          >
            {away.name ?? "Away"}
          </Text>
        </View>
      </View>
    </AppLink>
  );
}

function EmptyState({
  query,
}: {
  query: string;
}) {
  return (
    <View className="rounded-3xl border border-gray-200 bg-white px-6 py-16 dark:border-gray-800 dark:bg-gray-900">
      <View className="items-center">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
          <Search
            size={24}
            color="#9ca3af"
          />
        </View>

        <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
          No results found
        </Text>

        <Text className="mx-auto mt-2 max-w-md text-center text-sm leading-6 text-gray-500 dark:text-gray-400">
          We couldn't find anything matching "{query}".
          Try another team, competition or match.
        </Text>
      </View>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="gap-3">
      {Array.from({ length: 6 }).map(
        (_, index) => (
          <View
            key={index}
            className="h-20 rounded-2xl bg-gray-200 dark:bg-gray-800"
          />
        )
      )}
    </View>
  );
}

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

  return date.toLocaleDateString(
    "en-NG",
    {
      day: "numeric",
      month: "short",
    }
  );
}