import {
  BookOpen,
  Clock3,
  Gift,
  Coins,
  History,
  ShoppingBag,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import type { LucideIcon } from "lucide-react-native";

interface TribeCoinQuickActionsProps {
  onEarn?: () => void;
  onBuy: () => void;
  onSpend?: () => void;
  onHistory?: () => void;
  onHowItWorks?: () => void;
  onRewards?: () => void;
}

type Action = {
  key: string;
  label: string;
  icon: LucideIcon;
  onPress?: () => void;
};

export default function TribeCoinQuickActions({
  onEarn,
  onBuy,
  onSpend,
  onHistory,
  onHowItWorks,
  onRewards,
}: TribeCoinQuickActionsProps) {
  const actions: Action[] = [
    {
      key: "earn",
      label: "Earn TRBC",
      icon: Gift,
      onPress: onEarn,
    },
    {
      key: "buy",
      label: "Buy TRBC",
      icon: Coins,
      onPress: onBuy,
    },
    {
      key: "spend",
      label: "Spend TRBC",
      icon: ShoppingBag,
      onPress: onSpend,
    },
    {
      key: "history",
      label: "History",
      icon: History,
      onPress: onHistory,
    },
    {
      key: "rewards",
      label: "Rewards",
      icon: Clock3,
      onPress: onRewards,
    },
    {
      key: "how-it-works",
      label: "How it works",
      icon: BookOpen,
      onPress: onHowItWorks,
    },
  ];

  return (
    <View className="mt-5">
      {/* HEADER */}

      <View className="mb-3">
        <Text className="text-sm font-semibold text-gray-700 dark:text-white">
          Quick actions
        </Text>

        <Text className="mt-1 text-xs text-gray-600 dark:text-white/35">
          Manage your Tribe Coins.
        </Text>
      </View>

      {/* ACTIONS */}

      <View className="flex-row flex-wrap gap-3">
        {actions.map((action) => {
          const Icon = action.icon;
          const disabled = !action.onPress;

          return (
            <Pressable
              key={action.key}
              onPress={action.onPress}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              accessibilityState={{ disabled }}
              className={[
                "min-h-[92px] w-[48%] justify-between rounded-xl border border-white/[0.07] bg-white p-4 dark:bg-[#111111]",
                disabled ? "opacity-40" : "active:bg-gray-50 dark:active:bg-white/[0.05]",
              ].join(" ")}
            >
              <View className="h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10">
                <Icon
                  size={18}
                  color="#818cf8"
                />
              </View>

              <Text className="text-xs font-semibold text-gray-700 dark:text-white/70">
                {action.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}