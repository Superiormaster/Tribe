import React from "react";
import {
  Pressable,
  Text,
  View,
} from "react-native";

import {
  ArrowLeft,
  Coins,
} from "lucide-react-native";

interface TribeCoinBuyHeaderProps {
  onBack: () => void;
}

export default function TribeCoinBuyHeader({
  onBack,
}: TribeCoinBuyHeaderProps) {
  return (
    <View className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#111111]">
      {/* Back */}
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        className="mb-5 self-start flex-row items-center rounded-lg px-2 py-1.5 active:bg-gray-100 dark:active:bg-white/[0.05]"
      >
        <ArrowLeft
          size={16}
          color="#6b7280"
        />

        <Text className="ml-2 text-xs font-medium text-gray-500 dark:text-white/45">
          Back
        </Text>
      </Pressable>

      <View className="flex-row items-start">
        <View className="mr-3 h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500 dark:bg-indigo-400">
          <Coins
            size={21}
            color="#ffffff"
            strokeWidth={2.2}
          />
        </View>

        <View className="flex-1">
          <Text className="text-[10px] font-semibold uppercase tracking-widest text-indigo-500 dark:text-indigo-400">
            Tribe Economy
          </Text>

          <Text className="mt-1 text-xl font-bold tracking-tight text-gray-900 dark:text-white">
            Buy Tribe Coins
          </Text>

          <Text className="mt-2 text-xs leading-5 text-gray-500 dark:text-white/40">
            Get TRBC to use for eligible features,
            gifts, boosts and other experiences across
            Tribe.
          </Text>
        </View>
      </View>
    </View>
  );
}