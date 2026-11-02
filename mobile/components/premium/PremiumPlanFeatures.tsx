import React from "react";
import { Text, View } from "react-native";
import { Check } from "lucide-react-native";

interface PremiumPlanFeaturesProps {
  features?: string[] | null;
  title?: string;
  emptyMessage?: string;
  className?: string;
}

export default function PremiumPlanFeatures({
  features = [],
  title = "What's included",
  emptyMessage = "Plan features will be announced soon.",
  className = "",
}: PremiumPlanFeaturesProps) {
  const items = Array.isArray(features)
    ? features.filter(
        (feature): feature is string =>
          typeof feature === "string" && feature.trim().length > 0
      )
    : [];

  return (
    <View
      className={`
        rounded-2xl border border-gray-200 bg-white p-5
        dark:border-gray-800 dark:bg-gray-900
        ${className}
      `}
    >
      <Text className="text-base font-bold text-gray-900 dark:text-white">
        {title}
      </Text>

      {items.length === 0 ? (
        <Text className="mt-3 text-sm leading-6 text-gray-500 dark:text-gray-400">
          {emptyMessage}
        </Text>
      ) : (
        <View className="mt-4 gap-3">
          {items.map((feature, index) => (
            <View
              key={`${feature}-${index}`}
              className="flex-row items-start gap-3"
            >
              <View className="mt-0.5 h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900/50">
                <Check
                  size={13}
                  color="#4f46e5"
                  strokeWidth={2.5}
                />
              </View>

              <Text className="flex-1 text-sm leading-6 text-gray-700 dark:text-gray-300">
                {feature}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}