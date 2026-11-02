import { useEffect } from "react";
import {
  RefreshCcw,
  AlertTriangle,
  ArrowLeft,
} from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { useNavigation } from "@/utils/useNavigation";

export default function ErrorState({
  error,
  onRetry,
}: {
  error: any;
  onRetry: () => void | Promise<void>;
}) {
  const navigation = useNavigation();

  useEffect(() => {
    console.error(
      "Monetization page error:",
      error
    );
  }, [error]);

  const handleBackHome = () => {
    navigation.push("/main/home");
  };

  return (
    <View className="min-h-screen flex-1 items-center justify-center bg-gray-300 px-6 dark:bg-gray-800">
      <View className="w-full max-w-md items-center">
        {/* Error Icon */}
        <View className="mb-6 h-16 w-16 items-center justify-center rounded-full bg-indigo-600 dark:bg-[#FFD84D]/10">
          <AlertTriangle
            size={32}
            color="#FFD84D"
            strokeWidth={1.8}
          />
        </View>

        {/* Title */}
        <Text className="text-center text-2xl font-semibold tracking-tight text-gray-700 dark:text-white">
          Something went wrong
        </Text>

        {/* Description */}
        <Text className="mt-3 text-center text-sm leading-6 text-gray-600 dark:text-white/50">
          We couldn't load your monetization dashboard right now.
          Your earnings and wallet data are safe. Please try again.
        </Text>

        {/* Actions */}
        <View className="mt-8 w-full gap-3">
          {/* Retry */}
          <Pressable
            onPress={onRetry}
            className="h-11 flex-row items-center justify-center gap-2 rounded-xl bg-[#FFD84D] px-5 active:bg-[#FFE066]"
          >
            <RefreshCcw
              size={16}
              color="#000000"
            />

            <Text className="text-sm font-semibold text-black">
              Try again
            </Text>
          </Pressable>

          {/* Back Home */}
          <Pressable
            onPress={handleBackHome}
            className="h-11 flex-row items-center justify-center gap-2 rounded-xl border border-white/10 bg-gray-500 px-5 dark:bg-white/[0.03] active:bg-white/[0.07]"
          >
            <ArrowLeft
              size={16}
              color="#FFFFFF"
            />

            <Text className="text-sm font-medium text-gray-100 dark:text-white">
              Back home
            </Text>
          </Pressable>
        </View>

        {/* Error Reference */}
        {error?.digest && (
          <Text className="mt-8 text-center text-xs text-white/20">
            Error reference: {String(error.digest)}
          </Text>
        )}
      </View>
    </View>
  );
}