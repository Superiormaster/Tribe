import { Text, View } from "react-native";

import type { ChallengeQuestion } from "@/utils/types/challenges";
import OptionButton from "./OptionButton";

interface QuestionCardProps {
  question: ChallengeQuestion;
  selectedOption: number | null;
  disabled?: boolean;
  onSelect: (optionId: number) => void;
}

export default function QuestionCard({
  question,
  selectedOption,
  disabled = false,
  onSelect,
}: QuestionCardProps) {
  const sortedOptions = [...question.options].sort(
    (a, b) => a.order - b.order
  );

  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-start justify-between gap-4">
        <View className="min-w-0 flex-1">
          <Text className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Question
          </Text>

          <Text className="mt-2 text-lg font-semibold leading-7 text-gray-900 dark:text-white">
            {question.question}
          </Text>
        </View>

        <View className="shrink-0 rounded-lg bg-indigo-50 px-3 py-1.5 dark:bg-indigo-950/40">
          <Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
            {question.points}{" "}
            {question.points === 1 ? "point" : "points"}
          </Text>
        </View>
      </View>

      {question.time_limit_seconds !== null && (
        <Text className="mt-3 text-xs text-gray-500 dark:text-gray-400">
          Time limit: {question.time_limit_seconds}s
        </Text>
      )}

      <View className="mt-6 gap-3">
        {sortedOptions.map((option, index) => (
          <OptionButton
            key={option.id}
            option={option}
            index={index}
            selected={selectedOption === option.id}
            disabled={disabled}
            onClick={() => onSelect(option.id)}
          />
        ))}
      </View>
    </View>
  );
}