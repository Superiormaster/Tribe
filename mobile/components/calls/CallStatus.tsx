import React from "react";
import { Text, View } from "react-native";

export type CallStatusType =
  | "calling"
  | "ringing"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "ended"
  | "rejected"
  | "missed"
  | "busy"
  | "failed";

interface CallStatusProps {
  status: CallStatusType;
  label?: string;
}

const STATUS_CONFIG: Record<
  CallStatusType,
  {
    label: string;
    color: string;
    dot: string;
  }
> = {
  calling: {
    label: "Calling...",
    color: "text-cyan-400",
    dot: "bg-cyan-400",
  },

  ringing: {
    label: "Ringing...",
    color: "text-cyan-400",
    dot: "bg-cyan-400",
  },

  connecting: {
    label: "Connecting...",
    color: "text-cyan-400",
    dot: "bg-cyan-400",
  },

  connected: {
    label: "Connected",
    color: "text-emerald-400",
    dot: "bg-emerald-400",
  },

  reconnecting: {
    label: "Reconnecting...",
    color: "text-amber-400",
    dot: "bg-amber-400",
  },

  ended: {
    label: "Call ended",
    color: "text-gray-400",
    dot: "bg-gray-500",
  },

  rejected: {
    label: "Call declined",
    color: "text-red-400",
    dot: "bg-red-400",
  },

  missed: {
    label: "Missed call",
    color: "text-red-400",
    dot: "bg-red-400",
  },

  busy: {
    label: "User is busy",
    color: "text-amber-400",
    dot: "bg-amber-400",
  },

  failed: {
    label: "Call failed",
    color: "text-red-400",
    dot: "bg-red-400",
  },
};

export default function CallStatus({
  status,
  label,
}: CallStatusProps) {
  const config = STATUS_CONFIG[status];

  return (
    <View className="flex-row items-center justify-center gap-2">
      <View
        className={`h-2 w-2 rounded-full ${config.dot}`}
      />

      <Text
        className={`text-sm font-medium ${config.color}`}
      >
        {label ?? config.label}
      </Text>
    </View>
  );
}