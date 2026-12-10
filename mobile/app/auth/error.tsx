import { useEffect } from "react";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useNavigation } from "@/utils/useNavigation";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset?: () => void;
}) {
  const { replace, back } = useNavigation();
  const router = useRouter();

  useEffect(() => {
    console.error("App Error:", error);
  }, [error]);

  function handleRetry() {
    if (reset) {
      reset();
      return;
    }

    if (router.canGoBack()) {
      back();
    } else {
      replace("/");
    }
  }

  return (
    <View className="flex-1 items-center justify-center bg-white p-6 dark:bg-gray-950">
      <View className="items-center">
        <Text className="text-center text-2xl font-bold text-gray-700 dark:text-gray-200">
          Something went wrong
        </Text>

        <Text className="mt-2 text-center text-gray-500 dark:text-gray-400">
          An unexpected error occurred.
        </Text>

        <Pressable
          onPress={handleRetry}
          className="mt-5 rounded bg-indigo-600 px-4 py-2 active:opacity-80"
        >
          <Text className="font-semibold text-white">
            Try Again
          </Text>
        </Pressable>
      </View>
    </View>
  );
}