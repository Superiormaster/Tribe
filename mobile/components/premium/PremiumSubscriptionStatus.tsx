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

  return date.toLocaleDateString("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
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
      return status.replace(/_/g, " ");
  }
}

function getStatusStyle(status: string): string {
  switch (status) {
    case "active":
      return "bg-emerald-100 dark:bg-emerald-900/40";
    case "cancelled":
      return "bg-amber-100 dark:bg-amber-900/40";
    case "expired":
      return "bg-gray-100 dark:bg-gray-800";
    case "past_due":
      return "bg-red-100 dark:bg-red-900/40";
    default:
      return "bg-gray-100 dark:bg-gray-800";
  }
}

function getStatusTextStyle(status: string): string {
  switch (status) {
    case "active":
      return "text-emerald-700 dark:text-emerald-300";
    case "cancelled":
      return "text-amber-700 dark:text-amber-300";
    case "expired":
      return "text-gray-600 dark:text-gray-300";
    case "past_due":
      return "text-red-700 dark:text-red-300";
    default:
      return "text-gray-700 dark:text-gray-300";
  }
}

function InfoBox({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <View className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
      <Text className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {label}
      </Text>

      <Text className="mt-1 text-base font-semibold text-gray-900 dark:text-white">
        {value}
      </Text>

      {detail ? (
        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {detail}
        </Text>
      ) : null}
    </View>
  );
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
        className={`
          rounded-2xl border border-gray-200 bg-white p-5
          dark:border-gray-800 dark:bg-gray-900
          ${className}
        `}
      >
        <View className="flex-row items-center gap-3">
          <ActivityIndicator
            size="small"
            color="#6366f1"
          />

          <Text className="text-sm text-gray-600 dark:text-gray-400">
            Loading subscription...
          </Text>
        </View>
      </View>
    );
  }

  if (!subscription) {
    return (
      <View
        className={`
          rounded-2xl border border-gray-200 bg-white p-5
          dark:border-gray-800 dark:bg-gray-900
          ${className}
        `}
      >
        <Text className="text-lg font-bold text-gray-900 dark:text-white">
          Tribe Premium
        </Text>

        <Text className="mt-2 text-sm leading-5 text-gray-600 dark:text-gray-400">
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
      className={`
        rounded-2xl border border-gray-200 bg-white p-5
        dark:border-gray-800 dark:bg-gray-900
        ${className}
      `}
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
          className={`rounded-full px-3 py-1 ${getStatusStyle(status)}`}
        >
          <Text
            className={`text-xs font-semibold ${getStatusTextStyle(status)}`}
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

      <View className="mt-5 gap-3">
        <InfoBox
          label="Plan price"
          value={`${subscription.plan.currency} ${Number(
            subscription.plan.price
          ).toLocaleString()}`}
          detail={`Billed ${subscription.plan.billing_period}`}
        />

        <InfoBox
          label="Started on"
          value={formatDate(subscription.started_at)}
        />

        <InfoBox
          label="Current period"
          value={formatDate(subscription.current_period_start)}
          detail={`to ${formatDate(subscription.current_period_end)}`}
        />

        {subscription.cancelled_at ? (
          <InfoBox
            label="Cancelled on"
            value={formatDate(subscription.cancelled_at)}
          />
        ) : null}
      </View>

      {status === "cancelled" ? (
        <View className="mt-4 rounded-xl bg-amber-50 p-3 dark:bg-amber-900/20">
          <Text className="text-sm leading-5 text-amber-800 dark:text-amber-200">
            Your subscription is marked as cancelled. Check the period
            end date above for the end of the current billing period.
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
          accessibilityState={{ disabled: cancelling, busy: cancelling }}
          className={`
            mt-5 min-h-12 flex-row items-center justify-center
            rounded-xl border border-red-200 px-4 py-3
            dark:border-red-900
            ${cancelling ? "opacity-60" : "active:opacity-70"}
          `}
        >
          {cancelling ? (
            <ActivityIndicator
              size="small"
              color="#dc2626"
            />
          ) : null}

          <Text className="text-sm font-semibold text-red-600 dark:text-red-400">
            {cancelling ? "Cancelling..." : "Cancel subscription"}
          </Text>
        </Pressable>
      ) : null}

      {hasPremium === false && isActive ? (
        <Text className="mt-3 text-xs leading-5 text-gray-500 dark:text-gray-400">
          Your subscription is marked active, but Premium access is
          currently reported as unavailable. Refresh your subscription
          details or contact support if this continues.
        </Text>
      ) : null}
    </View>
  );
}