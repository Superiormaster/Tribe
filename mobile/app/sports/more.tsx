import AppLink from "@/components/AppLink";
import SportsAd from "@/components/sports/SportsAd";

import {
  ArrowLeft,
  ChevronRight,
  Newspaper,
  Users,
  CalendarDays,
  Trophy,
  Radio,
  Target,
} from "lucide-react-native";

import {
  ScrollView,
  Text,
  View,
  Pressable,
} from "react-native";

const MORE_ITEMS = [
  {
    label: "Live Scores",
    description: "Follow matches currently in progress.",
    href: "/sports/live",
    icon: Radio,
  },
  {
    label: "Matches",
    description: "Browse fixtures, results and match details.",
    href: "/sports/matches",
    icon: CalendarDays,
  },
  {
    label: "Competitions",
    description: "Explore leagues, tournaments and competitions.",
    href: "/sports/competitions",
    icon: Trophy,
  },
  {
    label: "Teams",
    description: "Find teams and view their latest matches.",
    href: "/sports/teams",
    icon: Users,
  },
  {
    label: "Football Challenges",
    description: "Stake football challenges to earn TRBC.",
    href: "/challenges/football",
    icon: Target,
  },
  {
    label: "Sports News",
    description: "Read the latest sports stories and updates.",
    href: "/sports/news",
    icon: Newspaper,
  },
];

export default function SportsMorePage() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 112 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-5xl px-4 py-6">
          {/* Back */}
          <AppLink
            href="/sports"
            className="mb-5 flex-row items-center gap-2 self-start"
          >
            <ArrowLeft
              size={18}
              color="#6B7280"
            />

            <Text className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Back to Sports
            </Text>
          </AppLink>

          {/* Header */}
          <View className="mb-6">
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
              More Sports
            </Text>

            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Explore more sports features, statistics and information.
            </Text>
          </View>

          {/* Top Ad */}
          <SportsAd />

          {/* Navigation Items */}
          <View className="mt-6 gap-3">
            {MORE_ITEMS.map((item) => {
              const Icon = item.icon;

              return (
                <AppLink
                  key={item.href}
                  href={item.href}
                  className="flex-row items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900"
                >
                  {/* Icon */}
                  <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950">
                    <Icon
                      size={21}
                      color="#4F46E5"
                    />
                  </View>

                  {/* Text */}
                  <View className="min-w-0 flex-1">
                    <Text className="text-sm font-bold text-gray-900 dark:text-white">
                      {item.label}
                    </Text>

                    <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                      {item.description}
                    </Text>
                  </View>

                  {/* Arrow */}
                  <ChevronRight
                    size={20}
                    color="#9CA3AF"
                  />
                </AppLink>
              );
            })}
          </View>

          {/* Bottom Ad */}
          <View className="mt-8">
            <SportsAd />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}