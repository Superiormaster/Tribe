import {
  Coins,
  Gift,
  Info,
  ShieldCheck,
  Wallet,
} from "lucide-react-native";
import {
  Pressable,
  Text,
  View,
} from "react-native";

interface TribeCoinHowItWorksProps {
  onLearnMore?: () => void;
}

const steps = [
  {
    icon: Coins,
    title: "Earn TRBC",
    description:
      "Create, participate and contribute meaningfully to Tribe. Eligible activity can contribute to your share of available rewards.",
  },
  {
    icon: Gift,
    title: "Reward pool",
    description:
      "TRBC rewards come from a defined reward pool. Your allocation depends on your qualifying contribution rather than a fixed coin amount per action.",
  },
  {
    icon: Wallet,
    title: "Use your coins",
    description:
      "TRBC can be used for eligible Tribe features such as boosts, gifts, premium features and challenges.",
  },
  {
    icon: ShieldCheck,
    title: "Withdraw when eligible",
    description:
      "Earned TRBC may become withdrawable when you meet Tribe's withdrawal, safety and verification requirements.",
  },
];

export default function TribeCoinHowItWorks({
  onLearnMore,
}: TribeCoinHowItWorksProps) {
  return (
    <View className="mt-5 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]">
      {/* HEADER */}

      <View className="border-b border-gray-200 px-4 py-4 dark:border-white/[0.06]">
        <View className="flex-row items-center gap-2">
          <Info size={17} color="#818cf8" />

          <Text className="text-sm font-semibold text-gray-700 dark:text-white">
            How TRBC works
          </Text>
        </View>

        <Text className="mt-1 text-[11px] leading-5 text-gray-600 dark:text-white/30">
          A simple overview of the Tribe Coin economy.
        </Text>
      </View>

      {/* STEPS */}

      <View className="flex-row flex-wrap gap-3 p-4">
        {steps.map((step, index) => {
          const Icon = step.icon;

          return (
            <View
              key={step.title}
              className="w-full flex-row items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-white/[0.06] dark:bg-white/[0.015]"
            >
              <View className="h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10">
                <Icon size={18} color="#818cf8" />
              </View>

              <View className="min-w-0 flex-1">
                <View className="flex-row items-center gap-2">
                  <Text className="text-[10px] font-semibold text-indigo-500 dark:text-indigo-400">
                    {String(index + 1).padStart(2, "0")}
                  </Text>

                  <Text className="text-xs font-semibold text-gray-700 dark:text-white/80">
                    {step.title}
                  </Text>
                </View>

                <Text className="mt-2 text-[11px] leading-5 text-gray-600 dark:text-white/30">
                  {step.description}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* IMPORTANT INFORMATION */}

      <View className="mx-4 mb-4 rounded-xl border border-indigo-400/10 bg-indigo-500/[0.04] p-4">
        <View className="flex-row gap-3">
          <Info
            size={16}
            color="#818cf8"
            style={{ marginTop: 2 }}
          />

          <View className="flex-1">
            <Text className="text-[11px] font-semibold text-gray-700 dark:text-white/70">
              Earned and purchased TRBC are different
            </Text>

            <Text className="mt-1 text-[10px] leading-5 text-gray-600 dark:text-white/30">
              Earned TRBC can potentially qualify for
              withdrawal when you meet the applicable
              requirements. Purchased TRBC is intended
              for spending inside Tribe and is not
              withdrawable.
            </Text>
          </View>
        </View>
      </View>

      {/* LEARN MORE */}

      {onLearnMore && (
        <View className="border-t border-gray-200 px-4 py-3 dark:border-white/[0.06]">
          <Pressable
            onPress={onLearnMore}
            accessibilityRole="button"
            className="self-start py-1"
          >
            <Text className="text-[11px] font-medium text-indigo-500 dark:text-indigo-400">
              Learn more about TRBC
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}