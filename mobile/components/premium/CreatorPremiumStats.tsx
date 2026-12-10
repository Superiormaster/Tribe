import React from "react";
import { Text, View } from "react-native";

interface CreatorPremiumStatsProps {
  totalPremiums: number;
  publishedPremiums: number;
  totalSales: number;
  totalRevenue: string | number;
  totalTRBCRevenue?: string | number;
  currency?: string;
  loading?: boolean;
}

interface StatItemProps {
  label: string;
  value: string | number;
}

function StatItem({ label, value }: StatItemProps) {
  return (
    <View className="flex-1 min-w-[45%] rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-800">
      <Text className="text-xs font-medium text-gray-500 dark:text-gray-400">
        {label}
      </Text>

      <Text className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
        {value}
      </Text>
    </View>
  );
}

export default function CreatorPremiumStats({
  totalPremiums,
  publishedPremiums,
  totalSales,
  totalRevenue,
  totalTRBCRevenue = "0",
  currency = "",
  loading = false,
}: CreatorPremiumStatsProps) {
  if (loading) {
    return (
      <View className="flex-row flex-wrap gap-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <View
            key={index}
            className="h-24 flex-1 min-w-[45%] rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-800"
          />
        ))}
      </View>
    );
  }

  const formattedRevenue =
    typeof totalRevenue === "number"
      ? totalRevenue.toLocaleString()
      : Number(totalRevenue || 0).toLocaleString();

  const formattedTRBCRevenue =
    Number(totalTRBCRevenue || 0).toLocaleString(
      undefined,
      {
        maximumFractionDigits: 8,
      }
    );
  
  return (
    <View className="flex-row flex-wrap gap-3">
      <StatItem label="Premiums" value={totalPremiums} />

      <StatItem label="Published" value={publishedPremiums} />

      <StatItem label="Sales" value={totalSales} />

      <StatItem
        label="Revenue"
        value={`${currency ? `${currency} ` : ""}${formattedRevenue}`}
      />
      <StatItem
        label="TRBC Earned"
        value={`${formattedTRBCRevenue} TRBC`}
      />
    </View>
  );
}