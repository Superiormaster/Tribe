import { useEffect } from "react";
import {
  Pressable,
  Text,
  View,
} from "react-native";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & {
    digest?: string;
  };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(
      "App Error:",
      error,
    );
  }, [error]);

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
          onPress={reset}
          className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 active:bg-indigo-700"
        >
          <Text className="font-semibold text-white">
            Try Again
          </Text>
        </Pressable>
      </View>
    </View>
  );
}