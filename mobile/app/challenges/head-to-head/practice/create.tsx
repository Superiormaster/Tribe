import { useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  ArrowLeft,
  Brain,
  Clock3,
  Radio,
  Shuffle,
  Bot,
  type LucideIcon,
} from "lucide-react-native";
import { useLocalSearchParams } from "expo-router";

import { useNavigation } from "@/utils/useNavigation";

import { usePracticeMatch } from "@/hooks/challenges/usePracticeMatch";

import type {
  HeadToHeadGameType,
} from "@/utils/types/challenges";

import type {
  PracticeDifficulty,
  PracticeDuration,
} from "@/lib/challenges/practice";


type GameConfig = {
  title: string;
  description: string;
  icon: LucideIcon;
};

const GAME_CONFIG: Record<HeadToHeadGameType, GameConfig> = {
  signal: {
    title: "Signal",
    description: "Reaction, timing and pattern recognition.",
    icon: Radio,
  },

  memory: {
    title: "Memory",
    description: "Recall patterns and improve your memory.",
    icon: Brain,
  },

  shift: {
    title: "Shift",
    description: "Read the board and plan your next move.",
    icon: Shuffle,
  },
};


function isGameType(
  value: string | null | undefined
): value is HeadToHeadGameType {
  return (
    value === "signal" ||
    value === "memory" ||
    value === "shift"
  );
}


const DIFFICULTY_OPTIONS: {
  value: PracticeDifficulty;
  label: string;
  description: string;
}[] = [
  {
    value: "easy",
    label: "Easy",
    description: "Relaxed",
  },
  {
    value: "medium",
    label: "Medium",
    description: "Balanced",
  },
  {
    value: "hard",
    label: "Hard",
    description: "Advanced",
  },
];


const DURATION_OPTIONS: {
  value: PracticeDuration;
  label: string;
}[] = [
  {
    value: 180,
    label: "3 minutes",
  },
  {
    value: 300,
    label: "5 minutes",
  },
];


