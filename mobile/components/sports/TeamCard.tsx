// src/components/sports/TeamCard.tsx

import AppLink from "@/components/AppLink";
import {
  ArrowRight,
  Globe2,
  Shield,
  Trophy,
} from "lucide-react-native";
import {
  Image,
  Text,
  View,
} from "react-native";

import type { Team } from "@/utils/sports/types/sports";

interface TeamCardProps {
  team: Team;
  href?: string;
  className?: string;
}

export default function TeamCard({
  team,
  href,
  className = "",
}: TeamCardProps) {
  const teamHref =
    href ?? `/sports/teams/${team.id}`;

  return (
    <AppLink
      href={teamHref}
      className={[
        "group overflow-hidden rounded-2xl border border-gray-200 bg-white",
        "dark:border-gray-800 dark:bg-gray-900",
        className,
      ].join(" ")}
    >
      {/* Top section */}
      <View className="relative overflow-hidden bg-gray-50 px-5 py-6 dark:bg-gray-800/60">
        {/* Decorative circle */}
        <View
          pointerEvents="none"
          className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-indigo-600/10"
        />

        <View className="relative flex-row items-center justify-between gap-4">
          {/* Team logo */}
          <View className="h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            {team.logo ? (
              <Image
                source={{ uri: team.logo }}
                accessibilityLabel={team.name}
                resizeMode="contain"
                className="h-full w-full"
              />
            ) : (
              <Shield
                size={28}
                color="#6366F1"
              />
            )}
          </View>

          {/* Arrow */}
          <View className="h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white dark:bg-gray-900">
            <ArrowRight
              size={16}
              color="#9CA3AF"
            />
          </View>
        </View>
      </View>

      {/* Content */}
      <View className="p-5">
        <View className="min-w-0">
          <Text
            numberOfLines={1}
            className="text-base font-bold text-gray-900 dark:text-white"
          >
            {team.name}
          </Text>

          {team.shortName &&
            team.shortName !== team.name && (
              <Text
                numberOfLines={1}
                className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                {team.shortName}
              </Text>
            )}
        </View>

        {/* Team metadata */}
        <View className="mt-4 gap-2">
          {team.country && (
            <View className="flex-row items-center gap-2">
              <Globe2
                size={14}
                color="#6366F1"
              />

              <Text
                numberOfLines={1}
                className="flex-1 text-xs text-gray-500 dark:text-gray-400"
              >
                {team.country}
              </Text>
            </View>
          )}
        </View>

        {/* Footer */}
        <View className="mt-5 flex-row items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
          <Text className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            View team
          </Text>

          <Shield
            size={16}
            color="#D1D5DB"
          />
        </View>
      </View>
    </AppLink>
  );
}