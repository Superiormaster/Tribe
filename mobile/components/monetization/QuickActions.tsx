import {
  ArrowUpRight,
  BarChart3,
  Crown,
  Megaphone,
  Settings,
  Sparkles,
  Wallet,
} from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { useNavigation } from "@/utils/useNavigation";

import type { QuickAction } from "@/utils/monetization/constants/monetization";

interface QuickActionsProps {
  onAction?: (action: QuickAction) => void;
  disabled?: boolean;
  hasPremium?: boolean;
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
    href: "/main/monetization/premium",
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
];

export default function QuickActions({
  onAction,
  disabled = false,
  hasPremium = false,
}: QuickActionsProps) {
  const navigation = useNavigation();

  const handleAction = (action: QuickAction) => {
    if (disabled) return;

    onAction?.(action);
  };
  
  const visibleActions = ACTIONS.filter((action) => {
    if (action.key === "premium" && !hasPremium) {
      return false;
    }

    return true;
  });

  const handleNavigation = (
    action: ActionItem
  ) => {
    if (disabled) return;

    handleAction(action.key);

    if (action.href) {
      navigation.push(action.href);
    }
  };

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="min-w-0 flex-1">
          <Text className="text-base font-semibold text-white">
            Quick actions
          </Text>

          <Text className="mt-1 text-sm text-white/40">
            Manage your Tribe monetization
          </Text>
        </View>

        <ArrowUpRight
          size={16}
          color="rgba(255,255,255,0.3)"
        />
      </View>

      {/* Actions */}
      <View className="flex-row flex-wrap gap-3">
        {visibleActions.map((action) => {
          const Icon = action.icon;

          /*
           * Withdraw is handled by the parent because it normally
           * opens a withdrawal modal rather than navigating.
           */
          if (action.key === "withdraw") {
            return (
              <View
                key={action.key}
                className="w-full"
              >
                <Pressable
                  disabled={disabled}
                  onPress={() =>
                    handleAction(action.key)
                  }
                  className={[
                    "min-h-[88px] w-full flex-row items-center gap-4",
                    "rounded-2xl border border-white/[0.08]",
                    "bg-[#121212] p-4",
                    disabled
                      ? "opacity-50"
                      : "active:border-[#FFD84D]/30 active:bg-[#1A1A1A]",
                  ].join(" ")}
                >
                  {/* Icon */}
                  <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFD84D]/10">
                    <Icon
                      size={20}
                      color="#FFD84D"
                    />
                  </View>

                  {/* Text */}
                  <View className="min-w-0 flex-1">
                    <Text className="text-sm font-semibold text-white">
                      {action.label}
                    </Text>

                    <Text
                      numberOfLines={1}
                      className="mt-1 text-xs text-white/40"
                    >
                      {action.description}
                    </Text>
                  </View>

                  {/* Arrow */}
                  <ArrowUpRight
                    size={16}
                    color="rgba(255,255,255,0.2)"
                  />
                </Pressable>
              </View>
            );
          }

          /*
           * Navigation actions.
           */
          return (
            <View
              key={action.key}
              className="w-full sm:w-[48%] xl:w-[31.5%]"
            >
              <Pressable
                disabled={disabled}
                onPress={() =>
                  handleNavigation(action)
                }
                className={[
                  "min-h-[88px] w-full flex-row items-center gap-4",
                  "rounded-2xl border border-white/[0.08]",
                  "bg-[#121212] p-4",
                  disabled
                    ? "opacity-50"
                    : "active:border-[#FFD84D]/30 active:bg-[#1A1A1A]",
                ].join(" ")}
              >
                {/* Icon */}
                <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFD84D]/10">
                  <Icon
                    size={20}
                    color="#FFD84D"
                  />
                </View>

                {/* Text */}
                <View className="min-w-0 flex-1">
                  <Text className="text-sm font-semibold text-white">
                    {action.label}
                  </Text>

                  <Text
                    numberOfLines={1}
                    className="mt-1 text-xs text-white/40"
                  >
                    {action.description}
                  </Text>
                </View>

                {/* Arrow */}
                <ArrowUpRight
                  size={16}
                  color="rgba(255,255,255,0.2)"
                />
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}