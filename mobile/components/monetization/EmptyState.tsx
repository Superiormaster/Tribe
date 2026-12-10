import type { ReactNode } from "react";

import {
  BarChart3,
  Inbox,
  Plus,
  Wallet,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";

type EmptyStateVariant =
  | "default"
  | "earnings"
  | "transactions"
  | "content"
  | "insights"
  | "wallet";

interface EmptyStateProps {
  variant?: EmptyStateVariant;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  icon?: ReactNode;
  compact?: boolean;
  className?: string;
}

const VARIANTS: Record<
  EmptyStateVariant,
  {
    icon: typeof Inbox;
    title: string;
    description: string;
    actionLabel?: string;
  }
> = {
  default: {
    icon: Inbox,
    title: "Nothing here yet",
    description:
      "There is no data to display right now. Check back later.",
  },

  earnings: {
    icon: Wallet,
    title: "No earnings yet",
    description:
      "Start creating and engaging with your Tribe audience to begin earning.",
    actionLabel: "Create content",
  },

  transactions: {
    icon: Inbox,
    title: "No transactions yet",
    description:
      "Your earnings and payouts will appear here once you start making money on Tribe.",
  },

  content: {
    icon: BarChart3,
    title: "No monetized content yet",
    description:
      "Create posts, reels, or videos to start generating monetization data.",
    actionLabel: "Create content",
  },

  insights: {
    icon: BarChart3,
    title: "Not enough data yet",
    description:
      "Keep creating and growing your audience. Your monetization insights will appear here.",
  },

  wallet: {
    icon: Wallet,
    title: "Your wallet is empty",
    description:
      "Your available earnings will appear here once you start generating revenue.",
  },
};

export default function EmptyState({
  variant = "default",
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
  icon,
  compact = false,
  className = "",
}: EmptyStateProps) {
  const config = VARIANTS[variant];

  const Icon = config.icon;

  const finalTitle = title ?? config.title;
  const finalDescription =
    description ?? config.description;
  const finalActionLabel =
    actionLabel ?? config.actionLabel;

  const iconSize = compact ? 20 : 24;

  return (
    <View
      className={[
        "w-full flex-col items-center justify-center",
        "rounded-2xl border border-gray-200 dark:border-white/[0.07]",
        "bg-white dark:bg-[#121212]",
        "text-center",
        compact ? "px-5 py-8" : "px-6 py-12",
        className,
      ].join(" ")}
    >
      {/* Icon */}
      <View
        className={[
          "items-center justify-center rounded-2xl",
          "bg-yellow-50 dark:bg-[#FFD84D]/10",
          compact ? "h-12 w-12" : "h-14 w-14",
        ].join(" ")}
      >
        {icon ?? (
          <Icon
            size={iconSize}
            color="#CA8A04"
          />
        )}
      </View>

      {/* Title */}
      <Text
        className={[
          "text-center font-semibold text-gray-800 dark:text-white",
          compact
            ? "mt-4 text-sm"
            : "mt-5 text-base",
        ].join(" ")}
      >
        {finalTitle}
      </Text>

      {/* Description */}
      <Text
        className={[
          "max-w-md text-center leading-6 text-gray-500 dark:text-white/40",
          compact
            ? "mt-1.5 text-xs"
            : "mt-2 text-sm",
        ].join(" ")}
      >
        {finalDescription}
      </Text>

      {/* Action */}
      {finalActionLabel && (
        <>
          {actionHref ? (
            <AppLink
              href={actionHref}
              className="mt-5"
            >
              <View className="h-10 flex-row items-center justify-center gap-2 rounded-xl bg-yellow-500 px-4 dark:bg-[#FFD84D]">
                <Plus
                  size={16}
                  color="#000000"
                />

                <Text className="text-sm font-semibold text-black">
                  {finalActionLabel}
                </Text>
              </View>
            </AppLink>
          ) : onAction ? (
            <Pressable
              onPress={onAction}
              className="mt-5 h-10 flex-row items-center justify-center gap-2 rounded-xl bg-yellow-500 px-4 active:bg-yellow-400 dark:bg-[#FFD84D] dark:active:bg-[#FFE066]"
            >
              <Plus
                size={16}
                color="#000000"
              />

              <Text className="text-sm font-semibold text-black">
                {finalActionLabel}
              </Text>
            </Pressable>
          ) : null}
        </>
      )}
    </View>
  );
}