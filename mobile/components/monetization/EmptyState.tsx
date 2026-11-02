import type { ReactNode } from "react";
import {
  BarChart3,
  Inbox,
  Plus,
  Wallet,
} from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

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

  const handleAction = () => {
    if (onAction) {
      onAction();
      return;
    }

    /*
     * actionHref is kept for API compatibility.
     * Navigation should be handled by the parent through
     * onAction in React Native.
     */
    if (actionHref) {
      // Intentionally no web navigation here.
      // Pass navigation logic through onAction.
    }
  };

  return (
    <View
      className={[
        "w-full items-center justify-center rounded-2xl",
        "border border-white/[0.07]",
        "bg-[#121212]",
        compact ? "px-5 py-8" : "px-6 py-12",
        className,
      ].join(" ")}
    >
      {/* Icon */}
      <View
        className={[
          "items-center justify-center rounded-2xl",
          "bg-[#FFD84D]/10",
          compact ? "h-12 w-12" : "h-14 w-14",
        ].join(" ")}
      >
        {icon ?? (
          <Icon
            size={compact ? 20 : 24}
            color="#FFD84D"
          />
        )}
      </View>

      {/* Title */}
      <Text
        className={[
          "font-semibold text-center text-white",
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
          "max-w-md text-center leading-6 text-white/40",
          compact
            ? "mt-1.5 text-xs"
            : "mt-2 text-sm",
        ].join(" ")}
      >
        {finalDescription}
      </Text>

      {/* Action */}
      {finalActionLabel &&
        (onAction || actionHref) && (
          <Pressable
            onPress={handleAction}
            className="mt-5 h-10 flex-row items-center justify-center gap-2 rounded-xl bg-[#FFD84D] px-4 active:bg-[#FFE066]"
          >
            <Plus
              size={16}
              color="#000000"
            />

            <Text className="text-sm font-semibold text-black">
              {finalActionLabel}
            </Text>
          </Pressable>
        )}
    </View>
  );
}