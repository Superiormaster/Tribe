import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { apiRequest } from "@/utils/api";

export default function FeedbackPage() {
  const [rating, setRating] =
    useState("");

  const [message, setMessage] =
    useState("");

  const handleRating = (
    value: string,
  ) => {
    setRating((prev) =>
      prev === value ? "" : value,
    );
  };

  const submitFeedback =
    async () => {
      if (!rating) {
        Alert.alert(
          "Rating required",
          "Please select a rating",
        );
        return;
      }

      try {
        await apiRequest(
          "api/feedback/feedback/",
          {
            method: "POST",
            data: {
              rating,
              message,
            },
          },
        );

        Alert.alert(
          "Thank you!",
          "Thank you for your feedback!",
        );

        setRating("");
        setMessage("");
      } catch (err) {
        console.error(err);

        Alert.alert(
          "Error",
          "Failed to submit feedback",
        );
      }
    };

  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 80,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={
          false
        }
      >
        <View className="w-full max-w-2xl self-center">
          {/* HEADER */}

          <Text className="text-2xl font-bold text-gray-700 dark:text-gray-300">
            Feedback
          </Text>

          <Text className="mt-2 text-gray-500 dark:text-gray-400">
            Tell us how your experience
            with Tribe has been.
          </Text>

          {/* RATINGS */}

          <View className="mt-6 gap-3">
            {/* VERY SATISFIED */}

            <Pressable
              onPress={() =>
                handleRating(
                  "very_satisfied",
                )
              }
              className={`w-full rounded-xl border p-4 active:opacity-80 ${
                rating ===
                "very_satisfied"
                  ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950"
                  : "border-gray-300 dark:border-gray-700"
              }`}
            >
              <View className="flex-row items-center">
                <Text className="text-2xl">
                  😊
                </Text>

                <Text className="ml-3 text-gray-700 dark:text-gray-300">
                  Very Satisfied
                </Text>
              </View>
            </Pressable>

            {/* SATISFIED */}

            <Pressable
              onPress={() =>
                handleRating(
                  "satisfied",
                )
              }
              className={`w-full rounded-xl border p-4 active:opacity-80 ${
                rating === "satisfied"
                  ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950"
                  : "border-gray-300 dark:border-gray-700"
              }`}
            >
              <View className="flex-row items-center">
                <Text className="text-2xl">
                  🙂
                </Text>

                <Text className="ml-3 text-gray-700 dark:text-gray-300">
                  Satisfied
                </Text>
              </View>
            </Pressable>

            {/* NOT SATISFIED */}

            <Pressable
              onPress={() =>
                handleRating(
                  "not_satisfied",
                )
              }
              className={`w-full rounded-xl border p-4 active:opacity-80 ${
                rating ===
                "not_satisfied"
                  ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950"
                  : "border-gray-300 dark:border-gray-700"
              }`}
            >
              <View className="flex-row items-center">
                <Text className="text-2xl">
                  😐
                </Text>

                <Text className="ml-3 text-gray-700 dark:text-gray-300">
                  Not Satisfied
                </Text>
              </View>
            </Pressable>
          </View>

          {/* MESSAGE */}

          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Tell us more..."
            placeholderTextColor="#6b7280"
            multiline
            textAlignVertical="top"
            className="mt-5 min-h-[160px] w-full rounded-xl border border-indigo-600 bg-gray-200 p-4 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
          />

          {/* SUBMIT */}

          <Pressable
            onPress={submitFeedback}
            disabled={!rating}
            className={`mt-5 w-full items-center rounded-xl py-3 ${
              !rating
                ? "bg-gray-400"
                : "bg-indigo-600 active:bg-indigo-700"
            }`}
          >
            <Text className="font-semibold text-white">
              Submit Feedback
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}