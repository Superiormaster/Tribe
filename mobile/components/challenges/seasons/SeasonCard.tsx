import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import {
  ArrowRight,
  CalendarDays,
  Coins,
  Crown,
  Gamepad2,
  Users,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import type {
  HeadToHeadSeason,
  HeadToHeadGameType,
} from "@/utils/types/challenges";

import SeasonStatus from "./SeasonStatus";

type SeasonCardProps = {
  season: HeadToHeadSeason;
  onClick?: () => void;
};

const GAME_LABELS: Record<HeadToHeadGameType, string> = {
  signal: "Signal",
  memory: "Memory",
  shift: "Shift",
};

export default function SeasonCard({ season, onClick }: SeasonCardProps) {
  const { push } = useNavigation();

  const startDate = new Date(season.starts_at);

  const formattedDate = startDate.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const gameLabels = season.game_types.map(
    (game) => GAME_LABELS[game],
  );

  const handlePress = () => {
    if (onClick) {
      onClick();
    } else {
      push(`/challenges/seasons/${season.id}`);
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`View season ${season.title}`}
      className="relative w-full overflow-hidden rounded-3xl border border-gray-200 bg-white active:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:active:bg-gray-800"
    >
      {/* Ambient glow */}
      <View
        pointerEvents="none"
        className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-indigo-500/10"
      />

      <View className="relative p-5">
        <View className="flex-row items-start justify-between gap-4">
          <View className="min-w-0 flex-1">
            <View className="mb-3 self-start">
              <SeasonStatus status={season.status} size="sm" />
            </View>

            <Text
              numberOfLines={1}
              className="text-lg font-semibold tracking-tight text-gray-900 dark:text-white"
            >
              {season.title}
            </Text>

            {season.description && (
              <Text
                numberOfLines={2}
                className="mt-1.5 text-sm leading-6 text-gray-500 dark:text-white/40"
              >
                {season.description}
              </Text>
            )}
          </View>

          <View className="h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
            <Crown
              size={20}
              color="#9CA3AF"
            />
          </View>
        </View>

        <View className="mt-6 flex-row flex-wrap justify-between gap-y-2">
          <InfoItem
            icon={<Users size={14} color="#9CA3AF" />}
            label="Players"
            value={`${season.min_players}–${season.max_players}`}
          />

          <InfoItem
            icon={<Coins size={14} color="#9CA3AF" />}
            label="Entry"
            value={`${season.entry_fee} TRBC`}
          />

          <InfoItem
            icon={<Gamepad2 size={14} color="#9CA3AF" />}
            label="Matches"
            value={`${season.matches_per_day}/day`}
          />

          <InfoItem
            icon={<CalendarDays size={14} color="#9CA3AF" />}
            label="Starts"
            value={formattedDate}
          />
        </View>

        <View className="mt-5 flex-row items-center justify-between border-t border-gray-200 pt-4 dark:border-gray-800">
          <View className="min-w-0 flex-1 flex-row flex-wrap gap-2">
            {gameLabels.map((label) => (
              <View
                key={label}
                className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 dark:border-gray-700 dark:bg-gray-800"
              >
                <Text className="text-[11px] font-medium text-gray-500 dark:text-white/45">
                  {label}
                </Text>
              </View>
            ))}
          </View>

          <View className="ml-3 shrink-0 flex-row items-center gap-1.5">
            <Text className="text-xs font-medium text-indigo-600 dark:text-indigo-300">
              View
            </Text>

            <ArrowRight size={14} color="#4F46E5" />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View className="w-[48%] rounded-2xl border border-gray-200 bg-gray-50 px-3 py-3 dark:border-gray-800 dark:bg-gray-800">
      <View className="flex-row items-center gap-1.5">
        {icon}

        <Text className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-white/25">
          {label}
        </Text>
      </View>

      <Text
        numberOfLines={1}
        className="mt-1.5 text-sm font-medium text-gray-700 dark:text-white/75"
      >
        {value}
      </Text>
    </View>
  );
}