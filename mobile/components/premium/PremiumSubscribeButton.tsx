import React from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
} from "react-native";
import { Check } from "lucide-react-native";

interface PremiumSubscribeButtonProps {
  onClick?: () => void | Promise<void>;
  loading?: boolean;
  disabled?: boolean;
  hasPremium?: boolean;
  label?: string;
  subscribedLabel?: string;
  loadingLabel?: string;
  className?: string;
}

export default function PremiumSubscribeButton({
  onClick,
  loading = false,
  disabled = false,
  hasPremium = false,
  label = "Subscribe to Tribe Premium",
  subscribedLabel = "Premium Active",
  loadingLabel = "Processing...",
  className = "",
}: PremiumSubscribeButtonProps) {
  const isDisabled = disabled || loading || hasPremium;

  const handlePress = async () => {
    if (isDisabled || !onClick) {
      return;
    }

    await onClick();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{
        disabled: isDisabled,
        busy: loading,
      }}
      className={`
        w-full
        min-h-12
        rounded-xl
        px-5
        py-3
        flex-row
        items-center
        justify-center
        gap-2
        bg-indigo-600
        dark:bg-indigo-500
        active:bg-indigo-700
        dark:active:bg-indigo-600
        disabled:opacity-60
        ${className}
      `}
    >
      {loading ? (
        <>
          <ActivityIndicator size="small" color="#FFFFFF" />

          <Text className="text-sm font-semibold text-white">
            {loadingLabel}
          </Text>
        </>
      ) : hasPremium ? (
        <>
          <Check size={18} color="#FFFFFF" strokeWidth={2.5} />

          <Text className="text-sm font-semibold text-white">
            {subscribedLabel}
          </Text>
        </>
      ) : (
        <Text className="text-sm font-semibold text-white">
          {label}
        </Text>
      )}
    </Pressable>
  );
}