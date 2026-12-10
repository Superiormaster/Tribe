import {
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";

import type {
  ChallengeAnswerResult,
} from "@/utils/types/challenges";

interface AnswerFeedbackProps {
  result: ChallengeAnswerResult | null;
  visible?: boolean;
  correctOptionText?: string | null;
  onContinue?: () => void;
}

export default function AnswerFeedback({
  result,
  visible = true,
  correctOptionText,
  onContinue,
}: AnswerFeedbackProps) {
  if (!visible || !result) {
    return null;
  }

  const isCorrect = result.is_correct;

  return (
    <Modal
      visible={visible && !!result}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onContinue ?? (() => {})}
    >
      <View className="flex-1 items-center justify-center bg-gray-950/80 px-4">
        <View className="w-full max-w-md overflow-hidden rounded-3xl border border-gray-800 bg-gray-900">
          {/* Result header */}
          <View
            className={`items-center p-6 ${
              isCorrect
                ? "bg-emerald-500/10"
                : "bg-red-500/10"
            }`}
          >
            <View
              className={`h-16 w-16 items-center justify-center rounded-full ${
                isCorrect
                  ? "bg-emerald-500/15"
                  : "bg-red-500/15"
              }`}
            >
              <Text
                className={`text-3xl font-bold ${
                  isCorrect
                    ? "text-emerald-400"
                    : "text-red-400"
                }`}
              >
                {isCorrect ? "✓" : "×"}
              </Text>
            </View>

            <Text
              className={`mt-4 text-xl font-bold ${
                isCorrect
                  ? "text-emerald-400"
                  : "text-red-400"
              }`}
            >
              {isCorrect
                ? "Correct answer!"
                : "Not quite"}
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-400">
              {Number(result.points_awarded) > 0
                ? `You earned ${result.points_awarded} ${
                    result.points_awarded === 1
                      ? "point"
                      : "points"
                  }.`
                : "No points were awarded for this answer."}
            </Text>
          </View>

          {/* Feedback details */}
          <View className="p-6">
            {!isCorrect && correctOptionText && (
              <View className="rounded-2xl border border-gray-800 bg-gray-950 p-4">
                <Text className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Correct answer
                </Text>

                <Text className="mt-1 text-sm font-semibold text-white">
                  {correctOptionText}
                </Text>
              </View>
            )}

            {!!result.explanation && (
              <View className="mt-4 rounded-2xl border border-gray-800 bg-gray-950 p-4">
                <Text className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Explanation
                </Text>

                <Text className="mt-2 text-sm leading-6 text-gray-300">
                  {result.explanation}
                </Text>
              </View>
            )}

            <Pressable
              onPress={onContinue}
              className="mt-6 w-full items-center rounded-xl bg-indigo-600 px-4 py-3.5 active:bg-indigo-700"
            >
              <Text className="text-sm font-bold text-white">
                Continue
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}