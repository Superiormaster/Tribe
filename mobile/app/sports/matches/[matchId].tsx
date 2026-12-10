import { useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  Share as NativeShare,
} from "react-native";
import { Share2 } from "lucide-react-native";
import { useLocalSearchParams } from "expo-router";
import AppLink from "@/components/AppLink";
import {
  ArrowLeft,
  CalendarDays,
  RefreshCw,
  Trophy,
} from "lucide-react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import MatchScore from "@/components/sports/MatchScore";
import MatchStatus from "@/components/sports/MatchStatus";
import MatchCountdown from "@/components/sports/MatchCountdown";
import MatchEvents from "@/components/sports/MatchEvents";
import MatchStats from "@/components/sports/MatchStats";
import MatchLineups from "@/components/sports/MatchLineups";

import { useMatch } from "@/hooks/sports/useMatch";
import { useMatchDetailMonitor } from "@/hooks/sports/useMatchDetailMonitor";

type Tab = "overview" | "events" | "stats" | "lineups";

export default function MatchPage() {
  const { matchId: routeMatchId } = useLocalSearchParams<{
    matchId: string | string[];
  }>();

  const matchId = Array.isArray(routeMatchId)
    ? routeMatchId[0] ?? ""
    : routeMatchId ?? "";

  const [activeTab, setActiveTab] = useState<Tab>("overview");

  const {
    match,
    loading: isLoading,
    error,
    refetch,
  } = useMatch(matchId);

  const status = normalizeStatus(match?.status);

  const isLive =
    status === "live" || status === "halftime";

  const isUpcoming =
    status === "scheduled" || status === "unknown";

  const activeCategory =
    activeTab === "events"
      ? "events"
      : activeTab === "stats"
        ? "statistics"
        : activeTab === "lineups"
          ? "lineups"
          : null;

  // Load detailed match data only when a detail tab is selected.
  const {
    data: detailData,
    loading: detailLoading,
    error: detailError,
  } = useMatchDetailMonitor({
    matchId,
    category: activeCategory,
    enabled: Boolean(match),
  });

  const handleRefresh = () => {
    refetch?.();
  };

  if (isLoading) {
    return <LoadingPage />;
  }

  if (error) {
    return <ErrorPage onRetry={handleRefresh} />;
  }

  if (!match) {
    return <NotFoundPage />;
  }

  return (
    <View className="min-h-screen flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Match Centre"
        subtitle="Live scores, events, stats and lineups"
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
        {/* Back + actions */}
        <View className="mb-5 flex-row items-center justify-between gap-3">
          <AppLink
            href="/sports/matches"
            className="flex-row items-center gap-2"
          >
            <ArrowLeft size={16} color="#6b7280" />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Back to matches
            </Text>
          </AppLink>

          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={handleRefresh}
              disabled={isLoading}
              accessibilityLabel="Refresh match"
              className={`h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 ${
                isLoading ? "opacity-60" : ""
              }`}
            >
              <RefreshCw size={16} color="#6b7280" />
            </Pressable>

            <Pressable
              onPress={() => void handleShare(match)}
              accessibilityLabel="Share match"
              className="h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
            >
              <Share2 size={16} color="#6b7280" />
            </Pressable>
          </View>
        </View>

        {/* Competition */}
        {match.competition && (
          <View className="mb-4 flex-row items-center justify-center gap-2">
            {match.competition.logo_url ? (
              <Image
                source={{ uri: match.competition.logo_url }}
                resizeMode="contain"
                className="h-6 w-6"
              />
            ) : (
              <Trophy size={20} color="#4f46e5" />
            )}

            <AppLink
              href={`/sports/competitions/${match.competition.id}`}
            >
              <Text className="text-sm font-bold text-gray-600 dark:text-gray-400">
                {match.competition.name}
              </Text>
            </AppLink>
          </View>
        )}

        {/* Match score */}
        <MatchScore
          homeTeam={match.homeTeam}
          awayTeam={match.awayTeam}
          homeScore={match.score?.home}
          awayScore={match.score?.away}
          homeHalfTimeScore={match.score?.halftimeHome}
          awayHalfTimeScore={match.score?.halftimeAway}
          status={match.status}
          minute={getMinute(match)}
          extraMinute={getExtraMinute(match)}
          competitionName={match.competition?.name}
          competitionLogo={match.competition?.logo_url}
          matchDate={match.kickoff_at}
          venue_name={match.venue_name}
          venue_city={match.venue_city}
          showCompetition={false}
          showVenue={true}
          clickable={false}
        />

        {/* Match information */}
        <View className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <View className="flex-row flex-wrap items-center justify-center gap-x-6 gap-y-3">
            {match.kickoff_at && (
              <View className="flex-row items-center gap-1.5">
                <CalendarDays size={16} color="#4f46e5" />

                <Text className="text-xs text-gray-500 dark:text-gray-400">
                  {formatDate(match.kickoff_at)}
                </Text>
              </View>
            )}

            {match.round_name && (
              <View className="flex-row items-center gap-1.5">
                <CalendarDays size={16} color="#4f46e5" />

                <Text className="text-xs text-gray-500 dark:text-gray-400">
                  {match.round_name}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Upcoming countdown */}
        {isUpcoming && match.kickoff_at && (
          <View className="mt-4">
            <MatchCountdown
              matchDate={match.kickoff_at}
              homeTeamName={match.homeTeam?.name}
              awayTeamName={match.awayTeam?.name}
              homeTeamLogo={match.homeTeam?.logo_url ?? undefined}
              awayTeamLogo={match.awayTeam?.logo_url ?? undefined}
              competitionName={match.competition?.name}
              status={match.status}
            />
          </View>
        )}

        {/* Live status */}
        {isLive && (
          <View className="mt-4">
            <MatchStatus
              status={match.status}
              minute={getMinute(match)}
            />
          </View>
        )}

        {/* Ad */}
        <View className="my-6">
          <SportsAd />
        </View>

        {/* Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="border-b border-gray-200 dark:border-gray-800"
        >
          <View className="flex-row">
            <TabButton
              label="Overview"
              active={activeTab === "overview"}
              onClick={() => setActiveTab("overview")}
            />

            <TabButton
              label="Events"
              active={activeTab === "events"}
              onClick={() => setActiveTab("events")}
            />

            <TabButton
              label="Stats"
              active={activeTab === "stats"}
              onClick={() => setActiveTab("stats")}
            />

            <TabButton
              label="Lineups"
              active={activeTab === "lineups"}
              onClick={() => setActiveTab("lineups")}
            />
          </View>
        </ScrollView>

        {/* Tab content */}
        <View className="mt-5">
          {activeTab === "overview" && (
            <Overview match={match} />
          )}

          {activeTab === "events" && (
            detailLoading ? (
              <DetailLoading message="Loading match events..." />
            ) : detailError ? (
              <DetailUnavailable message="Match events are temporarily unavailable. Please try again shortly." />
            ) : (
              <MatchEvents
                events={detailData}
                homeTeamId={match.homeTeam?.id}
                awayTeamId={match.awayTeam?.id}
                homeTeamName={match.homeTeam?.name ?? "Home"}
                awayTeamName={match.awayTeam?.name ?? "Away"}
              />
            )
          )}

          {activeTab === "stats" && (
            detailLoading ? (
              <DetailLoading message="Loading match statistics..." />
            ) : detailError ? (
              <DetailUnavailable message="Match statistics are temporarily unavailable. Please try again shortly." />
            ) : (
              <MatchStats
                match={{
                  ...match,
                  statistics: detailData,
                }}
              />
            )
          )}

          {activeTab === "lineups" && (
            detailLoading ? (
              <DetailLoading message="Loading team lineups..." />
            ) : detailError ? (
              <DetailUnavailable message="Team lineups are temporarily unavailable. Please try again shortly." />
            ) : (
              <MatchLineups
                lineups={detailData}
                homeTeam={match.homeTeam}
                awayTeam={match.awayTeam}
                events={match.events}
              />
            )
          )}
        </View>

        <View className="mt-8">
          <SportsAd />
        </View>
      </ScrollView>
    </View>
  );
}

function Overview({ match }: { match: any }) {
  const homeScore = getValidScore(
    match.score?.home ?? match.home_score
  );

  const awayScore = getValidScore(
    match.score?.away ?? match.away_score
  );

  const homeHalfScore = getValidScore(
    match.score?.halftimeHome ?? match.home_half_score
  );

  const awayHalfScore = getValidScore(
    match.score?.halftimeAway ?? match.away_half_score
  );

  const hasFullTimeScore =
    homeScore !== undefined && awayScore !== undefined;

  const hasHalfTimeScore =
    homeHalfScore !== undefined && awayHalfScore !== undefined;

  return (
    <View className="gap-5">
      {/* Quick summary */}
      <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <View className="mb-4 flex-row items-center justify-between gap-3">
          <Text className="text-sm font-extrabold text-gray-900 dark:text-white">
            Match overview
          </Text>

          {match.status && (
            <View className="rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/30">
              <Text className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                {formatStatus(match.status)}
              </Text>
            </View>
          )}
        </View>

        <View className="flex-row flex-wrap gap-3">
          <InfoBox
            label="Home"
            value={match.homeTeam?.name ?? "Home"}
          />

          <InfoBox
            label="Away"
            value={match.awayTeam?.name ?? "Away"}
          />

          {hasHalfTimeScore && (
            <InfoBox
              label="Half time"
              value={`${homeHalfScore} - ${awayHalfScore}`}
            />
          )}

          <InfoBox
            label="Score"
            value={
              hasFullTimeScore
                ? `${homeScore} - ${awayScore}`
                : "—"
            }
          />
        </View>
      </View>

      {/* Match notes */}
      <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <Text className="text-sm font-extrabold text-gray-900 dark:text-white">
          About this match
        </Text>

        <Text className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
          Follow the match centre for live scores, match events,
          statistics and lineups.
        </Text>
      </View>
    </View>
  );
}

function InfoBox({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View className="min-w-[47%] flex-1 rounded-xl bg-gray-50 p-3 dark:bg-gray-800">
      <Text className="text-[10px] font-bold uppercase tracking-wide text-gray-400 dark:text-gray-500">
        {label}
      </Text>

      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        className="mt-1 text-sm font-bold text-gray-900 dark:text-white"
      >
        {value}
      </Text>
    </View>
  );
}

function TabButton({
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
      className="relative px-4 py-3"
    >
      <Text
        className={`text-xs font-bold ${
          active
            ? "text-indigo-600 dark:text-indigo-400"
            : "text-gray-500 dark:text-gray-400"
        }`}
      >
        {label}
      </Text>

      {active && (
        <View className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
      )}
    </Pressable>
  );
}

function LoadingPage() {
  return (
    <View className="min-h-screen flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Match Centre"
        subtitle="Loading match information..."
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 24,
          paddingBottom: 112,
        }}
      >
        <View className="rounded-3xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="h-4 w-32 self-center rounded bg-gray-200 dark:bg-gray-800" />

          <View className="mt-8 flex-row items-center justify-between gap-5">
            <View className="h-16 w-16 rounded-full bg-gray-200 dark:bg-gray-800" />

            <View className="h-10 w-24 rounded-xl bg-gray-200 dark:bg-gray-800" />

            <View className="h-16 w-16 rounded-full bg-gray-200 dark:bg-gray-800" />
          </View>

          <View className="mt-8 h-10 w-full rounded-xl bg-gray-100 dark:bg-gray-800" />
        </View>
      </ScrollView>
    </View>
  );
}

