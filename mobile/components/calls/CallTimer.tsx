import React from "react";
import { Text, View } from "react-native";

interface CallTimerProps {
  seconds: number;
  className?: string;
}

export default function CallTimer({
  seconds,
  className = "",
}: CallTimerProps) {
  const safeSeconds = Math.max(
    0,
    Math.floor(seconds)
  );

  const hours = Math.floor(
    safeSeconds / 3600
  );

  const minutes = Math.floor(
    (safeSeconds % 3600) / 60
  );

  const remainingSeconds =
    safeSeconds % 60;

  const formattedTime =
    hours > 0
      ? [
          hours,
          minutes,
          remainingSeconds,
        ]
          .map((value) =>
            String(value).padStart(2, "0")
          )
          .join(":")
      : [
          minutes,
          remainingSeconds,
        ]
          .map((value) =>
            String(value).padStart(2, "0")
          )
          .join(":");

  return (
    <View
      className={`items-center justify-center ${className}`}
    >
      <Text className="text-base font-medium tracking-widest text-gray-300">
        {formattedTime}
      </Text>
    </View>
  );
}