import { useMemo, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import AppLink from "@/components/AppLink";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  MapPin,
  RefreshCw,
  Share2,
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

type Tab =
  | "overview"
  | "events"
  | "stats"
  | "lineups";

export default function MatchPage() {
  const { matchId } = useLocalSearchParams<{
    matchId: string;
  }>();

  const [activeTab, setActiveTab] =
    useState<Tab>("overview");

  const {
    match,
    loading: isLoading,
    error,
    refetch,
  } = useMatch(matchId);

  if (isLoading) {
    return <LoadingPage />;
  }

  if (error) {
    return (
      <ErrorPage
        onRetry={() => refetch?.()}
      />
    );
  }

  if (!match) {
    return <NotFoundPage />;
  }

  const status = normalizeStatus(
    match.status
  );

  const isUpcoming =
    status === "scheduled" ||
    status === "unknown";

  const isLive =
    status === "live" ||
    status === "halftime";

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
          paddingVertical: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full">

          {/* Back + actions */}
          <View className="mb-5 flex-row items-center justify-between gap-3">
            <AppLink
              href="/sports/matches"
              className="flex-row items-center gap-2"
            >
              <ArrowLeft
                size={16}
                color="#6b7280"
              />

              <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
                Back to matches
              </Text>
            </AppLink>

            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => refetch?.()}
                disabled={isLoading}
                accessibilityLabel="Refresh match"
                className="h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
              >
                <RefreshCw
                  size={16}
                  color={
                    isLoading
                      ? "#9ca3af"
                      : "#6b7280"
                  }
                />
              </Pressable>

              <Pressable
                onPress={() =>
                  handleShare(match)
                }
                accessibilityLabel="Share match"
                className="h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
              >
                <Share2
                  size={16}
                  color="#6b7280"
                />
              </Pressable>
            </View>
          </View>

          {/* Competition */}
          {match.competition && (
            <View className="mb-4 flex-row items-center justify-center gap-2">
              {match.competition.logo ? (
                <Image
                  source={{
                    uri: match.competition.logo,
                  }}
                  resizeMode="contain"
                  className="h-6 w-6"
                />
              ) : (
                <Trophy
                  size={20}
                  color="#4f46e5"
                />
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
            homeHalfTimeScore={
              match.score?.halftimeHome
            }
            awayHalfTimeScore={
              match.score?.halftimeAway
            }
            status={match.status}
            minute={getMinute(match)}
            extraMinute={getExtraMinute(match)}
            competitionName={
              match.competition?.name
            }
            competitionLogo={
              match.competition?.logo
            }
            matchDate={match.date}
            venue={match.venue}
            showCompetition={false}
            showVenue={false}
            clickable={false}
          />

          {/* Match information */}
          <View className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <View className="flex-row flex-wrap items-center justify-center gap-x-6 gap-y-3">
              {match.date && (
                <View className="flex-row items-center gap-1.5">
                  <CalendarDays
                    size={16}
                    color="#4f46e5"
                  />

                  <Text className="text-xs text-gray-500 dark:text-gray-400">
                    {formatDate(match.date)}
                  </Text>
                </View>
              )}

              {match.date && (
                <View className="flex-row items-center gap-1.5">
                  <Clock3
                    size={16}
                    color="#4f46e5"
                  />

                  <Text className="text-xs text-gray-500 dark:text-gray-400">
                    {formatTime(match.date)}
                  </Text>
                </View>
              )}

              {match.venue && (
                <View className="max-w-full flex-row items-center gap-1.5">
                  <MapPin
                    size={16}
                    color="#4f46e5"
                  />

                  <Text
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    className="max-w-[240px] text-xs text-gray-500 dark:text-gray-400"
                  >
                    {match.venue}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Upcoming countdown */}
          {isUpcoming && match.date && (
            <View className="mt-4">
              <MatchCountdown
                matchDate={match.date}
                homeTeamName={
                  match.homeTeam?.name
                }
                awayTeamName={
                  match.awayTeam?.name
                }
                homeTeamLogo={
                  match.homeTeam?.logo
                }
                awayTeamLogo={
                  match.awayTeam?.logo
                }
                competitionName={
                  match.competition?.name
                }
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
                active={
                  activeTab === "overview"
                }
                onClick={() =>
                  setActiveTab("overview")
                }
              />

              <TabButton
                label="Events"
                active={
                  activeTab === "events"
                }
                onClick={() =>
                  setActiveTab("events")
                }
              />

              <TabButton
                label="Stats"
                active={
                  activeTab === "stats"
                }
                onClick={() =>
                  setActiveTab("stats")
                }
              />

              <TabButton
                label="Lineups"
                active={
                  activeTab === "lineups"
                }
                onClick={() =>
                  setActiveTab("lineups")
                }
              />
            </View>
          </ScrollView>

          {/* Tab content */}
          <View className="mt-5">
            {activeTab === "overview" && (
              <Overview match={match} />
            )}

            {activeTab === "events" && (
              <MatchEvents
                events={match.events ?? []}
                homeTeamId={
                  match.homeTeam?.id
                }
                awayTeamId={
                  match.awayTeam?.id
                }
                homeTeamName={
                  match.homeTeam?.name ??
                  "Home"
                }
                awayTeamName={
                  match.awayTeam?.name ??
                  "Away"
                }
              />
            )}

            {activeTab === "stats" && (
              <MatchStats match={match} />
            )}

            {activeTab === "lineups" && (
              <MatchLineups match={match} />
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Overview({
  match,
}: {
  match: any;
}) {
  const hasScore =
    match.score?.home !== undefined &&
    match.score?.away !== undefined;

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

          {hasScore && (
            <>
              <InfoBox
                label="Half time"
                value={
                  match.score
                    ?.halftimeHome !==
                    undefined &&
                  match.score
                    ?.halftimeAway !==
                    undefined
                    ? `${match.score.halftimeHome} - ${match.score.halftimeAway}`
                    : "—"
                }
              />

              <InfoBox
                label="Full time"
                value={`${match.score.home} - ${match.score.away}`}
              />
            </>
          )}
        </View>
      </View>

      {/* Match notes */}
      <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <Text className="text-sm font-extrabold text-gray-900 dark:text-white">
          About this match
        </Text>

        <Text className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
          Follow the match centre for live
          scores, match events, statistics and
          lineups.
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
      className={`relative px-4 py-3 ${
        active
          ? ""
          : ""
      }`}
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

      <SportsMobileNav />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 24,
        }}
      >
        <SportsSidebar />

        <View className="rounded-3xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="mx-auto h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="mt-8 flex-row items-center justify-between gap-5">
            <View className="h-16 w-16 rounded-full bg-gray-200 dark:bg-gray-800" />

            <View className="h-10 w-24 rounded-xl bg-gray-200 dark:bg-gray-800" />

            <View className="h-16 w-16 rounded-full bg-gray-200 dark:bg-gray-800" />
          </View>

          <View className="mx-auto mt-8 h-10 w-full max-w-md rounded-xl bg-gray-100 dark:bg-gray-800" />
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

      <SportsMobileNav />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 64,
        }}
      >
        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <RefreshCw
              size={32}
              color="#9ca3af"
            />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Unable to load match
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
              Something went wrong while
              loading this match.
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

      <SportsMobileNav />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 64,
        }}
      >
        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <Trophy
              size={40}
              color="#9ca3af"
            />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Match not found
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
              The match you're looking for
              could not be found.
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

function normalizeStatus(
  status?: string
) {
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

  if (
    ["halftime", "half_time", "ht"].includes(
      value
    )
  ) {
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

  if (value === "postponed") {
    return "postponed";
  }

  if (
    value === "cancelled" ||
    value === "canceled"
  ) {
    return "cancelled";
  }

  return "unknown";
}

function getMinute(match: any) {
  return (
    match.minute ??
    match.elapsed ??
    undefined
  );
}

function getExtraMinute(match: any) {
  return (
    match.extraMinute ??
    undefined
  );
}

function formatDate(date?: string) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleDateString(
    "en-NG",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );
}

function formatTime(date?: string) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleTimeString(
    "en-NG",
    {
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}

function formatStatus(status?: string) {
  if (!status) return "";

  return status
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) =>
      char.toUpperCase()
    );
}

async function handleShare(match: any) {
  const title = `${match.homeTeam?.name ?? "Home"} vs ${
    match.awayTeam?.name ?? "Away"
  }`;

  try {
    await Share.share({
      title,
      message: `Follow ${title} on Tribe Sports`,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "";

    if (
      message &&
      !message
        .toLowerCase()
        .includes("cancel")
    ) {
      Alert.alert(
        "Share unavailable",
        "We couldn't open the share dialog."
      );
    }
  }
}