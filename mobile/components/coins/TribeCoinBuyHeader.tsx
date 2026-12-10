import {
  ArrowLeft,
  Coins,
} from "lucide-react-native";
import {
  Pressable,
  Text,
  View,
} from "react-native";

interface TribeCoinBuyHeaderProps {
  onBack: () => void;
}

export default function TribeCoinBuyHeader({
  onBack,
}: TribeCoinBuyHeaderProps) {
  return (
    <View className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/[0.07] dark:bg-[#111111]">
      {/* Decorative glow */}
      <View className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-indigo-500/10 dark:bg-indigo-400/10" />

      <View className="relative">
        {/* Back */}
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="mb-5 h-9 flex-row items-center gap-2 self-start rounded-lg px-2 active:bg-gray-100 dark:active:bg-white/[0.05]"
        >
          <ArrowLeft size={16} color="#9ca3af" />

          <Text className="text-xs font-medium text-gray-500 dark:text-white/45">
            Back
          </Text>
        </Pressable>

        <View className="flex-row items-start gap-3">
          <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500 shadow-sm dark:bg-indigo-400">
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

            <Text className="mt-2 max-w-xl text-xs leading-5 text-gray-500 dark:text-white/40">
              Get TRBC to use for eligible features, gifts,
              boosts and other experiences across Tribe.
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}