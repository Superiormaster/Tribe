import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { apiRequest } from "@/utils/api";
import { useNavigation } from "@/utils/useNavigation";
import AppLink from "@/components/AppLink";

export default function RequestTribePage() {
  const { push } = useNavigation();

  const [name, setName] =
    useState("");

  const [description, setDescription] =
    useState("");

  const [reason, setReason] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const [tribeRequest, setTribeRequest] =
    useState<any>(null);

  const submit = async () => {
    setError("");
    setMessage("");

    if (!name.trim()) {
      setError(
        "Tribe name is required."
      );
      return;
    }

    if (!description.trim()) {
      setError(
        "Please describe the tribe."
      );
      return;
    }

    if (!reason.trim()) {
      setError(
        "Please tell us why this tribe should exist."
      );
      return;
    }

    try {
      setLoading(true);

      const response =
        await apiRequest(
          "api/tribe-requests/",
          {
            method: "POST",
            data: {
              name,
              description,
              request_reason: reason,
            },
          }
        );

      setTribeRequest(response);

      setMessage(
        "Your tribe request has been submitted successfully."
      );

      setName("");
      setDescription("");
      setReason("");

      setTimeout(() => {
        if (response?.id) {
          push(
            `/main/tribe_request/${response.id}`
          );
        }
      }, 1500);
    } catch (err: any) {
      console.error(err);

      if (err?.response?.data) {
        const data =
          err.response.data;

        const firstError =
          Object.values(data)[0];

        if (
          Array.isArray(firstError)
        ) {
          setError(
            String(firstError[0])
          );
        } else {
          setError(
            "Unable to submit request."
          );
        }
      } else {
        setError(
          "Something went wrong."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 my-16 bg-white dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 64,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-2xl self-center">
          <View className="rounded-3xl border border-indigo-600 bg-white px-6 py-5 dark:border-gray-300 dark:bg-gray-900">
            {/* HEADER */}

            <View className="mb-8 flex-row items-center justify-between">
              <Text className="flex-1 text-3xl font-bold text-gray-700 dark:text-gray-200">
                Request a Tribe
              </Text>

              <AppLink
                href="/main/tribe_request/history"
                className="ml-3 rounded-full bg-green-500 px-3 py-1"
              >
                <Text className="text-sm font-medium text-white">
                  Tribe Request
                </Text>
              </AppLink>
            </View>

            <Text className="mt-2 text-gray-500">
              Can't find the tribe you're
              looking for? Send a request to
              our admins.
            </Text>

            {/* SUCCESS MESSAGE */}

            {message ? (
              <View className="mt-5 rounded-xl bg-green-100 p-3">
                <Text className="text-green-700">
                  {message}
                </Text>
              </View>
            ) : null}

            {/* ERROR MESSAGE */}

            {error ? (
              <View className="mt-5 rounded-xl bg-red-100 p-3">
                <Text className="text-red-700">
                  {error}
                </Text>
              </View>
            ) : null}

            {/* FORM */}

            <View className="mt-8">
              {/* TRIBE NAME */}

              <View className="mb-5">
                <Text className="font-medium text-gray-700 dark:text-gray-200">
                  Tribe Name
                </Text>

                <TextInput
                  value={name}
                  onChangeText={(value) => {
                    if (value.length <= 100) {
                      setName(value);
                    }
                  }}
                  maxLength={100}
                  placeholder="e.g Football"
                  placeholderTextColor="#9ca3af"
                  className="mt-2 rounded-xl border border-gray-300 bg-transparent px-3 py-3 text-gray-700 dark:border-gray-700 dark:text-gray-200"
                />

                <Text className="mt-1 text-right text-xs text-gray-500">
                  {name.length}/100
                </Text>
              </View>

              {/* DESCRIPTION */}

              <View className="mb-5">
                <Text className="font-medium text-gray-700 dark:text-gray-200">
                  Tribe Description
                </Text>

                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={5}
                  textAlignVertical="top"
                  placeholder="Describe what this tribe is about..."
                  placeholderTextColor="#9ca3af"
                  className="mt-2 min-h-[120px] rounded-xl border border-gray-300 bg-transparent px-3 py-3 text-gray-700 dark:border-gray-700 dark:text-gray-200"
                />

                <Text className="mt-1 text-right text-xs text-gray-500">
                  {description.length}
                </Text>
              </View>

              {/* REASON */}

              <View className="mb-5">
                <Text className="font-medium text-gray-700 dark:text-gray-200">
                  Why should this tribe
                  exist?
                </Text>

                <TextInput
                  value={reason}
                  onChangeText={setReason}
                  multiline
                  numberOfLines={6}
                  textAlignVertical="top"
                  placeholder="Explain why this tribe would benefit the app..."
                  placeholderTextColor="#9ca3af"
                  className="mt-2 min-h-[144px] rounded-xl border border-gray-300 bg-transparent px-3 py-3 text-gray-700 dark:border-gray-700 dark:text-gray-200"
                />

                <Text className="mt-1 text-right text-xs text-gray-500">
                  {reason.length}
                </Text>
              </View>

              {/* SUBMIT */}

              <Pressable
                onPress={submit}
                disabled={loading}
                className={`w-full flex-row items-center justify-center rounded-xl bg-indigo-600 py-3 ${
                  loading
                    ? "opacity-50"
                    : "active:opacity-80"
                }`}
              >
                {loading ? (
                  <>
                    <ActivityIndicator
                      size="small"
                      color="#ffffff"
                    />

                    <Text className="ml-2 font-semibold text-white">
                      Submitting...
                    </Text>
                  </>
                ) : (
                  <Text className="font-semibold text-white">
                    Submit Tribe Request
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}