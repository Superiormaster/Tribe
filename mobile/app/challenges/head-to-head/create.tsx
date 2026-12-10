import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  ArrowLeft,
  Brain,
  CheckCircle2,
  Clock3,
  Radio,
  Shuffle,
  Users,
  X,
} from "lucide-react-native";

import type { LucideIcon } from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";
import { useLocalSearchParams } from "expo-router";

import {
  createHeadToHead,
  getHeadToHeadMatch,
} from "@/lib/challenges/headToHead";

import type {
  HeadToHeadGameType,
  HeadToHeadMatch,
} from "@/utils/types/challenges";


type GameConfig = {
  title: string;
  description: string;
  icon: LucideIcon;
};


const GAME_CONFIG: Record<
  HeadToHeadGameType,
  GameConfig
> = {
  signal: {
    title: "Signal",
    description:
      "Reaction, timing and pattern recognition.",
    icon: Radio,
  },

  memory: {
    title: "Memory",
    description:
      "Recall patterns and outplay your opponent.",
    icon: Brain,
  },

  shift: {
    title: "Shift",
    description:
      "Read the board. Plan your next move.",
    icon: Shuffle,
  },
};


function isGameType(
  value?: string | null
): value is HeadToHeadGameType {
  return (
    value === "signal" ||
    value === "memory" ||
    value === "shift"
  );
}


function getErrorMessage(
  error: unknown,
  fallback: string
) {
  return error instanceof Error
    ? error.message
    : fallback;
}


