import {
  ArrowLeft,
  CalendarDays,
  Crown,
  Gamepad2,
  Users,
  Trophy,
  Wallet,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import type { ReactNode } from "react";

import { useNavigation } from "@/utils/useNavigation";

import type {
  HeadToHeadSeason,
  HeadToHeadGameType,
} from "@/utils/types/challenges";

import SeasonStatus from "./SeasonStatus";

type SeasonHeaderProps = {
  season: HeadToHeadSeason;
  showBack?: boolean;
};

const GAME_LABELS: Record<HeadToHeadGameType, string> = {
  signal: "Signal",
  memory: "Memory",
  shift: "Shift",
};

const formatTRBC = (amount: string | number) =>
  Number(amount || 0).toFixed(2);

export default function SeasonHeader({
  season,
  showBack = true,
}: SeasonHeaderProps) {
  const { back } = useNavigation();

  const startsAt = new Date(season.starts_at);
  const endsAt = new Date(season.ends_at);

  const formatDate = (date: Date) =>
    date.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <View className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      {/* Decorative background */}
      <View
        pointerEvents="none"
        className="absolute -left-24 -top-32 h-72 w-72 rounded-full bg-indigo-600/10"
      />

      <View
        pointerEvents="none"
        className="absolute -bottom-32 -right-24 h-72 w-72 rounded-full bg-purple-600/10"
      />

      <View className="p-5">
        {showBack && (
          <Pressable
            onPress={back}
            accessibilityRole="button"
            className="mb-6 flex-row items-center gap-2 self-start"
          >
            <ArrowLeft size={16} color="#9CA3AF" />

            <Text className="text-sm text-gray-500 dark:text-white/40">
              Back
            </Text>
          </Pressable>
        )}

        <View className="gap-6">
          <View className="min-w-0">
            <View className="mb-4 flex-row flex-wrap items-center gap-2">
              <SeasonStatus status={season.status} />

              <View className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1.5 dark:border-gray-700 dark:bg-gray-800">
                <Text className="text-xs text-gray-500 dark:text-white/35">
                  {season.format === "round_robin"
                    ? "Round Robin"
                    : "Swiss"}
                </Text>
              </View>
            </View>

            <View className="flex-row items-start gap-3">
              <View className="mt-1 h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 dark:border-indigo-400/15 dark:bg-indigo-500/10">
                <Crown size={20} color="#4F46E5" />
              </View>

              <View className="min-w-0 flex-1">
                <Text className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                  {season.title}
                </Text>

                {season.description && (
                  <Text className="mt-2 text-sm leading-6 text-gray-500 dark:text-white/40">
                    {season.description}
                  </Text>
                )}
              </View>
            </View>
          </View>

          <View className="flex-row flex-wrap gap-2">
            <View className="w-[48%] flex-grow">
              <Stat
                icon={<Users size={16} color="#9CA3AF" />}
                label="Players"
                value={`${season.min_players}–${season.max_players}`}
              />
            </View>

            <View className="w-[48%] flex-grow">
              <Stat
                icon={<Gamepad2 size={16} color="#9CA3AF" />}
                label="Matches"
                value={`${season.matches_per_day}/day`}
              />
            </View>

            <View className="w-[48%] flex-grow">
              <Stat
                icon={<Trophy size={16} color="#D97706" />}
                label="Prize Pool"
                value={`${formatTRBC(season.reward_pool ?? 0)} TRBC`}
              />
            </View>

            <View className="w-[48%] flex-grow">
              <Stat
                icon={<Wallet size={16} color="#9CA3AF" />}
                label="Initial Prize Pool"
                value={`${formatTRBC(season.initial_reward_pool ?? 0)} TRBC`}
              />
            </View>
          </View>
        </View>

        <View className="mt-7 gap-3 border-t border-gray-200 pt-5 dark:border-gray-800">
          <Meta
            icon={<CalendarDays size={16} />}
            label="Starts"
            value={formatDate(startsAt)}
          />

          <Meta
            icon={<CalendarDays size={16} />}
            label="Ends"
            value={formatDate(endsAt)}
          />

          <Meta
            icon={<Gamepad2 size={16} />}
            label="Games"
            value={
              season.game_types.length
                ? season.game_types
                    .map((game) => GAME_LABELS[game])
                    .join(" · ")
                : "Not specified"
            }
          />
        </View>
      </View>
    </View>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800">
      <View className="flex-row items-center gap-2">
        {icon}

        <Text className="text-xs text-gray-400 dark:text-white/30">
          {label}
        </Text>
      </View>

      <Text
        numberOfLines={2}
        className="mt-2 text-sm font-semibold text-gray-900 dark:text-white/80"
      >
        {value}
      </Text>
    </View>
  );
}

function Meta({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View className="flex-row items-center gap-3 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-800">
      <View className="shrink-0">
        {icon}
      </View>

      <View className="min-w-0 flex-1">
        <Text className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-white/25">
          {label}
        </Text>

        <Text
          numberOfLines={1}
          className="mt-0.5 text-sm text-gray-700 dark:text-white/65"
        >
          {value}
        </Text>
      </View>
    </View>
  );
}