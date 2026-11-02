import React from "react";
import {
  Pressable,
  Text,
  View,
} from "react-native";

import {
  LayoutDashboard,
  FileText,
  Users,
  UsersRound,
} from "lucide-react-native";

import { ANALYTICS_TABS } from "@/hooks/analytics/constants";
import { AnalyticsTab } from "@/hooks/analytics/types";

interface AnalyticsTabsProps {
  value: AnalyticsTab;
  onChange: (tab: AnalyticsTab) => void;
}

const icons: Record<
  AnalyticsTab,
  React.ReactNode
> = {
  overview: (
    <LayoutDashboard
      size={18}
      color="#4f46e5"
    />
  ),
  content: (
    <FileText
      size={18}
      color="#4f46e5"
    />
  ),
  audience: (
    <Users
      size={18}
      color="#4f46e5"
    />
  ),
  communities: (
    <UsersRound
      size={18}
      color="#4f46e5"
    />
  ),
};

const labels: Record<
  AnalyticsTab,
  string
> = {
  overview: "Overview",
  content: "Content",
  audience: "Audience",
  communities: "Communities",
};

export default function AnalyticsTabs({
  value,
  onChange,
}: AnalyticsTabsProps) {
  return (
    <View
      className="
        rounded-3xl
        border
        border-indigo-300
        bg-gray-200
        p-2
        dark:border-white/10
        dark:bg-gray-900/70
      "
    >
      <View className="flex-row flex-wrap gap-2">
        {ANALYTICS_TABS.map((tab) => {
          const active = value === tab;

          return (
            <Pressable
              key={tab}
              onPress={() => onChange(tab)}
              className={`
                min-h-[48px]
                flex-1
                flex-row
                items-center
                justify-center
                gap-2
                rounded-2xl
                px-3
                py-3
                ${
                  active
                    ? "bg-gray-300 dark:bg-gray-800"
                    : "active:bg-gray-300/60 dark:active:bg-white/5"
                }
              `}
            >
              {icons[tab]}

              <Text
                className={`
                  text-sm
                  font-semibold
                  ${
                    active
                      ? "text-gray-900 dark:text-white"
                      : "text-gray-500 dark:text-gray-400"
                  }
                `}
              >
                {labels[tab]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}