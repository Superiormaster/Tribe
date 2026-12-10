import {
  CircleDollarSign,
  Gift,
  Info,
  ShieldCheck,
  Sparkles,
} from "lucide-react-native";
import {
  Text,
  View,
} from "react-native";

import type { LucideIcon } from "lucide-react-native";

const INFO_ITEMS: Array<{
  icon: LucideIcon;
  title: string;
  description: string;
}> = [
  {
    icon: Gift,
    title: "Use TRBC across Tribe",
    description:
      "Purchased TRBC can be used for eligible features such as gifts, boosts and other Tribe experiences.",
  },
  {
    icon: ShieldCheck,
    title: "Purchased and reward TRBC are separate",
    description:
      "Purchased TRBC and Reward TRBC are tracked separately in your Tribe wallet.",
  },
  {
    icon: CircleDollarSign,
    title: "Purchased TRBC is not withdrawable",
    description:
      "TRBC purchased through the payment system cannot be withdrawn as cash.",
  },
  {
    icon: Sparkles,
    title: "Reference value",
    description:
      "Displayed reference values help explain package pricing. They are not a guaranteed cash redemption value.",
  },
];

export default function TribeCoinPurchaseInfo() {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/[0.07] dark:bg-[#111111]">
      {/* HEADER */}

      <View className="flex-row items-start gap-3">
        <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 dark:bg-indigo-400/10">
          <Info size={19} color="#818cf8" />
        </View>

        <View className="flex-1">
          <Text className="text-sm font-semibold text-gray-900 dark:text-white">
            About Tribe Coins
          </Text>

          <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
            A few things to know before purchasing TRBC.
          </Text>
        </View>
      </View>

      {/* INFORMATION ITEMS */}

      <View className="mt-5 gap-3">
        {INFO_ITEMS.map((item) => {
          const Icon = item.icon;

          return (
            <View
              key={item.title}
              className="flex-row gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3.5 dark:border-white/[0.04] dark:bg-white/[0.025]"
            >
              <View className="mt-0.5 h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-white/[0.05]">
                <Icon
                  size={15}
                  color="#9ca3af"
                />
              </View>

              <View className="flex-1">
                <Text className="text-xs font-semibold text-gray-800 dark:text-white/80">
                  {item.title}
                </Text>

                <Text className="mt-1 text-[11px] leading-5 text-gray-500 dark:text-white/35">
                  {item.description}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}