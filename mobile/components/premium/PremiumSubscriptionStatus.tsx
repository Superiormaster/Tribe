import React from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import type { PremiumSubscription } from "@/lib/premium/types";

interface PremiumSubscriptionStatusProps {
  subscription: PremiumSubscription | null;
  hasPremium?: boolean;
  loading?: boolean;
  cancelling?: boolean;
  onCancel?: () => void | Promise<void>;
  className?: string;
}

function formatDate(value?: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function getStatusLabel(status: string): string {
  switch (status) {
    case "active":
      return "Active";
    case "cancelled":
      return "Cancelled";
    case "expired":
      return "Expired";
    case "past_due":
      return "Payment overdue";
    default:
      return status.replaceAll("_", " ");
  }
}

function getStatusClasses(status: string): string {
  switch (status) {
    case "active":
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300";
    case "cancelled":
      return "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300";
    case "expired":
      return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300";
    case "past_due":
      return "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300";
    default:
      return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
  }
}

export default function PremiumSubscriptionStatus({
  subscription,
  hasPremium,
  loading = false,
  cancelling = false,
  onCancel,
  className = "",
}: PremiumSubscriptionStatusProps) {
  if (loading) {
    return (
      <View
        accessibilityLabel="Loading subscription"
        className={`rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 ${className}`}
      >
        <View className="mb-4 h-5 w-40 rounded bg-gray-200 dark:bg-gray-700" />
        <View className="mb-3 h-4 w-56 rounded bg-gray-200 dark:bg-gray-700" />
        <View className="h-4 w-36 rounded bg-gray-200 dark:bg-gray-700" />
      </View>
    );
  }

  if (!subscription) {
    return (
      <View
        className={`rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 ${className}`}
      >
        <Text className="text-lg font-bold text-gray-900 dark:text-white">
          Tribe Premium
        </Text>

        <Text className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          You don’t currently have a Tribe Premium subscription.
        </Text>
      </View>
    );
  }

  const status = subscription.status;
  const isActive = status === "active";
  const shouldShowCancel = isActive && Boolean(onCancel);

  return (
    <View
      className={`rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 ${className}`}
    >
      <View className="flex-row flex-wrap items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
            Your subscription
          </Text>

          <Text className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
            {subscription.plan.name}
          </Text>
        </View>

        <View
          className={`rounded-full px-3 py-1 ${getStatusClasses(status).split(" ").filter((item) => !item.startsWith("dark:")).join(" ")}`}
        >
          <Text
            className={`text-xs font-semibold ${
              status === "active"
                ? "text-emerald-700"
                : status === "cancelled"
                  ? "text-amber-700"
                  : status === "past_due"
                    ? "text-red-700"
                    : "text-gray-600"
            }`}
          >
            {getStatusLabel(status)}
          </Text>
        </View>
      </View>

      {subscription.plan.description ? (
        <Text className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400">
          {subscription.plan.description}
        </Text>
      ) : null}

      <View className="mt-5 flex-row flex-wrap gap-4">
        <View className="w-full rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
          <Text className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Plan price
          </Text>

          <Text className="mt-1 text-base font-bold text-gray-900 dark:text-white">
            {subscription.plan.currency}{" "}
            {Number(subscription.plan.price).toLocaleString()}
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Billed {subscription.plan.billing_period}
          </Text>
        </View>

        <View className="w-full rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
          <Text className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Started on
          </Text>

          <Text className="mt-1 text-base font-semibold text-gray-900 dark:text-white">
            {formatDate(subscription.started_at)}
          </Text>
        </View>

        <View className="w-full rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
          <Text className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Current period
          </Text>

          <Text className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
            {formatDate(subscription.current_period_start)}
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            to {formatDate(subscription.current_period_end)}
          </Text>
        </View>

        {subscription.cancelled_at ? (
          <View className="w-full rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
            <Text className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Cancelled on
            </Text>

            <Text className="mt-1 text-base font-semibold text-gray-900 dark:text-white">
              {formatDate(subscription.cancelled_at)}
            </Text>
          </View>
        ) : null}
      </View>

      {status === "cancelled" ? (
        <View className="mt-4 rounded-xl bg-amber-50 p-3 dark:bg-amber-900/20">
          <Text className="text-sm leading-5 text-amber-800 dark:text-amber-200">
            Your subscription is marked as cancelled. Check the period end
            date above for the end of the current billing period.
          </Text>
        </View>
      ) : null}

      {status === "past_due" ? (
        <View className="mt-4 rounded-xl bg-red-50 p-3 dark:bg-red-900/20">
          <Text className="text-sm leading-5 text-red-700 dark:text-red-300">
            Your subscription has a payment issue. Please review your
            payment details.
          </Text>
        </View>
      ) : null}

      {shouldShowCancel ? (
        <Pressable
          onPress={onCancel}
          disabled={cancelling}
          accessibilityRole="button"
          className="mt-5 w-full flex-row items-center justify-center rounded-xl border border-red-200 px-4 py-3 active:bg-red-50 disabled:opacity-60 dark:border-red-900 dark:active:bg-red-950/40"
        >
          {cancelling ? (
            <ActivityIndicator size="small" color="#DC2626" />
          ) : null}

          <Text className="text-sm font-semibold text-red-600 dark:text-red-400">
            {cancelling ? "Cancelling..." : "Cancel subscription"}
          </Text>
        </Pressable>
      ) : null}

      {hasPremium === false && isActive ? (
        <Text className="mt-3 text-xs text-gray-500 dark:text-gray-400">
          Your subscription is marked active, but Premium access is
          currently reported as unavailable. Refresh your subscription
          details or contact support if this continues.
        </Text>
      ) : null}
    </View>
  );
}