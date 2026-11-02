import {
  BookOpen,
  Clock3,
  Gift,
  History,
  Coins,
  ShoppingBag,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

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
  icon: React.ReactNode;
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
      icon: <Gift size={18} color="#818CF8" />,
      onPress: onEarn,
    },
    {
      key: "buy",
      label: "Buy TRBC",
      icon: <Coins size={18} color="#818CF8" />,
      onPress: onBuy,
    },
    {
      key: "spend",
      label: "Spend TRBC",
      icon: (
        <ShoppingBag
          size={18}
          color="#818CF8"
        />
      ),
      onPress: onSpend,
    },
    {
      key: "history",
      label: "History",
      icon: (
        <History
          size={18}
          color="#818CF8"
        />
      ),
      onPress: onHistory,
    },
    {
      key: "rewards",
      label: "Rewards",
      icon: (
        <Clock3
          size={18}
          color="#818CF8"
        />
      ),
      onPress: onRewards,
    },
    {
      key: "how-it-works",
      label: "How it works",
      icon: (
        <BookOpen
          size={18}
          color="#818CF8"
        />
      ),
      onPress: onHowItWorks,
    },
  ];

  return (
    <View className="mt-5">
      <View className="mb-3">
        <Text className="text-sm font-semibold text-white">
          Quick actions
        </Text>

        <Text className="mt-1 text-xs text-white/35">
          Manage your Tribe Coins.
        </Text>
      </View>

      <View className="flex-row flex-wrap gap-3">
        {actions.map((action) => (
          <Pressable
            key={action.key}
            onPress={action.onPress}
            disabled={!action.onPress}
            className="min-h-[92px] w-[47%] justify-between rounded-xl border border-white/[0.07] bg-[#111111] p-4 active:bg-white/[0.04]"
          >
            <View className="h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10">
              {action.icon}
            </View>

            <Text className="text-xs font-semibold text-white/70">
              {action.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}