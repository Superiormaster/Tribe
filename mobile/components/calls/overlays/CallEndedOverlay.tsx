import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { PhoneOff, X } from "lucide-react-native";

interface CallEndedOverlayProps {
  visible?: boolean;
  duration?: number;
  title?: string;
  message?: string;
  onClose: () => void;
}

function formatDuration(seconds: number) {
  const safeSeconds = Math.max(0, seconds);
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
}

export default function CallEndedOverlay({
  visible = true,
  duration = 0,
  title = "Call ended",
  message = "Your call has finished.",
  onClose,
}: CallEndedOverlayProps) {
  if (!visible) return null;

  return (
    <View className="absolute inset-0 z-50 items-center justify-center bg-gray-950/95 px-6">
      <View className="w-full max-w-sm items-center rounded-3xl border border-gray-700 bg-gray-900 px-7 py-10">
        <View className="h-20 w-20 items-center justify-center rounded-full bg-red-500/15">
          <PhoneOff size={34} color="#F87171" />
        </View>

        <Text className="mt-6 text-2xl font-bold text-white">
          {title}
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-400">
          {message}
        </Text>

        <View className="mt-7 items-center">
          <Text className="text-xs font-medium uppercase tracking-widest text-gray-500">
            Call duration
          </Text>

          <Text className="mt-2 text-2xl font-semibold tracking-widest text-cyan-400">
            {formatDuration(duration)}
          </Text>
        </View>

        <TouchableOpacity
          onPress={onClose}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Close call summary"
          className="mt-9 w-full flex-row items-center justify-center gap-2 rounded-2xl bg-gray-700 py-4"
        >
          <X size={19} color="#FFFFFF" />
          <Text className="font-semibold text-white">
            Close
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}