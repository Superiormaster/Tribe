import React, { useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiRequest } from "@/utils/api";

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function FeedbackModal({
  open,
  onClose,
}: Props) {
  const [rating, setRating] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const submitFeedback = async () => {
    if (!rating) {
      Alert.alert("Feedback", "Please select a rating");
      return;
    }

    try {
      setLoading(true);

      await apiRequest("api/feedback/feedback/", {
        method: "POST",
        data: {
          rating,
          message,
        },
      });

      setRating("");
      setMessage("");
      onClose();
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Failed to send feedback");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/40 px-4">
        <View className="w-full max-w-md rounded-2xl bg-white p-5 dark:bg-gray-900">
          <Text className="text-xl font-bold text-gray-800 dark:text-gray-100">
            Share Feedback
          </Text>

          <Text className="mt-1 text-gray-500">
            How has your experience been?
          </Text>

          {/* RATINGS */}
          <View className="mt-4 gap-2">
            <Pressable
              onPress={() => setRating("very_satisfied")}
              className={`w-full rounded-xl border p-3 ${
                rating === "very_satisfied"
                  ? "border-green-500 bg-green-50 dark:bg-green-950"
                  : "border-gray-300 dark:border-gray-700"
              }`}
            >
              <Text className="text-gray-800 dark:text-gray-200">
                😊 Very Satisfied
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setRating("satisfied")}
              className={`w-full rounded-xl border p-3 ${
                rating === "satisfied"
                  ? "border-yellow-500 bg-yellow-50 dark:bg-yellow-950"
                  : "border-gray-300 dark:border-gray-700"
              }`}
            >
              <Text className="text-gray-800 dark:text-gray-200">
                🙂 Satisfied
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setRating("not_satisfied")}
              className={`w-full rounded-xl border p-3 ${
                rating === "not_satisfied"
                  ? "border-red-500 bg-red-50 dark:bg-red-950"
                  : "border-gray-300 dark:border-gray-700"
              }`}
            >
              <Text className="text-gray-800 dark:text-gray-200">
                😐 Not Satisfied
              </Text>
            </Pressable>
          </View>

          {/* MESSAGE */}
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Tell us more (optional)..."
            placeholderTextColor="#6b7280"
            multiline
            textAlignVertical="top"
            className="mt-4 h-28 w-full rounded-xl border border-gray-300 p-3 text-gray-800 dark:border-gray-700 dark:text-gray-200"
          />

          {/* ACTIONS */}
          <View className="mt-5 flex-row gap-3">
            <Pressable
              onPress={onClose}
              disabled={loading}
              className="flex-1 rounded-xl border border-gray-300 py-3 dark:border-gray-700"
            >
              <Text className="text-center font-semibold text-gray-700 dark:text-gray-300">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={submitFeedback}
              disabled={loading}
              className={`flex-1 rounded-xl bg-indigo-600 py-3 ${
                loading ? "opacity-60" : ""
              }`}
            >
              <Text className="text-center font-semibold text-white">
                {loading ? "Sending..." : "Send"}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}