// SportsPage.tsx
import React, { useState } from "react";
import AppLink from "@/components/AppLink";
import {
  CalendarDays,
  ChevronRight,
  Radio,
  Trophy,
  Menu,
} from "lucide-react-native";

import {
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import FeaturedMatch from "@/components/sports/FeaturedMatch";
import LiveMatches from "@/components/sports/LiveMatches";
import TodayFixtures from "@/components/sports/TodayFixtures";
import UpcomingMatches from "@/components/sports/UpcomingMatches";
import PopularCompetitions from "@/components/sports/PopularCompetitions";
import SportsNewsList from "@/components/sports/SportsNewsList";
import JoinTribeCTA from "@/components/sports/JoinTribeCTA";

export default function SportsPage() {
  const [sportsMenuOpen, setSportsMenuOpen] = useState(false);

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-8"
      >
        <SportsHeader
          title="Sports"
          subtitle="Live scores, fixtures, results and football news"
        />

        <View className="mx-auto w-full max-w-7xl px-4 py-5">

          {/* Main content */}
          <View className="min-w-0 flex-1">

            <FeaturedMatch />

            <View className="my-6">
              <SportsAd />
            </View>

            <View>
              <SectionHeader
                title="Live Matches"
                icon={<Radio size={16} color="#ef4444" />}
                href="/sports/live"
                live
              />

              <LiveMatches />
            </View>

            <View className="mt-8">
              <SectionHeader
                title="Today's Fixtures"
                icon={<CalendarDays size={16} color="#4f46e5" />}
                href="/sports/fixtures"
              />

              <TodayFixtures />
            </View>

            <View className="my-8">
              <SportsAd />
            </View>

            <View>
              <SectionHeader
                title="Upcoming Matches"
                icon={<CalendarDays size={16} color="#4f46e5" />}
                href="/sports/fixtures"
              />

              <UpcomingMatches />
            </View>

            <View className="mt-8">
              <SectionHeader
                title="Popular Competitions"
                icon={<Trophy size={16} color="#4f46e5" />}
                href="/sports/competitions"
              />

              <PopularCompetitions />
            </View>

            <View className="mt-8">
              <SectionHeader
                title="Sports News"
                href="/sports/news"
              />

              <SportsNewsList />
            </View>

            <View className="mt-6 gap-6">
              <JoinTribeCTA />
              <SportsAd />
            </View>

            <View className="mt-8">
              <JoinTribeCTA />
            </View>

          </View>
        </View>
      </ScrollView>

    </View>
  );
}

function SectionHeader({
  title,
  href,
  icon,
  live = false,
}: {
  title: string;
  href?: string;
  icon?: React.ReactNode;
  live?: boolean;
}) {
  return (
    <View className="mb-4 flex-row items-center justify-between">
      <View className="flex-row items-center gap-2">
        {live ? (
          <View className="h-8 w-8 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/30">
            <View className="relative">
              {icon}

              <View className="absolute -right-1 -top-1 h-1.5 w-1.5 rounded-full bg-red-500" />
            </View>
          </View>
        ) : icon ? (
          <View className="h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
            {icon}
          </View>
        ) : null}

        <Text className="text-base font-extrabold text-gray-900 dark:text-white">
          {title}
        </Text>
      </View>

      {href ? (
        <AppLink
          href={href}
          className="flex-row items-center gap-1"
        >
          <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
            View all
          </Text>

          <ChevronRight
            size={14}
            color="#4f46e5"
          />
        </AppLink>
      ) : null}
    </View>
  );
}