import type { PurchaseState } from "@/lib/premium/types";
import { Pressable, Text, View } from "react-native";

interface PurchaseStatusProps {
  state: PurchaseState;
  error?: string | null;
  onRetry?: () => void;
}

export default function PurchaseStatus({
  state,
  error,
  onRetry,
}: PurchaseStatusProps) {
  if (state === "idle") {
    return null;
  }

  if (state === "creating") {
    return (
      <View className="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <Text className="text-sm font-medium text-gray-900">
          Preparing your purchase...
        </Text>

        <Text className="mt-1 text-xs text-gray-500">
          Please wait while we prepare your payment.
        </Text>
      </View>
    );
  }

  if (state === "checkout") {
    return (
      <View className="rounded-xl border border-blue-200 bg-blue-50 p-4">
        <Text className="text-sm font-medium text-blue-900">
          Payment ready
        </Text>

        <Text className="mt-1 text-xs text-blue-700">
          Continue with the secure payment checkout.
        </Text>
      </View>
    );
  }

  if (state === "verifying") {
    return (
      <View className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <Text className="text-sm font-medium text-amber-900">
          Verifying payment...
        </Text>

        <Text className="mt-1 text-xs text-amber-700">
          Your payment is being confirmed. Please don't close the page.
        </Text>
      </View>
    );
  }

  if (state === "success") {
    return (
      <View className="rounded-xl border border-green-200 bg-green-50 p-4">
        <Text className="text-sm font-semibold text-green-900">
          Payment successful
        </Text>

        <Text className="mt-1 text-xs text-green-700">
          Your premium access has been confirmed.
        </Text>
      </View>
    );
  }

  if (state === "failed") {
    return (
      <View className="rounded-xl border border-red-200 bg-red-50 p-4">
        <Text className="text-sm font-semibold text-red-900">
          Payment could not be completed
        </Text>

        {error ? (
          <Text className="mt-1 text-xs text-red-700">
            {error}
          </Text>
        ) : null}

        {onRetry ? (
          <Pressable
            onPress={onRetry}
            accessibilityRole="button"
            className="mt-3 self-start rounded-lg bg-red-600 px-4 py-2 active:bg-red-700"
          >
            <Text className="text-sm font-medium text-white">
              Try again
            </Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return null;
}