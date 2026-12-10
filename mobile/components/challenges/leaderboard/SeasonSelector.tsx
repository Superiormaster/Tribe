import type {
  HeadToHeadSeasonSummary,
} from "@/utils/types/challenges";

import {
  Pressable,
  Text,
  View,
} from "react-native";
import { ArrowRight } from "lucide-react-native";

interface SeasonSelectorProps {
  seasons: HeadToHeadSeasonSummary[];
  onSelect: (seasonId: number) => void;
}

function getStatusStyle(status: string) {
  switch (status) {
    case "live":
      return {
        backgroundColor: "#DCFCE7",
        color: "#15803D",
      };

    case "open":
      return {
        backgroundColor: "#DBEAFE",
        color: "#1D4ED8",
      };

    case "completed":
      return {
        backgroundColor: "#F3F4F6",
        color: "#374151",
      };

    default:
      return {
        backgroundColor: "#F3F4F6",
        color: "#6B7280",
      };
  }
}

export default function SeasonSelector({
  seasons,
  onSelect,
}: SeasonSelectorProps) {
  if (!seasons.length) {
    return (
      <View className="rounded-2xl border border-gray-200 bg-white p-10 items-center dark:border-gray-800 dark:bg-gray-900">
        <Text className="text-4xl">
          🏆
        </Text>

        <Text className="mt-4 font-semibold text-gray-900 dark:text-white">
          No Seasons Available
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          There are no available championship seasons at
          the moment. Check back later.
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-row flex-wrap justify-between gap-y-4">
      {seasons.map((season) => {
        const statusStyle = getStatusStyle(season.status);

        return (
          <Pressable
            key={season.id}
            onPress={() => onSelect(season.id)}
            className="w-full rounded-2xl border border-gray-200 bg-white p-5 shadow-sm active:border-indigo-300 dark:border-gray-800 dark:bg-gray-900"
          >
            <View className="flex-row items-start justify-between gap-3">
              <View className="h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/40">
                <Text className="text-2xl">
                  🏆
                </Text>
              </View>

              <View
                className="rounded-full px-3 py-1"
                style={{
                  backgroundColor: statusStyle.backgroundColor,
                }}
              >
                <Text
                  className="text-[11px] font-semibold capitalize"
                  style={{
                    color: statusStyle.color,
                  }}
                >
                  {season.status}
                </Text>
              </View>
            </View>

            <View className="mt-5">
              <Text className="text-base font-bold text-gray-900 dark:text-white">
                {season.name}
              </Text>

              <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Season #{season.id}
              </Text>
            </View>

            <View className="mt-5 flex-row items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
              <Text className="text-sm font-medium text-gray-600 dark:text-gray-400">
                View Rankings
              </Text>

              <ArrowRight
                size={20}
                color="#6B7280"
                strokeWidth={2}
              />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}