import React from "react";
import {
  ActivityIndicator,
  Image,
  Text,
  View,
} from "react-native";

import { tribe2 } from "@/assets";

interface AuthLoadingProps {
  show: boolean;
  text?: string;
}

export default function AuthLoading({
  show,
  text = "Signing you in...",
}: AuthLoadingProps) {
  if (!show) return null;

  return (
    <View className="
      absolute
      inset-0
      z-[9999]
      items-center
      justify-center
      bg-black/60
    ">
      <View className="items-center">

        <View className="
          w-16
          h-16
          rounded-full
          overflow-hidden
          border
          border-indigo-600
        ">
          <Image
            source={tribe2}
            accessibilityLabel="Tribe Logo"
            className="w-full h-full"
            resizeMode="cover"
          />
        </View>

        <View className="mt-6">
          <ActivityIndicator
            size="large"
            color="#ffffff"
          />
        </View>

        <Text className="
          mt-5
          text-white
          text-lg
          font-medium
        ">
          {text}
        </Text>

      </View>
    </View>
  );
}