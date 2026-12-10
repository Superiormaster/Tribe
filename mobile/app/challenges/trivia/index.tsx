import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { ArrowLeft, Brain, ChevronRight } from "lucide-react-native";

import AppLink from "@/components/AppLink";
import { useNavigation } from "@/utils/useNavigation";

import {
  createQuiz,
  getQuizTypes,
  type QuizType,
} from "@/lib/challenges/questions";

import QuizSetupModal from "@/components/challenges/questions/QuizSetupModal";

const fallbackIcons: Record<string, string> = {
  trivia: "🧠",
  news: "📰",
  entertainment: "🎬",
  tech: "💻",
  finance: "💰",
  general: "🌎",
};

const typeColors: Record<
  string,
  {
    background: string;
    border: string;
    iconBackground: string;
  }
> = {
  trivia: {
    background: "bg-indigo-50 dark:bg-indigo-950/30",
    border: "border-indigo-200 dark:border-indigo-900",
    iconBackground: "bg-indigo-100 dark:bg-indigo-950/50",
  },
  news: {
    background: "bg-blue-50 dark:bg-blue-950/30",
    border: "border-blue-200 dark:border-blue-900",
    iconBackground: "bg-blue-100 dark:bg-blue-950/50",
  },
  entertainment: {
    background: "bg-pink-50 dark:bg-pink-950/30",
    border: "border-pink-200 dark:border-pink-900",
    iconBackground: "bg-pink-100 dark:bg-pink-950/50",
  },
  tech: {
    background: "bg-cyan-50 dark:bg-cyan-950/30",
    border: "border-cyan-200 dark:border-cyan-900",
    iconBackground: "bg-cyan-100 dark:bg-cyan-950/50",
  },
  finance: {
    background: "bg-emerald-50 dark:bg-emerald-950/30",
    border: "border-emerald-200 dark:border-emerald-900",
    iconBackground: "bg-emerald-100 dark:bg-emerald-950/50",
  },
  general: {
    background: "bg-amber-50 dark:bg-amber-950/30",
    border: "border-amber-200 dark:border-amber-900",
    iconBackground: "bg-amber-100 dark:bg-amber-950/50",
  },
};

