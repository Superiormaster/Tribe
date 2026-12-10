import { useContext } from "react";

import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import { useLocalSearchParams } from "expo-router";

import { useNavigation } from "@/utils/useNavigation";

import { UserContext } from "@/components/UserContext";
import PracticeMatchScreen from "@/components/challenges/head-to-head/PracticeMatchScreen";

export default function PracticeMatchPage() {
  const { matchId: routeMatchId } =
    useLocalSearchParams<{
      matchId?: string | string[];
    }>();
  
  const routeId = Array.isArray(routeMatchId)
    ? routeMatchId[0]
    : routeMatchId;

  const { replace } = useNavigation();

  const userContext = useContext(UserContext);

  const user = userContext?.user;
  const authLoading = userContext?.loadingUser ?? true;

  const numericMatchId = Number(routeId);

  const isValidMatchId =
    Number.isSafeInteger(numericMatchId) &&
    numericMatchId > 0;

  const goToChallenges = () => {
    replace("/challenges/head-to-head");
  };

  if (authLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900">
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  if (!user?.id) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-5 dark:bg-gray-900">
        <View className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <Text className="text-center text-lg font-semibold text-gray-900 dark:text-white">
            Authentication required
          </Text>

          <Text className="mt-2 text-center text-sm text-gray-500 dark:text-white/40">
            Please sign in to continue your practice match.
          </Text>

          <Pressable
            onPress={goToChallenges}
            className="mt-6 items-center rounded-xl bg-indigo-600 px-5 py-3"
          >
            <Text className="text-sm font-semibold text-white">
              Back to Head-to-Head
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (!isValidMatchId) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-5 dark:bg-gray-900">
        <View className="items-center">
          <Text className="text-lg font-semibold text-gray-900 dark:text-white">
            Invalid practice match
          </Text>

          <Text className="mt-2 text-center text-sm text-gray-500 dark:text-white/40">
            The practice match ID is invalid.
          </Text>

          <Pressable
            onPress={goToChallenges}
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-3"
          >
            <Text className="text-sm font-semibold text-white">
              Back to Head-to-Head
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      <View className="w-full flex-1 px-3 py-4">
        <PracticeMatchScreen
          matchId={numericMatchId}
          currentUserId={Number(user.id)}
          onBack={goToChallenges}
          onContinue={goToChallenges}
          onPlayAgain={() =>
            replace(
              `/challenges/head-to-head/practice/create?game_type=${encodeURIComponent(
                "signal"
              )}`
            )
          }
        />
      </View>
    </View>
  );
}