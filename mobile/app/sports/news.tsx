"use client";

import {
ScrollView,
Text,
View,
} from "react-native";

import {
Newspaper,
} from "lucide-react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";
import SportsNewsList from "@/components/sports/SportsNewsList";
import JoinTribeCTA from "@/components/sports/JoinTribeCTA";

export default function SportsNewsScreen() {
return (
<View className="flex-1 bg-gray-50 dark:bg-gray-950">
<SportsHeader
title="Sports News"
subtitle="The latest sports stories, updates and headlines"
/>

  <ScrollView
    className="flex-1"
    contentContainerClassName="px-4 pt-5 pb-28"
    showsVerticalScrollIndicator={false}
  >
    {/* Page heading */}
    <View className="mb-6 flex-row items-center">
      <View className="mr-3 h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
        <Newspaper
          size={20}
          color="#4f46e5"
        />
      </View>

      <View className="flex-1">
        <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
          Latest Sports News
        </Text>

        <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Stay updated with the latest sports
          stories and developments.
        </Text>
      </View>
    </View>

    {/* Top ad */}
    <View className="mb-6">
      <SportsAd />
    </View>

    {/* News */}
    <View>
      <View className="mb-4 flex-row items-center">
        <View className="mr-2 h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
          <Newspaper
            size={16}
            color="#4f46e5"
          />
        </View>

        <Text className="text-base font-extrabold text-gray-900 dark:text-white">
          Latest Stories
        </Text>
      </View>

      <SportsNewsList />
    </View>

    {/* Middle ad */}
    <View className="my-8">
      <SportsAd />
    </View>

    {/* Tribe CTA */}
    <JoinTribeCTA />

    {/* Bottom ad */}
    <View className="my-8">
      <SportsAd />
    </View>

    {/* Bottom CTA */}
    <JoinTribeCTA />
  </ScrollView>

  <SportsMobileNav />
</View>

);
}