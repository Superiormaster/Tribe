import {
  Check,
  Coins,
  Sparkles,
} from "lucide-react-native";
import {
  Pressable,
  Text,
  View,
} from "react-native";

import type { TribeCoinPurchasePackage } from "@/utils/monetization/types/monetization";

interface TribeCoinPackageCardProps {
  package: TribeCoinPurchasePackage;
  selected: boolean;
  onSelect: () => void;
}

export default function TribeCoinPackageCard({
  package: coinPackage,
  selected,
  onSelect,
}: TribeCoinPackageCardProps) {
  const formattedCoins = Number(
    coinPackage.coins
  ).toLocaleString();

  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={[
        "relative w-full overflow-hidden rounded-2xl border p-4",
        selected
          ? "border-indigo-500 bg-indigo-500/[0.07] dark:border-indigo-400 dark:bg-indigo-400/[0.08]"
          : "border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]",
      ].join(" ")}
    >
      {/* Selected indicator */}
      {selected && (
        <View className="absolute right-3 top-3 z-10 h-6 w-6 items-center justify-center rounded-full bg-indigo-500 dark:bg-indigo-400">
          <Check
            size={14}
            color="#ffffff"
            strokeWidth={3}
          />
        </View>
      )}

      {/* Decorative glow */}
      <View
        className={[
          "absolute -right-8 -top-8 h-24 w-24 rounded-full",
          selected
            ? "bg-indigo-500/20"
            : "bg-indigo-500/10",
        ].join(" ")}
      />

      <View className="relative">
        {/* Icon */}
        <View
          className={[
            "h-11 w-11 items-center justify-center rounded-xl",
            selected
              ? "bg-indigo-500 dark:bg-indigo-400"
              : "bg-indigo-500/10 dark:bg-indigo-400/10",
          ].join(" ")}
        >
          <Coins
            size={21}
            color={selected ? "#ffffff" : "#818cf8"}
            strokeWidth={2}
          />
        </View>

        {/* Coins */}
        <View className="mt-4">
          <Text className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
            {formattedCoins}
          </Text>

          <Text className="mt-0.5 text-xs font-semibold uppercase tracking-widest text-indigo-500 dark:text-indigo-400">
            TRBC
          </Text>
        </View>

        {/* Reference price */}
        <View className="mt-4 flex-row items-center gap-1.5">
          <Sparkles
            size={13}
            color="#f59e0b"
          />

          <Text className="text-xs text-gray-500 dark:text-white/40">
            ${coinPackage.reference_price} reference
          </Text>
        </View>

        {/* Selection label */}
        <View className="mt-4 self-start">
          <View
            className={[
              "rounded-full px-2.5 py-1",
              selected
                ? "bg-indigo-500/10 dark:bg-indigo-400/10"
                : "bg-gray-100 dark:bg-white/[0.05]",
            ].join(" ")}
          >
            <Text
              className={[
                "text-[10px] font-semibold",
                selected
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-gray-500 dark:text-white/40",
              ].join(" ")}
            >
              {selected ? "Selected" : "Select package"}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}