export default function PracticeCreatePage() {
  const { push, replace } = useNavigation();

  const { game_type: routeGameType } =
    useLocalSearchParams<{
      game_type?: string | string[];
    }>();

  const gameTypeParam = Array.isArray(routeGameType)
    ? routeGameType[0]
    : routeGameType;

  const gameType = isGameType(gameTypeParam)
    ? gameTypeParam
    : null;

  const game = gameType
    ? GAME_CONFIG[gameType]
    : null;

  const [difficulty, setDifficulty] =
    useState<PracticeDifficulty>("medium");

  const [durationSeconds, setDurationSeconds] =
    useState<PracticeDuration>(180);

  const {
    create,
    loading,
    error,
  } = usePracticeMatch({
    enabled: false,
  });


  const handleCreatePractice = async () => {
    if (!gameType || loading) {
      return;
    }

    const created = await create({
      game_type: gameType,
      difficulty,
      duration_seconds: durationSeconds,
    });

    if (!created) {
      return;
    }

    // Practice matches start automatically.
    // No waiting room or opponent matchmaking.
    replace(
      `/challenges/head-to-head/practice/match/${created.id}?game=${gameType}`
    );
  };


  const handleBack = () => {
    if (loading) {
      return;
    }

    push("/challenges/head-to-head");
  };


  if (!game || !gameType) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-6 dark:bg-gray-900">

        <Text className="text-center text-sm text-gray-500 dark:text-white/50">
          Invalid practice game.
        </Text>

        <Pressable
          onPress={() =>
            push("/challenges/head-to-head")
          }
          className="mt-4 rounded-xl bg-indigo-600 px-4 py-3"
        >
          <Text className="text-sm font-semibold text-white">
            Back to Head-to-Head
          </Text>
        </Pressable>

      </View>
    );
  }


  const Icon = game.icon;


  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: 16,
        paddingVertical: 24,
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >

      <View className="mx-auto w-full max-w-2xl flex-1">

        {/* Top bar */}
        <View className="flex-row items-center justify-between">

          <Pressable
            onPress={handleBack}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            className="h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
          >
            <ArrowLeft
              size={20}
              color="#6B7280"
            />
          </Pressable>

          <Text className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-white/35">
            Practice Mode
          </Text>

          <View className="h-10 w-10" />

        </View>


        <View className="flex-1 justify-center py-8">

          <View className="overflow-hidden rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">

            {/* Header */}
            <View className="items-center">

              <View className="h-20 w-20 items-center justify-center rounded-3xl border border-indigo-200 bg-indigo-50 dark:border-indigo-500/20 dark:bg-indigo-500/10">

                <Icon
                  size={36}
                  color="#4F46E5"
                />

              </View>

              <Text className="mt-6 text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-300">
                {game.title}
              </Text>

              <Text className="mt-2 text-center text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                Practice with Tribe Bot
              </Text>

              <Text className="mt-3 max-w-sm text-center text-sm leading-6 text-gray-500 dark:text-white/45">
                {game.description}
              </Text>

            </View>


            <View className="mt-8 gap-5">

              {/* Bot information */}
              <View className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-500/20 dark:bg-indigo-500/[0.07]">

                <View className="flex-row items-start gap-3">

                  <Bot
                    size={20}
                    color="#4F46E5"
                    style={{ marginTop: 2 }}
                  />

                  <View className="flex-1">

                    <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                      Play against Tribe Practice Bot
                    </Text>

                    <Text className="mt-1 text-xs leading-5 text-gray-600 dark:text-white/45">
                      Start immediately and improve your skills
                      against an automated opponent. No other
                      player needs to join.
                    </Text>

                  </View>

                </View>

              </View>


              {/* Difficulty */}
              <View className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">

                <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                  Game difficulty
                </Text>

                <Text className="mt-1 text-xs text-gray-400 dark:text-white/30">
                  Choose the bot's difficulty level.
                </Text>

                <View className="mt-4 flex-row gap-2">

                  {DIFFICULTY_OPTIONS.map((option) => {
                    const selected =
                      difficulty === option.value;

                    return (
                      <Pressable
                        key={option.value}
                        onPress={() =>
                          setDifficulty(option.value)
                        }
                        disabled={loading}
                        className={`flex-1 items-center rounded-xl border px-2 py-3 ${
                          selected
                            ? "border-indigo-200 bg-indigo-50 dark:border-indigo-500/40 dark:bg-indigo-500/15"
                            : "border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900"
                        }`}
                      >

                        <Text
                          className={`text-sm font-semibold ${
                            selected
                              ? "text-indigo-600 dark:text-indigo-300"
                              : "text-gray-500 dark:text-white/45"
                          }`}
                        >
                          {option.label}
                        </Text>

                        <Text
                          className={`mt-1 text-[10px] ${
                            selected
                              ? "text-indigo-500 dark:text-indigo-300"
                              : "text-gray-400 dark:text-white/40"
                          }`}
                        >
                          {option.description}
                        </Text>

                      </Pressable>
                    );
                  })}

                </View>

              </View>


              {/* Duration */}
              <View className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">

                <View className="flex-row items-center gap-3">

                  <Clock3
                    size={20}
                    color="#4F46E5"
                  />

                  <View className="flex-1">

                    <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                      Match duration
                    </Text>

                    <Text className="mt-1 text-xs text-gray-400 dark:text-white/30">
                      Choose how long your practice session lasts.
                    </Text>

                  </View>

                </View>


                <View className="mt-4 flex-row gap-3">

                  {DURATION_OPTIONS.map((option) => {
                    const selected =
                      durationSeconds === option.value;

                    return (
                      <Pressable
                        key={option.value}
                        onPress={() =>
                          setDurationSeconds(option.value)
                        }
                        disabled={loading}
                        className={`flex-1 items-center rounded-xl border px-4 py-3 ${
                          selected
                            ? "border-indigo-200 bg-indigo-50 dark:border-indigo-500/40 dark:bg-indigo-500/15"
                            : "border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900"
                        }`}
                      >

                        <Text
                          className={`text-sm font-semibold ${
                            selected
                              ? "text-indigo-600 dark:text-indigo-300"
                              : "text-gray-500 dark:text-white/45"
                          }`}
                        >
                          {option.label}
                        </Text>

                      </Pressable>
                    );
                  })}

                </View>

              </View>


              {/* Practice rules */}
              <View className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">

                <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                  Practice mode
                </Text>

                <View className="mt-3 gap-2">

                  {[
                    "Your match starts immediately.",
                    "No TRBC entry fee is required.",
                    "No competitive rewards or rankings.",
                    "You can focus on improving your skills.",
                  ].map((rule, index) => (
                    <Text
                      key={index}
                      className="text-xs leading-5 text-gray-500 dark:text-white/40"
                    >
                      • {rule}
                    </Text>
                  ))}

                </View>

              </View>


              {/* Error */}
              {error && (
                <View className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-500/20 dark:bg-red-500/[0.06]">

                  <Text className="text-sm text-red-600 dark:text-red-300">
                    {error}
                  </Text>

                </View>
              )}


              {/* Create */}
              <Pressable
                onPress={handleCreatePractice}
                disabled={loading}
                className={`flex-row items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 ${
                  loading ? "opacity-60" : ""
                }`}
              >

                {loading ? (
                  <>
                    <ActivityIndicator
                      size="small"
                      color="#FFFFFF"
                    />

                    <Text className="text-sm font-semibold text-white">
                      Starting practice...
                    </Text>
                  </>
                ) : (
                  <>
                    <Text className="text-sm font-semibold text-white">
                      Start Practice
                    </Text>

                    <Bot
                      size={18}
                      color="#FFFFFF"
                    />
                  </>
                )}

              </Pressable>

            </View>

          </View>

        </View>

      </View>

    </ScrollView>
  );
}