export default function TriviaGamesPage() {
  const [types, setTypes] = useState<QuizType[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { push } = useNavigation();

  const [selectedType, setSelectedType] =
    useState<QuizType | null>(null);

  const loadTypes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getQuizTypes();

      setTypes(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load quiz types."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTypes();
  }, [loadTypes]);

  const handleCreateQuiz = async ({
    difficulty,
    questionCount,
    topic,
  }: {
    difficulty: "easy" | "medium" | "hard";
    questionCount: number;
    topic: string;
  }) => {
    if (!selectedType || creating) {
      return;
    }

    try {
      setCreating(true);
      setCreateError(null);
      setError(null);

      const quiz = await createQuiz({
        challenge_type: selectedType.type,
        difficulty,
        question_count: questionCount,
        topic: topic.trim(),
      });

      setSelectedType(null);

      push(`/challenges/trivia/${quiz.challenge.id}`);
    } catch (err: unknown) {
      console.error("Quiz creation failed:", err);

      setCreateError(
        "We couldn't generate your quiz right now. Please check your connection and try again shortly."
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {/* Header */}
          <View className="mb-8">
            <AppLink
              href="/challenges"
              className="mb-5 flex-row items-center gap-2 self-start"
            >
              <ArrowLeft size={16} color="#6B7280" />

              <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
                All Challenges
              </Text>
            </AppLink>

            <View className="gap-5 sm:flex-row sm:items-end sm:justify-between">
              <View className="max-w-2xl">
                <View className="mb-3 flex-row items-center gap-3">
                  <View className="h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-950/50">
                    <Brain size={26} color="#4F46E5" />
                  </View>

                  <View>
                    <Text className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                      Tribe Games
                    </Text>

                    <Text className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
                      Trivia Games
                    </Text>
                  </View>
                </View>

                <Text className="text-sm leading-6 text-gray-600 dark:text-gray-400 sm:text-base">
                  Choose a quiz category and Tribe will generate a
                  fresh solo challenge for you. Answer each question,
                  earn points, and see your result at the end.
                </Text>
              </View>

              <AppLink
                href="/challenges/stats"
                className="self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 dark:border-gray-800 dark:bg-gray-900"
              >
                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                  My Stats
                </Text>
              </AppLink>
            </View>
          </View>

          {/* Error */}
          {error && (
            <View className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
              <View className="flex-row items-center justify-between gap-4">
                <View className="flex-1">
                  <Text className="font-semibold text-red-700 dark:text-red-400">
                    Something went wrong
                  </Text>

                  <Text className="mt-1 text-sm text-red-600 dark:text-red-500">
                    {error}
                  </Text>
                </View>

                <Pressable
                  onPress={() => void loadTypes()}
                  className="shrink-0 rounded-lg bg-red-600 px-4 py-2.5"
                >
                  <Text className="text-sm font-semibold text-white">
                    Retry
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Section heading */}
          <View className="mb-4">
            <Text className="text-lg font-bold text-gray-900 dark:text-white">
              Choose your quiz
            </Text>

            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Pick a category to generate your challenge.
            </Text>
          </View>

          {/* Loading */}
          {loading ? (
            <View className="gap-4">
              {Array.from({ length: 6 }).map((_, index) => (
                <View
                  key={index}
                  className="h-48 items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                >
                  <ActivityIndicator
                    size="small"
                    color="#6366F1"
                  />
                </View>
              ))}
            </View>
          ) : types.length === 0 ? (
            /* Empty state */
            <View className="items-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 dark:border-gray-700 dark:bg-gray-900">
              <Text className="mb-3 text-4xl">🧠</Text>

              <Text className="text-center text-lg font-semibold text-gray-900 dark:text-white">
                No quiz types available
              </Text>

              <Text className="mt-2 max-w-md text-center text-sm text-gray-500 dark:text-gray-400">
                Quiz categories are currently unavailable.
                Please try again shortly.
              </Text>

              <Pressable
                onPress={() => void loadTypes()}
                className="mt-5 rounded-xl bg-indigo-600 px-5 py-3"
              >
                <Text className="text-sm font-semibold text-white">
                  Try Again
                </Text>
              </Pressable>
            </View>
          ) : (
            /* Quiz categories */
            <View className="gap-4 sm:flex-row sm:flex-wrap">
              {types.map((type) => {
                const icon =
                  type.icon ||
                  fallbackIcons[type.type] ||
                  "🧠";

                const colors =
                  typeColors[type.type] || typeColors.trivia;

                return (
                  <Pressable
                    key={type.type}
                    disabled={creating}
                    onPress={() => setSelectedType(type)}
                    className={`w-full overflow-hidden rounded-2xl border bg-white p-5 shadow-sm dark:bg-gray-900 sm:w-[48%] lg:w-[31%] ${colors.border} ${creating ? "opacity-60" : ""}`}
                  >
                    <View className="flex-row items-start justify-between gap-4">
                      <View
                        className={`h-12 w-12 items-center justify-center rounded-xl ${colors.iconBackground}`}
                      >
                        <Text className="text-2xl">
                          {icon}
                        </Text>
                      </View>

                      <View className="rounded-full bg-gray-100 px-2.5 py-1 dark:bg-gray-800">
                        <Text className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                          Solo
                        </Text>
                      </View>
                    </View>

                    <View className="mt-5">
                      <Text className="text-lg font-bold text-gray-900 dark:text-white">
                        {type.label}
                      </Text>

                      <Text
                        numberOfLines={3}
                        className="mt-2 min-h-12 text-sm leading-6 text-gray-500 dark:text-gray-400"
                      >
                        {type.description}
                      </Text>
                    </View>

                    <View className="mt-5 flex-row items-center justify-between border-t border-gray-200/70 pt-4 dark:border-gray-800">
                      <Text className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        Generate quiz
                      </Text>

                      <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 dark:bg-indigo-500">
                        <ChevronRight size={18} color="#FFFFFF" />
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Setup modal */}
      <QuizSetupModal
        type={selectedType}
        open={selectedType !== null}
        loading={creating}
        error={createError}
        onClose={() => {
          if (!creating) {
            setSelectedType(null);
            setCreateError(null);
          }
        }}
        onCreate={handleCreateQuiz}
      />
    </View>
  );
}