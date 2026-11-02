import React from "react";
import {
Text,
View,
} from "react-native";

interface CreatorPremiumStatsProps {
totalPremiums: number;
publishedPremiums: number;
totalSales: number;
totalRevenue: string | number;
currency?: string;
loading?: boolean;
}

interface StatItemProps {
label: string;
value: string | number;
}

function StatItem({
label,
value,
}: StatItemProps) {
return (
<View className="flex-1 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
<Text className="text-xs font-medium text-gray-500 dark:text-gray-400">
{label}
</Text>

  <Text className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
    {value}
  </Text>
</View>

);
}

function LoadingStat() {
return (
<View className="h-24 flex-1 rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900" />
);
}

export default function CreatorPremiumStats({
totalPremiums,
publishedPremiums,
totalSales,
totalRevenue,
currency = "",
loading = false,
}: CreatorPremiumStatsProps) {
if (loading) {
return (
<View className="flex-row flex-wrap gap-3">
<View className="w-[48%]">
<LoadingStat />
</View>

    <View className="w-[48%]">
      <LoadingStat />
    </View>

    <View className="w-[48%]">
      <LoadingStat />
    </View>

    <View className="w-[48%]">
      <LoadingStat />
    </View>
  </View>
);

}

const formattedRevenue = Number(
totalRevenue || 0
).toLocaleString();

const revenue = currency
? "${currency} ${formattedRevenue}"
: formattedRevenue;

return (
<View className="flex-row flex-wrap gap-3">
<View className="w-[48%]">
<StatItem
label="Premiums"
value={totalPremiums}
/>
</View>

  <View className="w-[48%]">
    <StatItem
      label="Published"
      value={publishedPremiums}
    />
  </View>

  <View className="w-[48%]">
    <StatItem
      label="Sales"
      value={totalSales}
    />
  </View>

  <View className="w-[48%]">
    <StatItem
      label="Revenue"
      value={revenue}
    />
  </View>
</View>

);
}