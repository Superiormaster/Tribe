import React from "react";

import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  Wallet,
  RefreshCw,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

interface AnalyticsHeaderProps {
  title?: string;
  subtitle?: string;
  loading?: boolean;
  onRefresh?: () => void;
}

export default function AnalyticsHeader({
  title = "Dashboard",
  subtitle = "Track your content performance and audience growth.",
  loading = false,
  onRefresh,
}: AnalyticsHeaderProps) {
  const { push } = useNavigation();

  return (
    <View
      className="
        z-20
        rounded-3xl
        border
        border-indigo-500
        bg-gray-300
        dark:border-white/10
        dark:bg-gray-900/70
      "
    >
      <View className="flex-row flex-wrap items-center justify-between gap-4 p-5">

        {/* Title */}

        <View className="min-w-0 flex-1">
          <Text
            className="
              text-2xl
              font-bold
              text-gray-900
              dark:text-white
            "
          >
            {title}
          </Text>

          <Text
            className="
              mt-1
              text-sm
              text-gray-600
              dark:text-gray-400
            "
          >
            {subtitle}
          </Text>
        </View>

        {/* Actions */}

        <View className="flex-row items-center gap-3">

          {/* Refresh */}

          <Pressable
            onPress={onRefresh}
            disabled={loading}
            className={`
              h-11
              flex-row
              items-center
              justify-center
              gap-2
              rounded-2xl
              border
              border-indigo-700/15
              bg-white/5
              px-4
              dark:border-white/10
              ${
                loading
                  ? "opacity-60"
                  : "active:bg-white/10"
              }
            `}
          >
            {loading ? (
              <ActivityIndicator
                size="small"
                color="#4f46e5"
              />
            ) : (
              <RefreshCw
                size={18}
                color="#4f46e5"
              />
            )}

            <Text
              className="
                text-sm
                font-medium
                text-gray-900
                dark:text-white
              "
            >
              Refresh
            </Text>
          </Pressable>

          {/* Wallet */}

          <Pressable
            onPress={() =>
              push("/main/monetization")
            }
            className="
              h-11
              flex-row
              items-center
              justify-center
              gap-2
              rounded-2xl
              border
              border-indigo-700/15
              bg-white/5
              px-4
              active:bg-white/10
              dark:border-white/10
            "
          >
            <Wallet
              size={20}
              color="#4f46e5"
            />

            <Text
              className="
                text-sm
                font-medium
                text-gray-900
                dark:text-white
              "
            >
              Wallet
            </Text>
          </Pressable>

        </View>
      </View>
    </View>
  );
}