import React from "react";
import { View } from "react-native";

export default function AudioWaveform({
  waveform = [],
  progress = 0,
}: {
  waveform?: number[];
  progress?: number;
}) {
  if (waveform.length === 0) {
    return null;
  }

  return (
    <View
      className="
        w-full
        h-5
        flex-row
        items-center
        overflow-hidden
      "
    >
      {waveform.map((value, index) => {
        const isPlayed =
          index / waveform.length < progress;

        const height = Math.max(
          2,
          Math.min(20, value * 20)
        );

        return (
          <View
            key={index}
            className={`
              mr-[1px]
              rounded-full
              ${
                isPlayed
                  ? "bg-indigo-600"
                  : "bg-gray-300 dark:bg-gray-500"
              }
            `}
            style={{
              width: `${80 / waveform.length}%`,
              height,
            }}
          />
        );
      })}
    </View>
  );
}