export default function HeadToHeadRoomCreatePage() {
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

  const [entryFee, setEntryFee] = useState("35");

  const [durationSeconds, setDurationSeconds] =
    useState(180);

  const [creating, setCreating] = useState(false);

  const [waiting, setWaiting] = useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(
    null
  );

  const [match, setMatch] =
    useState<HeadToHeadMatch | null>(null);

  const [difficulty, setDifficulty] = useState<
    "easy" | "medium" | "hard"
  >("medium");


  /*
   * Open match when another player joins.
   */
  const openMatch = useCallback(
    (matchId: number) => {
      if (!gameType) {
        return;
      }

      replace(
        `/challenges/head-to-head/match/${matchId}?game=${gameType}`
      );
    },
    [replace, gameType]
  );


  /*
   * Poll waiting room.
   */
  useEffect(() => {
    if (!waiting || !match?.id) {
      return;
    }

    let cancelled = false;

    const checkRoom = async () => {
      try {
        const updated = await getHeadToHeadMatch(
          match.id
        );

        if (cancelled) {
          return;
        }

        setMatch(updated);

        if (updated.player_two !== null) {
          openMatch(updated.id);
        }
      } catch (err: unknown) {
        if (cancelled) {
          return;
        }

        setError(
          getErrorMessage(
            err,
            "Unable to check the room."
          )
        );
      }
    };

    void checkRoom();

    const interval = setInterval(() => {
      void checkRoom();
    }, 3000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [
    waiting,
    match?.id,
    openMatch,
  ]);


  /*
   * Create room.
   */
  const handleCreateRoom = async () => {
    if (!gameType || creating) {
      return;
    }

    const amount = Number(entryFee);

    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setError(
        "Enter a valid TRBC entry fee."
      );
      return;
    }

    if (
      durationSeconds !== 180 &&
      durationSeconds !== 300
    ) {
      setError(
        "Choose a valid match duration."
      );
      return;
    }

    try {
      setCreating(true);
      setError(null);

      const created = await createHeadToHead({
        game_type: gameType,
        difficulty,
        entry_fee: amount,
        duration_seconds: durationSeconds,
      });

      setMatch(created);
      setWaiting(true);
    } catch (err: unknown) {
      setError(
        getErrorMessage(
          err,
          "Unable to create your room."
        )
      );
    } finally {
      setCreating(false);
    }
  };


  const handleBack = () => {
    if (creating) {
      return;
    }

    push("/challenges/head-to-head");
  };


  /*
   * Invalid route.
   */
  if (!game || !gameType) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-6 dark:bg-gray-900">
        <Text className="text-center text-sm text-gray-500 dark:text-white/50">
          Invalid head-to-head game.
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
    >
      <View className="mx-auto w-full max-w-2xl flex-1">

        {/* Top bar */}
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={handleBack}
            disabled={creating}
            accessibilityLabel="Go back"
            className={`h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800 ${
              creating ? "opacity-40" : ""
            }`}
          >
            <ArrowLeft
              size={20}
              color="#6B7280"
            />
          </Pressable>

          <Text className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-white/35">
            Create Room
          </Text>

          <View className="h-10 w-10" />
        </View>


        {/* Content */}
        <View className="flex-1 justify-center py-10">

          <View className="overflow-hidden rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">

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
                {waiting
                  ? "Waiting for an opponent"
                  : "Create your room"}
              </Text>

              <Text className="mt-3 max-w-sm text-center text-sm leading-6 text-gray-500 dark:text-white/45">
                {game.description}
              </Text>
            </View>


            {/* CREATE FORM */}
            {!waiting && (
              <View className="mt-8">

                {/* Entry fee */}
                <View className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">

                  <View className="flex-row items-center justify-between">
                    <Text className="text-sm text-gray-500 dark:text-white/45">
                      Entry fee
                    </Text>

                    <Text className="text-sm font-semibold text-gray-500 dark:text-white/50">
                      TRBC
                    </Text>
                  </View>

                  <TextInput
                    value={entryFee}
                    onChangeText={setEntryFee}
                    editable={!creating}
                    keyboardType="numeric"
                    placeholder="Enter TRBC amount"
                    placeholderTextColor="#9CA3AF"
                    className="mt-3 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-lg font-bold text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  />

                  <Text className="mt-2 text-xs leading-5 text-gray-400 dark:text-white/30">
                    Choose how many TRBC another player
                    must pay to join your room.
                  </Text>
                </View>


                {/* Entry presets */}
                <View className="mt-4 flex-row flex-wrap gap-2">
                  {[10, 25, 35, 50, 100].map(
                    (amount) => {
                      const selected =
                        entryFee === String(amount);

                      return (
                        <Pressable
                          key={amount}
                          onPress={() =>
                            setEntryFee(String(amount))
                          }
                          disabled={creating}
                          className={`rounded-xl border px-3 py-2 ${
                            selected
                              ? "border-indigo-200 bg-indigo-50 dark:border-indigo-500/40 dark:bg-indigo-500/15"
                              : "border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
                          }`}
                        >
                          <Text
                            className={`text-xs font-semibold ${
                              selected
                                ? "text-indigo-600 dark:text-indigo-300"
                                : "text-gray-500 dark:text-white/45"
                            }`}
                          >
                            {amount} TRBC
                          </Text>
                        </Pressable>
                      );
                    }
                  )}
                </View>


                {/* Difficulty */}
                <View className="mt-4 rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">

                  <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                    Game difficulty
                  </Text>

                  <Text className="mt-1 text-xs text-gray-400 dark:text-white/30">
                    Choose how challenging your match should be.
                  </Text>

                  <View className="mt-4 flex-row gap-2">
                    {[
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
                    ].map((option) => {
                      const selected =
                        difficulty === option.value;

                      return (
                        <Pressable
                          key={option.value}
                          onPress={() =>
                            setDifficulty(
                              option.value as
                                | "easy"
                                | "medium"
                                | "hard"
                            )
                          }
                          disabled={creating}
                          className={`min-w-0 flex-1 items-center rounded-xl border px-2 py-3 ${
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
                            className={`mt-1 text-center text-[10px] ${
                              selected
                                ? "text-indigo-600 dark:text-indigo-300"
                                : "text-gray-500 dark:text-white/45"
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
                <View className="mt-4 rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">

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
                        How long the actual game lasts.
                      </Text>
                    </View>
                  </View>

                  <View className="mt-4 flex-row gap-3">
                    {[
                      {
                        value: 180,
                        label: "3 minutes",
                      },
                      {
                        value: 300,
                        label: "5 minutes",
                      },
                    ].map((option) => {
                      const selected =
                        durationSeconds === option.value;

                      return (
                        <Pressable
                          key={option.value}
                          onPress={() =>
                            setDurationSeconds(option.value)
                          }
                          disabled={creating}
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


                {/* Room explanation */}
                <View className="mt-4 rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">

                  <View className="flex-row items-start gap-3">
                    <Users
                      size={20}
                      color="#4F46E5"
                    />

                    <View className="flex-1">
                      <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                        Public waiting room
                      </Text>

                      <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/35">
                        Your room will appear to other
                        players looking for a{" "}
                        {game.title} match. When someone
                        joins, the match becomes ready.
                      </Text>
                    </View>
                  </View>
                </View>


                {/* Error */}
                {error && (
                  <View className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-500/20 dark:bg-red-500/[0.06]">
                    <Text className="text-sm text-red-600 dark:text-red-300">
                      {error}
                    </Text>
                  </View>
                )}


                {/* Create */}
                <Pressable
                  onPress={handleCreateRoom}
                  disabled={creating}
                  className={`mt-4 min-h-12 w-full flex-row items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 ${
                    creating ? "opacity-60" : ""
                  }`}
                >
                  {creating ? (
                    <>
                      <ActivityIndicator
                        size="small"
                        color="#FFFFFF"
                      />

                      <Text className="text-sm font-semibold text-white">
                        Creating room...
                      </Text>
                    </>
                  ) : (
                    <>
                      <Text className="text-sm font-semibold text-white">
                        Create waiting room
                      </Text>

                      <Users
                        size={16}
                        color="#FFFFFF"
                      />
                    </>
                  )}
                </Pressable>

              </View>
            )}


            {/* WAITING */}
            {waiting && (
              <View className="mt-10 items-center">

                <View className="flex-row items-center gap-2">
                  {[1, 2, 3].map((item) => (
                    <View
                      key={item}
                      className="h-2.5 w-2.5 rounded-full bg-indigo-500"
                    />
                  ))}
                </View>

                <View className="mt-6 flex-row items-center justify-center gap-2">
                  <ActivityIndicator
                    size="small"
                    color="#4F46E5"
                  />

                  <Text className="text-sm text-gray-500 dark:text-white/50">
                    Waiting for another player...
                  </Text>
                </View>


                <View className="mt-8 w-full max-w-sm rounded-2xl border border-gray-200 bg-gray-50 px-4 py-4 dark:border-gray-700 dark:bg-gray-800">

                  <View className="flex-row items-center justify-center gap-2">
                    <CheckCircle2
                      size={16}
                      color="#059669"
                    />

                    <Text className="text-xs text-gray-500 dark:text-white/40">
                      Room created
                    </Text>
                  </View>

                  {match?.entry_fee && (
                    <Text className="mt-2 text-center text-xs text-gray-400 dark:text-white/25">
                      Entry: {match.entry_fee} TRBC
                    </Text>
                  )}

                  <Text className="mt-2 text-center text-xs text-gray-400 dark:text-white/25">
                    Duration:{" "}
                    {durationSeconds === 180
                      ? "3 minutes"
                      : "5 minutes"}
                  </Text>
                </View>


                {error && (
                  <View className="mt-6 w-full rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-500/20 dark:bg-red-500/[0.06]">
                    <Text className="text-sm text-red-600 dark:text-red-300">
                      {error}
                    </Text>
                  </View>
                )}


                <Pressable
                  onPress={() =>
                    push("/challenges/head-to-head")
                  }
                  disabled={loading}
                  className={`mt-8 min-h-12 w-full max-w-xs flex-row items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-5 py-3 dark:border-gray-700 dark:bg-gray-800 ${
                    loading ? "opacity-50" : ""
                  }`}
                >
                  <X
                    size={16}
                    color="#6B7280"
                  />

                  <Text className="text-sm font-medium text-gray-500 dark:text-white/60">
                    Leave room
                  </Text>
                </Pressable>

                <Text className="mt-6 text-center text-xs leading-5 text-gray-400 dark:text-white/20">
                  Your room is visible to other players
                  while it is waiting for an opponent.
                </Text>

              </View>
            )}

          </View>
        </View>
      </View>
    </ScrollView>
  );
}