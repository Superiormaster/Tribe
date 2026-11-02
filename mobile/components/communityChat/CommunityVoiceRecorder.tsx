import React from "react";
import { Pressable, Text, View } from "react-native";
import { Mic, X, Send } from "lucide-react-native";

type Props = {
  isRecording: boolean;
  duration: number;
  waveform?: number[];
  onStop: () => void;
  onCancel: () => void;
  onSend: () => void;
};

export default function CommunityVoiceRecorder({
  isRecording,
  duration,
  waveform = [],
  onStop,
  onCancel,
  onSend,
}: Props) {
  if (!isRecording) return null;

  return (
    <View className="absolute bottom-20 left-0 right-0 z-50 flex-row items-center gap-3 bg-gray-900 p-3">
      {/* Microphone */}
      <View className="items-center justify-center">
        <Mic size={22} color="#ef4444" />
      </View>

      {/* Duration */}
      <Text className="text-sm text-white">
        Recording: {duration}s
      </Text>

      {/* Simple waveform */}
      <View className="h-6 flex-1 flex-row items-end gap-[2px] overflow-hidden">
        {waveform.slice(-20).map((h, i) => (
          <View
            key={i}
            className="w-1 bg-green-400"
            style={{
              height: Math.max(2, h),
            }}
          />
        ))}
      </View>

      {/* Cancel */}
      <Pressable
        onPress={onCancel}
        className="h-9 w-9 items-center justify-center"
        hitSlop={8}
      >
        <X size={22} color="#ffffff" />
      </Pressable>

      {/* Stop */}
      <Pressable
        onPress={onStop}
        className="rounded bg-yellow-500 px-3 py-1"
      >
        <Text className="font-medium text-white">
          Stop
        </Text>
      </Pressable>

      {/* Send */}
      <Pressable
        onPress={onSend}
        className="h-9 w-10 items-center justify-center rounded bg-green-600"
      >
        <Send size={19} color="#ffffff" />
      </Pressable>
    </View>
  );
}