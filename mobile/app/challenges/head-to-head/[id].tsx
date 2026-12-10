import {
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";

import {
  ArrowLeft,
  Clock3,
  Coins,
  Swords,
  Trophy,
  Users,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import {
  getHeadToHeadChallenge,
  joinHeadToHead,
} from "@/lib/challenges";

import type {
  HeadToHeadGameType,
} from "@/utils/types/challenges";


interface HeadToHeadChallenge {
  id: number;
  title: string;
  slug?: string;
  description?: string;
  challenge_type: string;
  game_type?: HeadToHeadGameType | null;
  difficulty?: string | null;
  status?: string | null;
  entry_fee?: string | number | null;
  prize_pool?: string | number | null;
  max_participants?: number | null;
  min_participants?: number | null;
  starts_at?: string | null;
  ends_at?: string | null;
  duration_seconds?: number | null;
  prize_rules?: unknown;
  participant_count?: number;
}


const GAME_NAMES: Record<HeadToHeadGameType, string> = {
  signal: "Signal",
  memory: "Memory",
  shift: "Shift",
};


const GAME_DESCRIPTIONS: Record<HeadToHeadGameType, string> = {
  signal:
    "Compete head-to-head in Signal and prove who can react and make the right decisions first.",

  memory:
    "Challenge another player in Memory and test your ability to remember and respond accurately.",

  shift:
    "Face another player in Shift and compete through fast strategic decisions.",
};


function formatDate(value?: string | null) {
  if (!value) {
    return "Not specified";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not specified";
  }

  return date.toLocaleString();
}


function formatDuration(seconds?: number | null) {
  if (!seconds || seconds <= 0) {
    return "Varies by game";
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes > 0 && remainingSeconds > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }

  if (minutes > 0) {
    return `${minutes}m`;
  }

  return `${remainingSeconds}s`;
}


function formatAmount(value?: string | number | null) {
  if (value === null || value === undefined) {
    return "0";
  }

  return Number(value).toLocaleString();
}


function InfoCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View className="min-w-0 flex-1 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">

      {icon}

      <Text className="mt-3 text-xs text-gray-400 dark:text-white/50">
        {label}
      </Text>

      <Text
        numberOfLines={2}
        className="mt-1 font-semibold text-gray-900 dark:text-white"
      >
        {value}
      </Text>

    </View>
  );
}