function ErrorPage({
  onRetry,
}: {
  onRetry?: () => void;
}) {
  return (
    <View className="min-h-screen flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Match Centre"
        subtitle="Match information"
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 64,
          paddingBottom: 112,
        }}
      >
        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <RefreshCw size={32} color="#9ca3af" />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Unable to load match
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
              Something went wrong while loading this match.
            </Text>

            <Pressable
              onPress={onRetry}
              className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-white">
                Try again
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function NotFoundPage() {
  return (
    <View className="min-h-screen flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Match Centre"
        subtitle="Match information"
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 64,
          paddingBottom: 112,
        }}
      >
        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <Trophy size={40} color="#9ca3af" />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Match not found
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
              The match you're looking for could not be found.
            </Text>

            <AppLink
              href="/sports/matches"
              className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-white">
                Browse matches
              </Text>
            </AppLink>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function DetailLoading({ message }: { message: string }) {
  return (
    <View className="rounded-xl border border-gray-200 bg-white px-4 py-10 dark:border-gray-800 dark:bg-gray-900">
      <RefreshCw
        size={20}
        color="#4f46e5"
        style={{ alignSelf: "center" }}
      />

      <Text className="mt-3 text-center text-sm text-gray-500 dark:text-gray-400">
        {message}
      </Text>
    </View>
  );
}

