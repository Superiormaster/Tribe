import {
  Pressable,
  Text,
  View,
} from "react-native";

import type {
  ChallengeOption,
} from "@/utils/types/challenges";

interface OptionButtonProps {
  option: ChallengeOption;
  index: number;
  selected?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

const optionLetters = ["A", "B", "C", "D", "E", "F"];

export default function OptionButton({
  option,
  index,
  selected = false,
  disabled = false,
  onClick,
}: OptionButtonProps) {
  const letter = optionLetters[index] ?? String(index + 1);

  return (
    <Pressable
      onPress={onClick}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{
        selected,
        disabled,
      }}
      className={`w-full flex-row items-center gap-3 rounded-xl border p-4 ${
        selected
          ? "border-indigo-500 bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-950"
          : "border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900"
      } ${disabled ? "opacity-60" : "active:opacity-80"}`}
    >
      {/* Option letter */}
      <View
        className={`h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
          selected
            ? "bg-indigo-600 dark:bg-indigo-500"
            : "bg-gray-100 dark:bg-gray-800"
        }`}
      >
        <Text
          className={`text-sm font-bold ${
            selected
              ? "text-white"
              : "text-gray-600 dark:text-gray-300"
          }`}
        >
          {letter}
        </Text>
      </View>

      {/* Option text */}
      <Text
        className={`min-w-0 flex-1 text-sm font-medium ${
          selected
            ? "text-indigo-900 dark:text-indigo-100"
            : "text-gray-800 dark:text-gray-200"
        }`}
      >
        {option.text}
      </Text>

      {/* Selection indicator */}
      <View
        className={`h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
          selected
            ? "border-indigo-600 dark:border-indigo-500"
            : "border-gray-300 dark:border-gray-600"
        }`}
      >
        {selected && (
          <View className="h-2.5 w-2.5 rounded-full bg-indigo-600 dark:bg-indigo-500" />
        )}
      </View>
    </Pressable>
  );
}