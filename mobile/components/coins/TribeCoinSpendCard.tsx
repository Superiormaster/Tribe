import { useState } from "react";

import {
  ArrowRight,
  Gift,
  Megaphone,
  Sparkles,
  Trophy,
  Wallet,
  X,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import type { LucideIcon } from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import type {
  TribeCoinBalance,
} from "@/utils/monetization/types/monetization";

interface TribeCoinSpendCardProps {
  balance: TribeCoinBalance | null;
  onClose?: () => void;
}

type SpendSource =
  | "boost"
  | "gift"
  | "premium"
  | "challenge";

const spendOptions: Array<{
  id: SpendSource;
  title: string;
  description: string;
  icon: LucideIcon;
  href: string;
}> = [
  {
    id: "boost",
    title: "Boost content",
    description:
      "Use TRBC to increase visibility for eligible content.",
    icon: Megaphone,
    href: "/main/monetization/boost",
  },
  {
    id: "gift",
    title: "Send a gift",
    description:
      "Use TRBC to support another creator.",
    icon: Gift,
    href: "/main/coins/gift",
  },
  {
    id: "premium",
    title: "Premium features",
    description:
      "Unlock eligible premium Tribe features.",
    icon: Sparkles,
    href: "/main/premium/tribe",
  },
  {
    id: "challenge",
    title: "Join a challenge",
    description:
      "Use TRBC for eligible Tribe challenges.",
    icon: Trophy,
    href: "/challenges",
  },
];

function formatAmount(amount: string) {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return amount;
  }

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

export default function TribeCoinSpendCard({
  balance,
  onClose,
}: TribeCoinSpendCardProps) {
  const [source, setSource] = useState<SpendSource | null>(
    null
  );

  const { push } = useNavigation();

  function handleOptionClick(
    option: (typeof spendOptions)[number]
  ) {
    setSource(option.id);

    if (onClose) {
      onClose();
    }

    push(option.href);
  }

  return (
    <View className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white dark:bg-[#111111]">
      {/* HEADER */}

      <View className="flex-row items-center justify-between border-b border-gray-100 px-4 py-4 dark:border-white/[0.06]">
        <View className="flex-1 flex-row items-center gap-3">
          <View className="h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10">
            <Wallet size={18} color="#818cf8" />
          </View>

          <View className="flex-1">
            <Text className="text-sm font-semibold text-gray-700 dark:text-white">
              Spend TRBC
            </Text>

            <Text className="mt-1 text-[11px] text-gray-600 dark:text-white/30">
              Choose how you want to use your Tribe Coins
            </Text>
          </View>
        </View>

        {onClose && (
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={8}
            className="ml-2 h-8 w-8 items-center justify-center rounded-lg active:bg-gray-100 dark:active:bg-white/[0.05]"
          >
            <X
              size={17}
              color="#9ca3af"
            />
          </Pressable>
        )}
      </View>

      <View className="p-4">
        {/* BALANCE */}

        <View className="mb-5 rounded-xl border border-gray-200 bg-gray-100 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
          <Text className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-white/25">
            Available balance
          </Text>

          <View className="mt-1 flex-row items-baseline gap-2">
            <Text className="text-xl font-semibold text-gray-700 dark:text-white">
              {formatAmount(
                balance?.total_balance ?? "0"
              )}
            </Text>

            <Text className="text-xs font-medium text-indigo-400">
              TRBC
            </Text>
          </View>

          <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-2">
            <Text className="text-[10px] text-gray-600 dark:text-white/30">
              Earned:{" "}
              {formatAmount(
                balance?.earnings_balance ?? "0"
              )}
            </Text>

            <Text className="text-[10px] text-gray-600 dark:text-white/30">
              Rewards:{" "}
              {formatAmount(
                balance?.reward_balance ?? "0"
              )}
            </Text>

            <Text className="text-[10px] text-gray-600 dark:text-white/30">
              Purchased:{" "}
              {formatAmount(
                balance?.purchased_balance ?? "0"
              )}
            </Text>
          </View>
        </View>

        {/* SPENDING OPTIONS */}

        <View>
          <Text className="mb-3 text-[11px] font-medium text-gray-600 dark:text-white/50">
            Choose what you want to spend on
          </Text>

          <View className="flex-row flex-wrap gap-2">
            {spendOptions.map((option) => {
              const Icon = option.icon;
              const active = source === option.id;

              return (
                <Pressable
                  key={option.id}
                  onPress={() => handleOptionClick(option)}
                  accessibilityRole="button"
                  accessibilityLabel={option.title}
                  className={[
                    "w-full flex-row items-start gap-3 rounded-xl border p-3",
                    active
                      ? "border-indigo-400/30 bg-indigo-500/[0.08]"
                      : "border-gray-100 bg-gray-50 dark:border-white/[0.06] dark:bg-white/[0.015]",
                  ].join(" ")}
                >
                  {/* ICON */}

                  <View
                    className={[
                      "h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                      active
                        ? "bg-indigo-500/15"
                        : "bg-gray-200 dark:bg-white/[0.04]",
                    ].join(" ")}
                  >
                    <Icon
                      size={17}
                      color={active ? "#818cf8" : "#9ca3af"}
                    />
                  </View>

                  {/* TEXT */}

                  <View className="min-w-0 flex-1">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="flex-1 text-xs font-medium text-gray-700 dark:text-white/75">
                        {option.title}
                      </Text>

                      <ArrowRight
                        size={14}
                        color="#9ca3af"
                      />
                    </View>

                    <Text className="mt-1 text-[10px] leading-4 text-gray-600 dark:text-white/25">
                      {option.description}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* FOOTER */}

        <Text className="mt-5 text-center text-[9px] leading-4 text-gray-600 dark:text-white/20">
          Each TRBC feature has its own dedicated page and
          spending flow.
        </Text>
      </View>
    </View>
  );
}