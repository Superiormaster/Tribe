import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { apiRequest } from "@/utils/api";
import {
  UserX,
  AlertTriangle,
} from "lucide-react-native";

export default function DeactivateAccountPage() {
  const [loading, setLoading] =
    useState(false);

  const [confirmed, setConfirmed] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const handleDeactivate =
    async () => {
      setLoading(true);
      setMessage("");
      setError("");

      try {
        const res =
          await apiRequest(
            "api/users/deactivate/",
            {
              method: "POST",
            },
          );

        setMessage(
          res.message ||
            "Account deactivated successfully",
        );
      } catch (err: any) {
        setError(
          err?.error ||
            "Failed to deactivate account",
        );
      } finally {
        setLoading(false);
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
        showsVerticalScrollIndicator={
          false
        }
      >
        <View className="w-full max-w-xl self-center">
          {/* HEADER */}

          <View className="mb-4 flex-row items-center">
            <UserX
              size={20}
              color="#6b7280"
            />

            <Text className="ml-2 text-2xl font-bold text-gray-700 dark:text-gray-300">
              Deactivate Account
            </Text>
          </View>

          {/* WARNING BOX */}

          <View className="mb-6 flex-row rounded-lg bg-red-50 p-4 dark:bg-red-900/20">
            <View className="mr-3">
              <AlertTriangle
                size={22}
                color="#ef4444"
              />
            </View>

            <View className="flex-1">
              <Text className="text-sm text-red-600 dark:text-red-300">
                Deactivating your account
                will:
              </Text>

              <View className="mt-2">
                <Text className="mb-1 text-sm text-red-600 dark:text-red-300">
                  • Hide your profile from
                  discovery
                </Text>

                <Text className="mb-1 text-sm text-red-600 dark:text-red-300">
                  • Disable interactions
                </Text>

                <Text className="text-sm text-red-600 dark:text-red-300">
                  • Log you out of active
                  sessions
                </Text>
              </View>
            </View>
          </View>

          {/* CONFIRM CHECKBOX */}

          <Pressable
            onPress={() =>
              setConfirmed(
                !confirmed,
              )
            }
            className="mb-4 flex-row items-start active:opacity-70"
          >
            <View
              className={`mr-2 mt-0.5 h-5 w-5 items-center justify-center rounded border ${
                confirmed
                  ? "border-red-600 bg-red-600"
                  : "border-gray-400 bg-white dark:border-gray-600 dark:bg-gray-900"
              }`}
            >
              {confirmed && (
                <Text className="text-xs font-bold text-white">
                  ✓
                </Text>
              )}
            </View>

            <Text className="flex-1 text-sm text-gray-700 dark:text-gray-300">
              I understand this action
              is temporary and can affect
              my account visibility.
            </Text>
          </Pressable>

          {/* BUTTON */}

          <Pressable
            onPress={
              handleDeactivate
            }
            disabled={
              !confirmed ||
              loading
            }
            className={`w-full items-center rounded-lg py-3 ${
              !confirmed ||
              loading
                ? "bg-gray-400"
                : "bg-red-600 active:bg-red-700"
            }`}
          >
            {loading ? (
              <View className="flex-row items-center">
                <ActivityIndicator
                  size="small"
                  color="#ffffff"
                />

                <Text className="ml-2 font-medium text-white">
                  Processing...
                </Text>
              </View>
            ) : (
              <Text className="font-medium text-white">
                Deactivate Account
              </Text>
            )}
          </Pressable>

          {/* FEEDBACK */}

          {message && (
            <Text className="mt-3 text-sm text-green-600">
              {message}
            </Text>
          )}

          {error && (
            <Text className="mt-3 text-sm text-red-500">
              {error}
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}