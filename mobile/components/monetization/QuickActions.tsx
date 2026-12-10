import {
  ArrowUpRight,
  BarChart3,
  Crown,
  History,
  Megaphone,
  Settings,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";

import type { QuickAction } from "@/utils/monetization/constants/monetization";

interface QuickActionsProps {
  onAction?: (action: QuickAction) => void;
  disabled?: boolean;
  hasPremium?: boolean;
  isMonetized?: boolean;
}

interface ActionItem {
  key: QuickAction;
  label: string;
  description: string;
  href?: string;
  icon: React.ComponentType<{
    size?: number;
    color?: string;
  }>;
}

const SUPERIOR_MASTER_URL =
  process.env.EXPO_PUBLIC_SUPERIOR_MASTER_URL;

const ACTIONS: ActionItem[] = [
  {
    key: "withdraw",
    label: "Withdraw",
    description: "Transfer your available earnings",
    icon: Wallet,
  },
  {
    key: "withdrawals",
    label: "Withdrawals",
    description: "View your withdrawals request",
    href: "/main/monetization/withdrawals",
    icon: History,
  },
  {
    key: "analytics",
    label: "Analytics",
    description: "View your creator performance",
    href: "/main/monetization/analytics",
    icon: BarChart3,
  },
  {
    key: "premium",
    label: "Create Premium",
    description: "Offer exclusive content",
    href: "/main/premium/creator/create",
    icon: Crown,
  },
  {
    key: "ads",
    label: "Manage Ads",
    description: "Create and manage your campaigns",
    href: `${SUPERIOR_MASTER_URL}/advertise/tribe`,
    icon: Megaphone,
  },
  {
    key: "boost",
    label: "Boost Content",
    description: "Reach more people on Tribe",
    href: "/main/monetization/boost",
    icon: Sparkles,
  },
  {
    key: "settings",
    label: "Creator Settings",
    description: "Manage monetization preferences",
    href: "/main/monetization/settings",
    icon: Settings,
  },
  {
    key: "progress",
    label: "Monetization Progress",
    description: "Track your creator level and eligibility",
    href: "/main/monetization/progress",
    icon: TrendingUp,
  },
];

function ActionCard({
  action,
  disabled,
}: {
  action: ActionItem;
  disabled: boolean;
}) {
  const Icon = action.icon;

  return (
    <View
      className={[
        "min-h-[88px] flex-row items-center gap-4 rounded-2xl border p-4",
        "border-gray-200 bg-white",
        "dark:border-white/[0.08] dark:bg-[#121212]",
        disabled ? "opacity-50" : "",
      ].join(" ")}
    >
      <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-yellow-600/10 dark:bg-[#FFD84D]/10">
        <Icon
          size={20}
          color="#CA8A04"
        />
      </View>

      <View className="min-w-0 flex-1">
        <Text className="text-sm font-semibold text-gray-800 dark:text-white">
          {action.label}
        </Text>

        <Text
          numberOfLines={1}
          className="mt-1 text-xs text-gray-500 dark:text-white/40"
        >
          {action.description}
        </Text>
      </View>

      <ArrowUpRight
        size={17}
        color="#9CA3AF"
      />
    </View>
  );
}

export default function QuickActions({
  onAction,
  disabled = false,
  hasPremium = false,
  isMonetized = false,
}: QuickActionsProps) {
  const handleAction = (action: QuickAction) => {
    if (disabled) return;

    onAction?.(action);
  };

  const visibleActions = ACTIONS.filter((action) => {
    if (action.key === "premium" && !hasPremium) {
      return false;
    }

    if (action.key === "settings" && !isMonetized) {
      return false;
    }

    return true;
  });

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View>
          <Text className="text-base font-semibold text-gray-800 dark:text-white">
            Quick actions
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-white/40">
            Manage your Tribe monetization
          </Text>
        </View>

        <ArrowUpRight
          size={17}
          color="#9CA3AF"
        />
      </View>

      {/* Actions */}
      <View className="flex-row flex-wrap gap-3">
        {visibleActions.map((action) => {
          if (action.key === "withdraw") {
            return (
              <View
                key={action.key}
                className="w-full"
              >
                <Pressable
                  onPress={() => handleAction(action.key)}
                  disabled={disabled}
                  accessibilityRole="button"
                  accessibilityLabel={action.label}
                  accessibilityState={{ disabled }}
                >
                  <ActionCard
                    action={action}
                    disabled={disabled}
                  />
                </Pressable>
              </View>
            );
          }

          if (action.href) {
            return (
              <View
                key={action.key}
                className="w-full"
              >
                <AppLink
                  href={action.href}
                  onPress={() => handleAction(action.key)}
                  disabled={disabled}
                >
                  <ActionCard
                    action={action}
                    disabled={disabled}
                  />
                </AppLink>
              </View>
            );
          }

          return (
            <View
              key={action.key}
              className="w-full"
            >
              <Pressable
                onPress={() => handleAction(action.key)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={action.label}
                accessibilityState={{ disabled }}
              >
                <ActionCard
                  action={action}
                  disabled={disabled}
                />
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}