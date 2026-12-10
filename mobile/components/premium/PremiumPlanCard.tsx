import React from "react";
import { Text, View } from "react-native";

import type { PremiumPlan } from "@/lib/premium/types";
import PremiumPlanFeatures from "./PremiumPlanFeatures";
import PremiumSubscribeButton from "./PremiumSubscribeButton";

interface PremiumPlanCardProps {
  plan: PremiumPlan;
  onSubscribe: (planId: number) => void;
  loading?: boolean;
  disabled?: boolean;
  hasPremium?: boolean;
  highlighted?: boolean;
  className?: string;
}

export default function PremiumPlanCard({
  plan,
  onSubscribe,
  loading = false,
  disabled = false,
  hasPremium = false,
  highlighted = false,
  className = "",
}: PremiumPlanCardProps) {
  const formattedPrice = (() => {
    const amount = Number(plan.price);

    if (!Number.isFinite(amount)) {
      return `${plan.currency} ${plan.price}`;
    }

    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: plan.currency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${plan.currency} ${amount.toLocaleString()}`;
    }
  })();

  const billingLabel =
    plan.billing_period === "yearly" ? "per year" : "per month";

  return (
    <View
      className={[
        "relative flex-1 flex-col rounded-2xl border p-5",
        "bg-white dark:bg-gray-900",
        highlighted
          ? "border-indigo-500"
          : "border-gray-200 dark:border-gray-700",
        className,
      ].join(" ")}
    >
      {highlighted ? (
        <View className="absolute right-4 top-4 rounded-full bg-indigo-100 px-3 py-1 dark:bg-indigo-900/50">
          <Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            Recommended
          </Text>
        </View>
      ) : null}

      <View className="mb-5">
        <Text
          className={`text-xl font-bold text-gray-900 dark:text-white ${
            highlighted ? "pr-24" : ""
          }`}
        >
          {plan.name}
        </Text>

        {plan.description ? (
          <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
            {plan.description}
          </Text>
        ) : null}
      </View>

      <View className="mb-6">
        <Text className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          {formattedPrice}
        </Text>

        <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {billingLabel}
        </Text>
      </View>

      <View className="mb-6 flex-1">
        <PremiumPlanFeatures
          features={plan.features}
          title="What's included"
        />
      </View>

      <PremiumSubscribeButton
        onClick={() => onSubscribe(plan.id)}
        loading={loading}
        disabled={disabled}
        hasPremium={hasPremium}
        className="w-full"
      />
    </View>
  );
}