import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { AlertCircle, RefreshCw, X } from "lucide-react-native";

interface CallErrorOverlayProps {
  visible?: boolean;
  title?: string;
  message: string;
  retryLabel?: string;
  dismissLabel?: string;
  showRetry?: boolean;
  onRetry?: () => void;
  onDismiss: () => void;
}

export default function CallErrorOverlay({
  visible = true,
  title = "Call error",
  message,
  retryLabel = "Try again",
  dismissLabel = "Close",
  showRetry = false,
  onRetry,
  onDismiss,
}: CallErrorOverlayProps) {
  if (!visible) return null;

  return (
    <View className="absolute inset-0 z-50 items-center justify-center bg-gray-950/95 px-6">
      <View className="w-full max-w-sm items-center rounded-3xl border border-gray-700 bg-gray-900 px-7 py-9">
        <View className="h-20 w-20 items-center justify-center rounded-full bg-red-500/15">
          <AlertCircle size={38} color="#F87171" />
        </View>

        <Text className="mt-6 text-2xl font-bold text-white">
          {title}
        </Text>

        <Text className="mt-3 text-center text-sm leading-6 text-gray-400">
          {message}
        </Text>

        {showRetry && onRetry && (
          <TouchableOpacity
            onPress={onRetry}
            activeOpacity={0.8}
            accessibilityRole="button"
            className="mt-8 w-full flex-row items-center justify-center gap-2 rounded-2xl bg-cyan-500 py-4"
          >
            <RefreshCw size={19} color="#FFFFFF" />
            <Text className="font-semibold text-white">
              {retryLabel}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={onDismiss}
          activeOpacity={0.8}
          accessibilityRole="button"
          className="mt-3 w-full flex-row items-center justify-center gap-2 rounded-2xl bg-gray-700 py-4"
        >
          <X size={19} color="#FFFFFF" />
          <Text className="font-semibold text-white">
            {dismissLabel}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}