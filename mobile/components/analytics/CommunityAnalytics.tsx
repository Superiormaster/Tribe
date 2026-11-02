import React from "react";
import {
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  Users,
  FileText,
  Activity,
  TrendingUp,
  ChevronRight,
} from "lucide-react-native";

import type {
  CommunityAnalytics as CommunityAnalyticsData,
} from "@/hooks/analytics/types";

import GrowthBadge from "./GrowthBadge";

interface CommunityAnalyticsProps {
  communities: CommunityAnalyticsData[];
  onSelect?: (
    community: CommunityAnalyticsData
  ) => void;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export default function CommunityAnalytics({
  communities,
  onSelect,
}: CommunityAnalyticsProps) {
  return (
    <View
      className="
        rounded-3xl
        border
        border-indigo-300
        bg-gray-200
        p-6
        dark:border-white/10
        dark:bg-gray-900/70
      "
    >
      {/* Header */}

      <View className="mb-6 flex-row items-center justify-between">
        <View className="flex-1">
          <Text
            className="
              text-xl
              font-bold
              text-gray-900
              dark:text-white
            "
          >
            Community Analytics
          </Text>

          <Text
            className="
              mt-1
              text-sm
              text-gray-500
              dark:text-gray-400
            "
          >
            Track the performance of your communities.
          </Text>
        </View>

        <TrendingUp
          size={22}
          color="#4f46e5"
        />
      </View>

      {/* Communities */}

      <View className="gap-4">
        {communities.map((community) => (
          <Pressable
            key={community.id}
            onPress={() =>
              onSelect?.(community)
            }
            className="
              w-full
              rounded-2xl
              border
              border-gray-700/15
              bg-gray-300
              p-5
              active:border-indigo-500/30
              dark:border-white/10
              dark:bg-white/[0.03]
            "
          >
            <View className="flex-row items-start justify-between">

              {/* Main content */}

              <View className="min-w-0 flex-1">

                {/* Community identity */}

                <View className="flex-row items-center gap-3">

                  <View
                    className="
                      h-12
                      w-12
                      shrink-0
                      overflow-hidden
                      rounded-xl
                      border
                      border-gray-700/15
                      bg-indigo-500/10
                      dark:border-white/10
                    "
                  >
                    {community.cover ? (
                      <Image
                        source={{
                          uri: community.cover,
                        }}
                        resizeMode="cover"
                        className="h-full w-full"
                      />
                    ) : (
                      <View className="h-full w-full items-center justify-center">
                        <Users
                          size={22}
                          color="#4f46e5"
                        />
                      </View>
                    )}
                  </View>

                  <View className="min-w-0 flex-1">
                    <Text
                      numberOfLines={1}
                      className="
                        font-semibold
                        text-gray-900
                        dark:text-white
                      "
                    >
                      {community.name}
                    </Text>

                    <Text
                      className="
                        text-sm
                        text-gray-500
                        dark:text-gray-400
                      "
                    >
                      {formatNumber(
                        community.members
                      )}{" "}
                      members
                    </Text>
                  </View>

                </View>

                {/* Metrics */}

                <View className="mt-5 flex-row">

                  {/* Active */}

                  <View className="flex-1">
                    <View className="flex-row items-center gap-2">
                      <Users
                        size={15}
                        color="#9ca3af"
                      />

                      <Text
                        className="
                          text-xs
                          text-gray-500
                          dark:text-gray-400
                        "
                      >
                        Active
                      </Text>
                    </View>

                    <Text
                      className="
                        mt-2
                        text-lg
                        font-semibold
                        text-gray-900
                        dark:text-white
                      "
                    >
                      {formatNumber(
                        community.activeMembers
                      )}
                    </Text>
                  </View>

                  {/* Posts */}

                  <View className="flex-1">
                    <View className="flex-row items-center gap-2">
                      <FileText
                        size={15}
                        color="#9ca3af"
                      />

                      <Text
                        className="
                          text-xs
                          text-gray-500
                          dark:text-gray-400
                        "
                      >
                        Posts
                      </Text>
                    </View>

                    <Text
                      className="
                        mt-2
                        text-lg
                        font-semibold
                        text-gray-900
                        dark:text-white
                      "
                    >
                      {formatNumber(
                        community.posts
                      )}
                    </Text>
                  </View>

                  {/* Engagement */}

                  <View className="flex-1">
                    <View className="flex-row items-center gap-2">
                      <Activity
                        size={15}
                        color="#9ca3af"
                      />

                      <Text
                        className="
                          text-xs
                          text-gray-500
                          dark:text-gray-400
                        "
                      >
                        Engagement
                      </Text>
                    </View>

                    <Text
                      className="
                        mt-2
                        text-lg
                        font-semibold
                        text-gray-900
                        dark:text-white
                      "
                    >
                      {community.engagement.toFixed(
                        1
                      )}
                      %
                    </Text>

                    <Text
                      className="
                        text-xs
                        text-gray-500
                        dark:text-gray-400
                      "
                    >
                      {formatNumber(
                        community.engagementCount
                      )}{" "}
                      interactions
                    </Text>
                  </View>

                </View>
              </View>

              {/* Right side */}

              <View className="ml-4 items-end">
                <GrowthBadge
                  value={community.engagement}
                  size="sm"
                />

                <ChevronRight
                  size={18}
                  color="#9ca3af"
                  style={{
                    marginTop: 32,
                  }}
                />
              </View>

            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}