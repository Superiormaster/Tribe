import {
  ArrowUpRight,
  Eye,
  Heart,
  MessageCircle,
  Play,
  Share2,
  TrendingUp,
} from "lucide-react-native";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

import type { MonetizedContent } from "@/utils/monetization/types/monetization";

import { Image, Pressable, Text, View } from "react-native";

interface TopContentCardProps {
  content: MonetizedContent;
  rank?: number;
  onClick?: (content: MonetizedContent) => void;
  className?: string;
}

function formatNumber(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return "0";
  }

  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(
      value >= 10_000_000 ? 0 : 1
    )}M`;
  }

  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(
      value >= 10_000 ? 0 : 1
    )}K`;
  }

  return value.toLocaleString();
}

function formatDate(date?: string | null) {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function getContentTypeLabel(
  type?: string | null
) {
  switch (type) {
    case "reel":
      return "Reel";

    case "video":
      return "Video";

    case "post":
      return "Post";

    case "image":
      return "Photo";

    default:
      return "Content";
  }
}

export default function TopContentCard({
  content,
  rank,
  onClick,
  className = "",
}: TopContentCardProps) {
  const thumbnail =
    content.thumbnailUrl ?? null;

  const contentType = getContentTypeLabel(
    content.type
  );

  const isVideo =
    content.type === "reel" ||
    content.type === "video";

  const engagement =
    Number(content.likes ?? 0) +
    Number(content.comments ?? 0) +
    Number(content.shares ?? 0);

  const handleClick = () => {
    onClick?.(content);
  };

  return (
    <Pressable
      onPress={
        onClick
          ? handleClick
          : undefined
      }
      disabled={!onClick}
      className={[
        "relative overflow-hidden",
        "rounded-2xl border border-white/[0.08]",
        "bg-[#121212]",
        onClick ? "active:bg-[#161616]" : "",
        className,
      ].join(" ")}
      accessibilityRole={
        onClick ? "button" : undefined
      }
    >
      {/* Thumbnail */}
      <View className="relative aspect-[16/9] overflow-hidden bg-[#0D0D0D]">
        {thumbnail ? (
          <Image
            source={{ uri: thumbnail }}
            accessibilityLabel={
              content.title ??
              "Monetized content"
            }
            className="h-full w-full"
            resizeMode="cover"
          />
        ) : (
          <View className="h-full w-full items-center justify-center bg-white/[0.03]">
            <TrendingUp
              size={32}
              color="rgba(255,255,255,0.15)"
            />
          </View>
        )}

        {/* Dark overlay */}
        <View className="absolute inset-0 bg-black/30" />

        {/* Bottom dark gradient approximation */}
        <View className="absolute inset-x-0 bottom-0 h-1/2 bg-black/30" />

        {/* Rank */}
        {rank !== undefined && (
          <View className="absolute left-3 top-3 min-h-8 min-w-8 items-center justify-center rounded-lg bg-black/60 px-2">
            <Text className="text-xs font-bold text-white">
              #{rank}
            </Text>
          </View>
        )}

        {/* Content type */}
        <View className="absolute right-3 top-3 rounded-lg bg-black/60 px-2.5 py-1.5">
          <Text className="text-[10px] font-semibold text-white">
            {contentType}
          </Text>
        </View>

        {/* Video indicator */}
        {isVideo && (
          <View className="absolute bottom-3 left-3 h-8 w-8 items-center justify-center rounded-full bg-[#FFD84D] shadow-lg">
            <Play
              size={14}
              color="#000000"
              fill="#000000"
              style={{
                marginLeft: 1,
              }}
            />
          </View>
        )}

        {/* Revenue on thumbnail */}
        <View className="absolute bottom-3 right-3 rounded-lg bg-black/70 px-2.5 py-1.5">
          <Text className="text-xs font-bold text-[#FFD84D]">
            {formatCurrency(
              content.revenue,
              content.currency
            )}
          </Text>
        </View>
      </View>

      {/* Body */}
      <View className="p-4">
        {/* Title */}
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={2}
              className="text-sm font-semibold leading-5 text-white"
            >
              {content.title ||
                "Untitled content"}
            </Text>

            {content.createdAt && (
              <Text className="mt-1 text-xs text-white/30">
                {formatDate(
                  content.createdAt
                )}
              </Text>
            )}
          </View>

          <ArrowUpRight
            size={16}
            color="rgba(255,255,255,0.2)"
            style={{
              marginTop: 2,
            }}
          />
        </View>

        {/* Stats */}
        <View className="mt-4 flex-row gap-2">
          <Stat
            icon={
              <Eye
                size={14}
                color="rgba(255,255,255,0.3)"
              />
            }
            value={formatNumber(
              content.views
            )}
            label="Views"
          />

          <Stat
            icon={
              <Heart
                size={14}
                color="rgba(255,255,255,0.3)"
              />
            }
            value={formatNumber(
              content.likes
            )}
            label="Likes"
          />

          <Stat
            icon={
              <MessageCircle
                size={14}
                color="rgba(255,255,255,0.3)"
              />
            }
            value={formatNumber(
              content.comments
            )}
            label="Comments"
          />

          <Stat
            icon={
              <Share2
                size={14}
                color="rgba(255,255,255,0.3)"
              />
            }
            value={formatNumber(
              content.shares
            )}
            label="Shares"
          />
        </View>

        {/* Footer */}
        <View className="mt-4 flex-row items-center justify-between border-t border-white/[0.06] pt-3">
          <View>
            <Text className="text-[10px] uppercase tracking-wide text-white/25">
              Engagement
            </Text>

            <Text className="mt-0.5 text-xs font-semibold text-white/70">
              {formatNumber(engagement)}
            </Text>
          </View>

          <View className="items-end">
            <Text className="text-[10px] uppercase tracking-wide text-white/25">
              Earned
            </Text>

            <Text className="mt-0.5 text-xs font-semibold text-[#FFD84D]">
              {formatCurrency(
                content.revenue,
                content.currency
              )}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

interface StatProps {
  icon: React.ReactNode;
  value: string;
  label: string;
}

function Stat({
  icon,
  value,
  label,
}: StatProps) {
  return (
    <View className="min-w-0 flex-1">
      <View className="flex-row items-center gap-1">
        {icon}

        <Text
          numberOfLines={1}
          className="flex-1 text-[10px] text-white/30"
        >
          {label}
        </Text>
      </View>

      <Text
        numberOfLines={1}
        className="mt-1 text-xs font-semibold text-white/75"
      >
        {value}
      </Text>
    </View>
  );
}