function DetailUnavailable({ message }: { message: string }) {
  return (
    <View className="rounded-xl border border-gray-200 bg-white px-4 py-10 dark:border-gray-800 dark:bg-gray-900">
      <RefreshCw
        size={24}
        color="#9ca3af"
        style={{ alignSelf: "center" }}
      />

      <Text className="mt-3 text-center text-sm font-bold text-gray-800 dark:text-gray-200">
        Temporarily unavailable
      </Text>

      <Text className="mx-auto mt-2 max-w-sm text-center text-sm leading-6 text-gray-500 dark:text-gray-400">
        {message}
      </Text>
    </View>
  );
}

function normalizeStatus(status?: string) {
  if (!status) return "unknown";

  const value = status
    .toLowerCase()
    .replace(/[-\s]+/g, "_");

  if (
    [
      "live",
      "in_play",
      "inplay",
      "playing",
      "first_half",
      "second_half",
    ].includes(value)
  ) {
    return "live";
  }

  if (["halftime", "half_time", "ht"].includes(value)) {
    return "halftime";
  }

  if (
    [
      "finished",
      "full_time",
      "fulltime",
      "ft",
      "completed",
    ].includes(value)
  ) {
    return "finished";
  }

  if (
    [
      "scheduled",
      "upcoming",
      "not_started",
      "notstarted",
      "fixture",
    ].includes(value)
  ) {
    return "scheduled";
  }

  if (value === "postponed") return "postponed";

  if (value === "cancelled" || value === "canceled") {
    return "cancelled";
  }

  return "unknown";
}

function getMinute(match: any) {
  return match.minute ?? match.elapsed ?? undefined;
}

function getExtraMinute(match: any) {
  return match.extraMinute ?? undefined;
}

function getValidScore(value: unknown): number | undefined {
  if (value === null || value === undefined || value === "") {
    return undefined;
  }

  const score = Number(value);

  return Number.isFinite(score) ? score : undefined;
}

function formatDate(date?: string) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleDateString("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatStatus(status?: string) {
  if (!status) return "";

  return status
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

async function handleShare(match: any) {
  const title = `${match.homeTeam?.name ?? "Home"} vs ${
    match.awayTeam?.name ?? "Away"
  }`;

  try {
    await NativeShare.share({
      title,
      message: `Follow ${title} on Tribe Sports`,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "";

    if (message && !message.toLowerCase().includes("cancel")) {
      Alert.alert(
        "Share unavailable",
        "We couldn't open the share dialog."
      );
    }
  }
}