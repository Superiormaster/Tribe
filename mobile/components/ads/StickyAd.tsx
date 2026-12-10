import { useState } from "react";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import type { AdLocation } from "@/lib/ads";

import AdSlot from "./AdSlot";

type StickyAdProps = {
  location: AdLocation;
  className?: string;
  dismissible?: boolean;
};

export default function StickyAd({
  location,
  className = "",
  dismissible = true,
}: StickyAdProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) {
    return null;
  }

  return (
    <View
      className={`
        absolute bottom-0 left-0 right-0 z-40
        border-t border-zinc-700
        bg-gray-900
        p-2
        ${className}
      `}
    >
      <View className="relative mx-auto w-full max-w-5xl">
        {dismissible && (
          <Pressable
            onPress={() => setDismissed(true)}
            accessibilityRole="button"
            accessibilityLabel="Close advertisement"
            className="
              absolute right-1 top-1 z-50
              h-7 w-7
              items-center justify-center
              rounded-full
              bg-zinc-800
            "
          >
            <Text className="text-lg leading-5 text-white">
              ×
            </Text>
          </Pressable>
        )}

        <AdSlot
          location={location}
          limit={1}
          className="mx-auto w-full max-w-4xl"
        />
      </View>
    </View>
  );
}