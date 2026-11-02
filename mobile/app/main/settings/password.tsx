import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

import { apiRequest } from "@/utils/api";
import {
  Lock,
  Eye,
  EyeOff,
} from "lucide-react-native";

export default function ChangePasswordPage() {
  const [oldPassword, setOldPassword] =
    useState("");

  const [newPassword, setNewPassword] =
    useState("");

  const [showOld, setShowOld] =
    useState(false);

  const [showNew, setShowNew] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const handleSubmit = async () => {
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const res = await apiRequest(
        "api/users/change-password/",
        {
          method: "POST",
          data: {
            old_password: oldPassword,
            new_password: newPassword,
          },
        }
      );

      setMessage(
        res.message ||
          "Password updated successfully"
      );

      setOldPassword("");
      setNewPassword("");
    } catch (err: any) {
      setError(
        err?.error ||
          "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-white px-4 pt-20 dark:bg-gray-950">
      <View className="w-full max-w-xl self-center">
        {/* HEADER */}

        <View className="mb-6 flex-row items-center">
          <Lock
            size={20}
            color="#6b7280"
          />

          <Text className="ml-2 text-2xl font-bold text-gray-700 dark:text-gray-300">
            Change Password
          </Text>
        </View>

        {/* OLD PASSWORD */}

        <View className="relative mb-3">
          <TextInput
            value={oldPassword}
            onChangeText={setOldPassword}
            placeholder="Current password"
            placeholderTextColor="#9ca3af"
            secureTextEntry={!showOld}
            autoCapitalize="none"
            autoCorrect={false}
            className="w-full rounded-lg border border-gray-300 bg-white p-3 pr-12 text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          />

          <Pressable
            onPress={() =>
              setShowOld(!showOld)
            }
            className="absolute right-2 top-2 rounded-full p-2 active:bg-gray-100 dark:active:bg-gray-800"
          >
            {showOld ? (
              <EyeOff
                size={18}
                color="#6b7280"
              />
            ) : (
              <Eye
                size={18}
                color="#6b7280"
              />
            )}
          </Pressable>
        </View>

        {/* NEW PASSWORD */}

        <View className="relative mb-3">
          <TextInput
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="New password"
            placeholderTextColor="#9ca3af"
            secureTextEntry={!showNew}
            autoCapitalize="none"
            autoCorrect={false}
            className="w-full rounded-lg border border-gray-300 bg-white p-3 pr-12 text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          />

          <Pressable
            onPress={() =>
              setShowNew(!showNew)
            }
            className="absolute right-2 top-2 rounded-full p-2 active:bg-gray-100 dark:active:bg-gray-800"
          >
            {showNew ? (
              <EyeOff
                size={18}
                color="#6b7280"
              />
            ) : (
              <Eye
                size={18}
                color="#6b7280"
              />
            )}
          </Pressable>
        </View>

        {/* BUTTON */}

        <Pressable
          onPress={handleSubmit}
          disabled={loading}
          className="w-full rounded-lg bg-indigo-600 py-3 active:opacity-80 disabled:opacity-50"
        >
          {loading ? (
            <View className="flex-row items-center justify-center">
              <ActivityIndicator
                size="small"
                color="#ffffff"
              />

              <Text className="ml-2 font-semibold text-white">
                Updating...
              </Text>
            </View>
          ) : (
            <Text className="text-center font-semibold text-white">
              Update Password
            </Text>
          )}
        </Pressable>

        {/* FEEDBACK */}

        {message ? (
          <Text className="mt-3 text-sm text-green-600">
            {message}
          </Text>
        ) : null}

        {error ? (
          <Text className="mt-3 text-sm text-red-500">
            {error}
          </Text>
        ) : null}
      </View>
    </View>
  );
}