export default function HeadToHeadChallengePage() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const { back, push } = useNavigation();

  const [challenge, setChallenge] =
    useState<HeadToHeadChallenge | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [joining, setJoining] =
    useState(false);

  const [error, setError] =
    useState("");


  useEffect(() => {
    if (!id) return;
  
    const loadChallenge = async () => {
      try {
        setLoading(true);
  
        const challengeId = Number(id);

        if (!Number.isInteger(challengeId) || challengeId <= 0) {
          return;
        }

        const data = await getHeadToHeadChallenge(challengeId);
        setChallenge(data);
      } catch (error) {
        console.error("Failed to load challenge:", error);
      } finally {
        setLoading(false);
      }
    };
  
    loadChallenge();
  }, [id]);


  async function handleJoin() {
    if (!challenge || !challenge.game_type || joining) {
      return;
    }

    try {
      setJoining(true);
      setError("");

      const match = await joinHeadToHead(
        challenge.id
      );

      push(
        `/challenges/head-to-head/match/${match.id}?game=${challenge.game_type}`
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to join the head-to-head."
      );
    } finally {
      setJoining(false);
    }
  }


  if (loading) {
    return (
      <ScrollView
        className="flex-1 bg-gray-50 dark:bg-gray-900"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingVertical: 32,
        }}
      >
        <View className="mx-auto w-full max-w-3xl">

          <Pressable
            onPress={() => back()}
            className="mb-6 flex-row items-center gap-2 self-start"
          >
            <ArrowLeft
              size={16}
              color="#6B7280"
            />

            <Text className="text-sm text-gray-500 dark:text-white/60">
              Back
            </Text>
          </Pressable>


          <View className="min-h-[300px] items-center justify-center rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">

            <View className="flex-row items-center gap-3">

              <ActivityIndicator
                size="small"
                color="#4F46E5"
              />

              <Text className="text-sm text-gray-500 dark:text-white/60">
                Loading challenge...
              </Text>

            </View>

          </View>

        </View>
      </ScrollView>
    );
  }


  if (error || !challenge) {
    return (
      <ScrollView
        className="flex-1 bg-gray-50 dark:bg-gray-900"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingVertical: 32,
        }}
      >
        <View className="mx-auto w-full max-w-3xl">

          <Pressable
            onPress={() => back()}
            className="mb-6 flex-row items-center gap-2 self-start"
          >
            <ArrowLeft
              size={16}
              color="#6B7280"
            />

            <Text className="text-sm text-gray-500 dark:text-white/60">
              Back
            </Text>
          </Pressable>


          <View className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">

            <Text className="text-xl font-semibold text-gray-900 dark:text-white">
              Challenge unavailable
            </Text>

            <Text className="mt-2 text-sm text-gray-500 dark:text-white/60">
              {error ||
                "This head-to-head challenge could not be found."}
            </Text>

          </View>

        </View>
      </ScrollView>
    );
  }


  const gameType = challenge.game_type;

  const gameName =
    gameType && gameType in GAME_NAMES
      ? GAME_NAMES[gameType]
      : "Head to Head";


  const unavailable =
    !gameType ||
    challenge.status === "completed" ||
    challenge.status === "cancelled" ||
    challenge.status === "expired";


  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 48,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mx-auto w-full max-w-3xl">

        {/* Back */}
        <Pressable
          onPress={() => back()}
          className="mb-6 flex-row items-center gap-2 self-start"
        >
          <ArrowLeft
            size={16}
            color="#6B7280"
          />

          <Text className="text-sm text-gray-500 dark:text-white/60">
            Back
          </Text>
        </Pressable>


        <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">

          {/* Header */}
          <View className="flex-row items-start justify-between gap-4">

            <View className="min-w-0 flex-1">

              <View className="mb-3 flex-row items-center gap-2 self-start rounded-full border border-gray-200 bg-gray-50 px-3 py-1 dark:border-gray-700 dark:bg-gray-800">

                <Swords
                  size={14}
                  color="#4F46E5"
                />

                <Text className="text-xs font-medium text-gray-500 dark:text-white/60">
                  Head to Head
                </Text>

              </View>

              <Text className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                {challenge.title}
              </Text>

              <Text className="mt-2 text-sm text-gray-400 dark:text-white/40">
                Challenge ID #{challenge.id}
              </Text>

            </View>


            {challenge.status && (
              <View className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 dark:border-gray-700 dark:bg-gray-800">

                <Text className="text-xs font-medium capitalize text-gray-500 dark:text-white/60">
                  {challenge.status.toLowerCase()}
                </Text>

              </View>
            )}

          </View>


          {/* Game */}
          <View className="mt-8 rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">

            <Text className="text-xs font-medium uppercase tracking-wider text-gray-400 dark:text-white/50">
              Game
            </Text>

            <Text className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {gameName}
            </Text>

            {gameType && (
              <Text className="mt-2 text-sm leading-6 text-gray-500 dark:text-white/60">
                {GAME_DESCRIPTIONS[gameType]}
              </Text>
            )}

          </View>


          {/* Description */}
          {challenge.description && (
            <View className="mt-6">

              <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                About this challenge
              </Text>

              <Text className="mt-2 text-sm leading-6 text-gray-500 dark:text-white/60">
                {challenge.description}
              </Text>

            </View>
          )}


          {/* Information */}
          <View className="mt-6 flex-row flex-wrap gap-3">

            <InfoCard
              icon={
                <Coins
                  size={20}
                  color="#4F46E5"
                />
              }
              label="Base Entry"
              value={`${formatAmount(challenge.entry_fee)} TRBC`}
            />

            <InfoCard
              icon={
                <Trophy
                  size={20}
                  color="#4F46E5"
                />
              }
              label="Prize Pool"
              value={`${formatAmount(challenge.prize_pool)} TRBC`}
            />

            <InfoCard
              icon={
                <Clock3
                  size={20}
                  color="#4F46E5"
                />
              }
              label="Duration"
              value={formatDuration(
                challenge.duration_seconds
              )}
            />

            <InfoCard
              icon={
                <Users
                  size={20}
                  color="#4F46E5"
                />
              }
              label="Players"
              value="2 players"
            />

          </View>


          {/* Difficulty */}
          {challenge.difficulty && (
            <View className="mt-6 flex-row items-center justify-between rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-800">

              <Text className="text-sm text-gray-500 dark:text-white/60">
                Difficulty
              </Text>

              <Text className="text-sm font-semibold capitalize text-gray-900 dark:text-white">
                {challenge.difficulty}
              </Text>

            </View>
          )}


          {/* Schedule */}
          <View className="mt-6 gap-3 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">

            <View className="flex-row items-center justify-between gap-4">

              <Text className="text-sm text-gray-500 dark:text-white/60">
                Starts
              </Text>

              <Text className="flex-1 text-right text-sm font-medium text-gray-900 dark:text-white">
                {formatDate(challenge.starts_at)}
              </Text>

            </View>

            <View className="flex-row items-center justify-between gap-4">

              <Text className="text-sm text-gray-500 dark:text-white/60">
                Ends
              </Text>

              <Text className="flex-1 text-right text-sm font-medium text-gray-900 dark:text-white">
                {formatDate(challenge.ends_at)}
              </Text>

            </View>

          </View>


          {/* Join */}
          <View className="mt-8">

            <Pressable
              onPress={handleJoin}
              disabled={unavailable || joining}
              className={`flex-row items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 ${
                unavailable || joining
                  ? "opacity-50"
                  : ""
              }`}
            >

              {joining ? (
                <>
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />

                  <Text className="text-sm font-semibold text-white">
                    Joining...
                  </Text>
                </>
              ) : (
                <>
                  <Swords
                    size={20}
                    color="#FFFFFF"
                  />

                  <Text className="text-sm font-semibold text-white">
                    {unavailable
                      ? "Challenge unavailable"
                      : "Join Head to Head"}
                  </Text>
                </>
              )}

            </Pressable>


            {!unavailable && !error && (
              <Text className="mt-3 text-center text-xs leading-5 text-gray-400 dark:text-white/50">
                Join the current waiting match for this challenge.
              </Text>
            )}


            {error !== "" && (
              <Text className="mt-3 text-center text-xs leading-5 text-red-600 dark:text-red-400">
                {error}
              </Text>
            )}

          </View>

        </View>

      </View>
    </ScrollView>
  );
}