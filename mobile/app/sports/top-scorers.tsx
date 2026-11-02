import {
ActivityIndicator,
Pressable,
ScrollView,
Text,
View,
} from "react-native";

import { Goal, RefreshCw } from "lucide-react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";
import PlayerCard from "@/components/sports/PlayerCard";

import { useTopScorers } from "@/hooks/sports/useTopScorers";

export default function TopScorersScreen() {
const {
scorers,
loading,
error,
refetch,
} = useTopScorers();

return (
<View className="flex-1 bg-gray-50 dark:bg-gray-950">
<SportsHeader
title="Top Scorers"
subtitle="See the leading goalscorers across competitions"
/>

  <ScrollView
    className="flex-1"
    contentContainerClassName="px-4 pt-5 pb-28"
    showsVerticalScrollIndicator={false}
  >
    {/* Header */}
    <View className="mb-6 flex-row items-center">
      <View className="mr-3 h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
        <Goal
          size={20}
          color="#4f46e5"
        />
      </View>

      <View className="flex-1">
        <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
          Top Scorers
        </Text>

        <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Leading goalscorers across competitions.
        </Text>
      </View>
    </View>

    {/* Ad */}
    <View className="mb-6">
      <SportsAd />
    </View>

    {/* Loading */}
    {loading && (
      <View className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <ActivityIndicator
          size="small"
          color="#4f46e5"
        />

        <Text className="mt-3 text-center text-sm text-gray-500 dark:text-gray-400">
          Loading top scorers...
        </Text>

        <View className="mt-5 gap-3">
          {Array.from({ length: 5 }).map(
            (_, index) => (
              <View
                key={index}
                className="h-20 rounded-xl bg-gray-100 dark:bg-gray-800"
              />
            )
          )}
        </View>
      </View>
    )}

    {/* Error */}
    {!loading && error && (
      <View className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
        <Text className="text-sm font-medium text-red-700 dark:text-red-400">
          {error}
        </Text>

        <Pressable
          onPress={refetch}
          className="mt-4 flex-row items-center self-start rounded-lg bg-red-600 px-4 py-2.5"
        >
          <RefreshCw
            size={15}
            color="#ffffff"
          />

          <Text className="ml-2 text-sm font-semibold text-white">
            Try again
          </Text>
        </Pressable>
      </View>
    )}

    {/* Empty */}
    {!loading &&
      !error &&
      scorers.length === 0 && (
        <View className="items-center rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <Goal
            size={32}
            color="#9ca3af"
          />

          <Text className="mt-3 text-lg font-bold text-gray-900 dark:text-white">
            No scoring data available
          </Text>

          <Text className="mt-2 text-center text-sm leading-5 text-gray-500 dark:text-gray-400">
            Top scorer statistics are not
            currently available.
          </Text>
        </View>
      )}

    {/* Scorers */}
    {!loading &&
      !error &&
      scorers.length > 0 && (
        <View>
          <View className="mb-4 flex-row items-center">
            <Goal
              size={18}
              color="#4f46e5"
            />

            <Text className="ml-2 text-base font-extrabold text-gray-900 dark:text-white">
              Leading Goalscorers
            </Text>
          </View>

          <View className="gap-3">
            {scorers.map(
              (player, index) => (
                <View
                  key={
                    String(
                      player.player.id ??
                        index
                    )
                  }
                  className="relative"
                >
                  {/* Ranking */}
                  <View className="absolute left-3 top-3 z-10 h-7 w-7 items-center justify-center rounded-full bg-indigo-600">
                    <Text className="text-xs font-bold text-white">
                      {index + 1}
                    </Text>
                  </View>

                  <PlayerCard
                    player={player.player}
                  />

                  {/* Goals */}
                  <View className="absolute right-3 top-3 min-w-[58px] items-center rounded-lg bg-gray-100 px-2 py-1.5 dark:bg-gray-800">
                    <Text className="text-lg font-extrabold text-gray-900 dark:text-white">
                      {player.goals ?? 0}
                    </Text>

                    <Text className="text-[10px] font-semibold uppercase text-gray-500 dark:text-gray-400">
                      Goals
                    </Text>
                  </View>
                </View>
              )
            )}
          </View>
        </View>
      )}

    {/* Bottom ad */}
    <View className="my-8">
      <SportsAd />
    </View>
  </ScrollView>

  <SportsMobileNav />
</View>

);
}