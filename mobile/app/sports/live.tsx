import AppLink from "@/components/AppLink";
import {
  ArrowLeft,
  CalendarDays,
  RefreshCw,
  Radio,
  Tv,
} from "lucide-react-native";
import {
  useMemo,
  useEffect,
} from "react";
import {
  startLiveMonitor,
  heartbeatLiveMonitor,
} from "@/lib/sports/api";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import SportsAd from "@/components/sports/SportsAd";
import LiveMatchCard from "@/components/sports/LiveMatchCard";

import { useLiveMatches } from "@/hooks/sports/useLiveMatches";

export default function LivePage() {
  const {
    matches,
    loading: isLoading,
    error,
    refetch,
  } = useLiveMatches();
  
  const liveMatchIds = useMemo(() => {
    return (matches ?? [])
      .filter((match: any) => match.is_live)
      .map(
        (match: any) =>
          match.provider_id ?? match.id
      )
      .filter(Boolean)
      .map(String)
      .sort();
  }, [matches]);
  
  const liveMatchIdsKey = liveMatchIds.join(",");
  
  useEffect(() => {
    if (liveMatchIds.length === 0) {
      return;
    }
  
    let cancelled = false;
  
    const startMonitors = async () => {
      for (const matchId of liveMatchIds) {
        if (cancelled) return;
  
        try {
          await startLiveMonitor(matchId);
        } catch (error) {
          if (!cancelled) {
            console.error(
              `Failed to start live monitor for ${matchId}:`,
              error
            );
          }
        }
      }
    };
  
    const sendHeartbeats = async () => {
      for (const matchId of liveMatchIds) {
        if (cancelled) return;
  
        try {
          await heartbeatLiveMonitor(matchId);
        } catch (error) {
          if (!cancelled) {
            console.error(
              `Live monitor heartbeat failed for ${matchId}:`,
              error
            );
          }
        }
      }
    };
  
    startMonitors();
  
    const heartbeat = setInterval(
      sendHeartbeats,
      60_000
    );
  
    return () => {
      cancelled = true;
      clearInterval(heartbeat);
    };
  }, [liveMatchIdsKey]);
  
  useEffect(() => {
    const interval = setInterval(() => {
      refetch?.();
    }, 30_000);
  
    return () => {
      clearInterval(interval);
    };
  }, [refetch]);

  const liveMatches = useMemo(() => {
    return matches ?? [];
  }, [matches]);

  const handleRefresh = () => {
    refetch?.();
  };

  return (
    <View className="min-h-screen flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Live Matches"
        subtitle="Follow football matches happening right now"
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

          {/* Top navigation */}
          <View className="mb-5 flex-row items-center justify-between">

            <Pressable
              onPress={handleRefresh}
              disabled={isLoading}
              className={`h-9 flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900 ${
                isLoading ? "opacity-60" : ""
              }`}
            >
              <RefreshCw
                size={14}
                color={
                  isLoading
                    ? "#9ca3af"
                    : "#6b7280"
                }
              />

              <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
                Refresh
              </Text>
            </Pressable>
          </View>

          {/* Hero */}
          <LiveHero count={liveMatches.length} />

          {/* Top ad */}
          <View className="my-6">
            <SportsAd />
          </View>

          {/* Content */}
          {isLoading ? (
            <LoadingState />
          ) : error ? (
            <ErrorState onRetry={handleRefresh} />
          ) : liveMatches.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              <View className="mb-5 flex-row items-center justify-between gap-3">
                <View className="min-w-0 flex-1">
                  <Text className="text-lg font-extrabold text-gray-900 dark:text-white">
                    Matches happening now
                  </Text>

                  <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Live scores and match status
                  </Text>
                </View>

                <View className="flex-row items-center gap-2 rounded-full bg-red-50 px-3 py-1.5 dark:bg-red-950/30">
                  <View className="h-1.5 w-1.5 rounded-full bg-red-500" />

                  <Text className="text-[10px] font-black uppercase tracking-wide text-red-600 dark:text-red-400">
                    Live
                  </Text>
                </View>
              </View>

              <View className="gap-4">
                {liveMatches.map(
                  (match: any) => (
                    <LiveMatchCard
                      key={match.id}
                      match={match}
                    />
                  )
                )}
              </View>

              {/* Bottom ad */}
              <View className="mt-8">
                <SportsAd />
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function LiveHero({
  count,
}: {
  count: number;
}) {
  return (
    <View className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-white p-5 dark:border-indigo-950/50 dark:bg-gray-900">
      {/* Decorative background */}
      <View className="absolute -right-16 -top-20 h-48 w-48 rounded-full bg-indigo-100/70 dark:bg-indigo-950/30" />

      <View className="relative flex-col justify-between gap-6">
        <View>
          <View className="mb-3 self-start flex-row items-center gap-2 rounded-full bg-red-50 px-3 py-1.5 dark:bg-red-950/30">
            <View className="h-1.5 w-1.5 rounded-full bg-red-500" />

            <Text className="text-[10px] font-black uppercase tracking-wide text-red-600 dark:text-red-400">
              Live now
            </Text>
          </View>

          <Text className="text-2xl font-black tracking-tight text-gray-900 dark:text-white">
            Live football
          </Text>

          <Text className="mt-2 max-w-xl text-sm leading-6 text-gray-500 dark:text-gray-400">
            Follow today's matches with live
            scores, match status and updates in
            real time.
          </Text>
        </View>

        <View className="flex-row items-center gap-3">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/30">
            <Radio
              size={24}
              color="#4f46e5"
            />
          </View>

          <View>
            <Text className="text-2xl font-black text-gray-900 dark:text-white">
              {count}
            </Text>

            <Text className="text-[10px] font-bold uppercase tracking-wide text-gray-400 dark:text-gray-500">
              Live matches
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function EmptyState() {
  return (
    <View className="rounded-3xl border border-gray-200 bg-white px-6 py-16 dark:border-gray-800 dark:bg-gray-900">
      <View className="items-center">
        <View className="h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/30">
          <Tv
            size={28}
            color="#4f46e5"
          />
        </View>

        <Text className="mt-5 text-center text-lg font-extrabold text-gray-900 dark:text-white">
          No live matches right now
        </Text>

        <Text className="mx-auto mt-2 max-w-md text-center text-sm leading-6 text-gray-500 dark:text-gray-400">
          There are currently no football
          matches being played. Check the
          fixtures to see what's coming up.
        </Text>

        <AppLink
          href="/sports/fixtures"
          className="mt-6 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5"
        >
          <CalendarDays
            size={14}
            color="#ffffff"
          />

          <Text className="text-xs font-bold text-white">
            View fixtures
          </Text>
        </AppLink>
      </View>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="gap-4">
      {Array.from({ length: 4 }).map(
        (_, index) => (
          <View
            key={index}
            className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
          >
            <View className="mb-5 flex-row items-center justify-between">
              <View className="h-5 w-20 rounded-full bg-gray-200 dark:bg-gray-800" />

              <View className="h-4 w-16 rounded bg-gray-100 dark:bg-gray-800" />
            </View>

            <View className="flex-row items-center gap-4">
              <View className="flex-1 items-end gap-2">
                <View className="h-4 w-28 rounded bg-gray-200 dark:bg-gray-800" />

                <View className="h-3 w-16 rounded bg-gray-100 dark:bg-gray-800" />
              </View>

              <View className="h-8 w-14 rounded bg-gray-200 dark:bg-gray-800" />

              <View className="flex-1 gap-2">
                <View className="h-4 w-28 rounded bg-gray-200 dark:bg-gray-800" />

                <View className="h-3 w-16 rounded bg-gray-100 dark:bg-gray-800" />
              </View>
            </View>
          </View>
        )
      )}
    </View>
  );
}

function ErrorState({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <View className="rounded-3xl border border-gray-200 bg-white px-6 py-14 dark:border-gray-800 dark:bg-gray-900">
      <View className="items-center">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
          <Radio
            size={24}
            color="#9ca3af"
          />
        </View>

        <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
          Unable to load live matches
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          Something went wrong while
          retrieving the live scores.
        </Text>

        <Pressable
          onPress={onRetry}
          className="mt-6 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5"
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
  );
}