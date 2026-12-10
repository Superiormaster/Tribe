import { useEffect, useState } from "react";

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { ArrowRight } from "lucide-react-native";

import type { QuizType } from "@/lib/challenges/questions";

interface QuizSetupModalProps {
  type: QuizType | null;
  open: boolean;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
  onCreate: (data: {
    difficulty: "easy" | "medium" | "hard";
    questionCount: number;
    topic: string;
  }) => void;
}

export default function QuizSetupModal({
  type,
  open,
  loading = false,
  error = null,
  onClose,
  onCreate,
}: QuizSetupModalProps) {
  const [difficulty, setDifficulty] = useState<
    "easy" | "medium" | "hard"
  >("medium");

  const [questionCount, setQuestionCount] = useState(10);
  const [topic, setTopic] = useState("");

  useEffect(() => {
    if (open) {
      setDifficulty("medium");
      setQuestionCount(10);
      setTopic("");
    }
  }, [open, type]);

  const visible = open && type !== null;

  if (!type) {
    return null;
  }

  const requiresTopic = type.type === "finance";

  const difficulties = [
    ["easy", "Easy"],
    ["medium", "Medium"],
    ["hard", "Hard"],
  ] as const;

  const questionCounts = [5, 10, 15, 20];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-gray-950/70 px-0 sm:justify-center sm:px-4">
        <View className="w-full max-w-lg self-center overflow-hidden rounded-t-3xl border border-gray-800 bg-gray-900 shadow-2xl sm:rounded-3xl">
          {/* Header */}
          <View className="flex-row items-start justify-between border-b border-gray-800 p-5">
            <View className="flex-1 pr-4">
              <Text className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
                Quiz setup
              </Text>

              <Text className="mt-1 text-xl font-bold text-white">
                {type.icon} {type.label}
              </Text>

              <Text className="mt-1 text-sm text-gray-400">
                Customize your quiz before we generate it.
              </Text>
            </View>

            <Pressable
              disabled={loading}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              className="h-9 w-9 items-center justify-center rounded-lg active:bg-gray-800"
              style={{ opacity: loading ? 0.5 : 1 }}
            >
              <Text className="text-2xl text-gray-400">×</Text>
            </Pressable>
          </View>

          <ScrollView
            className="max-h-[80%]"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, paddingBottom: 28 }}
          >
            <View className="gap-6">
              {/* Difficulty */}
              <View>
                <Text className="text-sm font-semibold text-gray-200">
                  Difficulty
                </Text>

                <View className="mt-3 flex-row gap-2">
                  {difficulties.map(([value, label]) => {
                    const selected = difficulty === value;

                    return (
                      <Pressable
                        key={value}
                        disabled={loading}
                        onPress={() => setDifficulty(value)}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected,
                          disabled: loading,
                        }}
                        className={`flex-1 items-center rounded-xl border px-3 py-3 ${
                          selected
                            ? "border-indigo-500 bg-indigo-500/15"
                            : "border-gray-700 bg-gray-800"
                        }`}
                        style={{ opacity: loading ? 0.5 : 1 }}
                      >
                        <Text
                          className={`text-sm font-semibold ${
                            selected
                              ? "text-indigo-300"
                              : "text-gray-300"
                          }`}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Number of questions */}
              <View>
                <Text className="text-sm font-semibold text-gray-200">
                  Number of questions
                </Text>

                <View className="mt-3 flex-row gap-2">
                  {questionCounts.map((count) => {
                    const selected = questionCount === count;

                    return (
                      <Pressable
                        key={count}
                        disabled={loading}
                        onPress={() => setQuestionCount(count)}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected,
                          disabled: loading,
                        }}
                        className={`flex-1 items-center rounded-xl border px-3 py-3 ${
                          selected
                            ? "border-indigo-500 bg-indigo-500/15"
                            : "border-gray-700 bg-gray-800"
                        }`}
                        style={{ opacity: loading ? 0.5 : 1 }}
                      >
                        <Text
                          className={`text-sm font-semibold ${
                            selected
                              ? "text-indigo-300"
                              : "text-gray-300"
                          }`}
                        >
                          {count}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Topic */}
              <View>
                <Text className="text-sm font-semibold text-gray-200">
                  Topic{" "}
                  {!requiresTopic && (
                    <Text className="font-normal text-gray-500">
                      (optional)
                    </Text>
                  )}
                </Text>

                <TextInput
                  value={topic}
                  editable={!loading}
                  onChangeText={setTopic}
                  placeholder={
                    requiresTopic
                      ? "e.g. Nigerian stocks"
                      : "e.g. African history"
                  }
                  placeholderTextColor="#6B7280"
                  autoCapitalize="sentences"
                  autoCorrect={false}
                  className="mt-3 w-full rounded-xl border border-gray-700 bg-gray-800 px-4 py-3 text-sm text-white"
                />

                {requiresTopic && (
                  <Text className="mt-2 text-xs text-gray-500">
                    Finance quizzes need a specific topic.
                  </Text>
                )}
              </View>

              {/* Generation error */}
              {error && (
                <View
                  accessibilityRole="alert"
                  className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4"
                >
                  <View className="flex-row items-start gap-3">
                    <Text className="text-lg">⚠️</Text>

                    <View className="flex-1">
                      <Text className="text-sm font-semibold text-amber-400">
                        Quiz temporarily unavailable
                      </Text>

                      <Text className="mt-1 text-xs leading-5 text-amber-300/80">
                        {error}
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              {/* Action */}
              <Pressable
                disabled={
                  loading ||
                  (requiresTopic && !topic.trim())
                }
                onPress={() =>
                  onCreate({
                    difficulty,
                    questionCount,
                    topic,
                  })
                }
                accessibilityRole="button"
                className="w-full flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3.5 active:bg-indigo-700"
                style={{
                  opacity:
                    loading || (requiresTopic && !topic.trim())
                      ? 0.5
                      : 1,
                }}
              >
                {loading ? (
                  <>
                    <ActivityIndicator
                      size="small"
                      color="#FFFFFF"
                    />

                    <Text className="text-sm font-bold text-white">
                      Generating your quiz...
                    </Text>
                  </>
                ) : (
                  <>
                    <Text className="text-sm font-bold text-white">
                      Generate Quiz
                    </Text>

                    <ArrowRight
                      size={20}
                      color="#6B7280"
                      strokeWidth={2}
                    />
                  </>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}