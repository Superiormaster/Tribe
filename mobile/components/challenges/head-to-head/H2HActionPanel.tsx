import type { ReactNode } from "react";

import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  Send,
  ShieldCheck,
} from "lucide-react-native";

type H2HActionPanelProps = {
  disabled?: boolean;
  submitting?: boolean;
  label?: string;
  description?: string;
  actionLabel?: string;
  onSubmit?: () => void;
  children?: ReactNode;
};

export default function H2HActionPanel({
  disabled = false,
  submitting = false,
  label = "Your move",
  description = "Submit your decision when you're ready.",
  actionLabel = "Submit move",
  onSubmit,
  children,
}: H2HActionPanelProps) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-start gap-3">
        <View className="h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 dark:border-indigo-500/20 dark:bg-indigo-500/10">
          <ShieldCheck size={16} color="#6366F1" />
        </View>

        <View className="min-w-0 flex-1">
          <Text className="text-xs font-semibold text-gray-900 dark:text-white">
            {label}
          </Text>

          <Text className="mt-0.5 text-[10px] leading-4 text-gray-500 dark:text-white/30">
            {description}
          </Text>
        </View>
      </View>

      {children && (
        <View className="mt-3">
          {children}
        </View>
      )}

      {onSubmit && (
        <Pressable
          onPress={onSubmit}
          disabled={disabled || submitting}
          accessibilityRole="button"
          accessibilityState={{
            disabled: disabled || submitting,
            busy: submitting,
          }}
          className={[
            "mt-3 h-11 w-full flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4",
            disabled || submitting ? "opacity-40" : "active:opacity-80",
          ].join(" ")}
        >
          {submitting ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />

              <Text className="text-xs font-semibold text-white">
                Sending...
              </Text>
            </>
          ) : (
            <>
              <Send size={16} color="#FFFFFF" />

              <Text className="text-xs font-semibold text-white">
                {actionLabel}
              </Text>
            </>
          )}
        </Pressable>
      )}
    </View>
  );
}