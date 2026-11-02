import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Eye, EyeOff } from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";
import { apiRequest } from "@/utils/api";

export default function ResetPasswordPage() {
  const { push } = useNavigation();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirm, setShowConfirm] =
    useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const searchParams =
    useLocalSearchParams<{
      token?: string;
      uid?: string;
    }>();

  const token =
    typeof searchParams.token === "string"
      ? searchParams.token
      : undefined;

  const uid =
    typeof searchParams.uid === "string"
      ? searchParams.uid
      : undefined;

  const handleReset = async () => {
    if (loading) return;

    setError("");
    setMessage("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (!token || !uid) {
      setError("Invalid or missing token");
      return;
    }

    setLoading(true);

    try {
      const data = await apiRequest(
        "api/users/reset-password/",
        {
          method: "POST",
          data: {
            password,
            uid,
            token,
          },
        }
      );

      setMessage(data.message);

      setTimeout(() => {
        push("/auth/login");
      }, 2000);
    } catch (err: any) {
      setError(
        err?.message ||
          "Failed to reset password"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: 24,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full self-center rounded-2xl bg-white px-5 py-4 shadow-xl dark:bg-gray-900">
          <Text className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Reset Password
          </Text>

          {message ? (
            <View className="mt-4 rounded-lg bg-green-100 px-3 py-2 dark:bg-green-950">
              <Text className="text-sm text-green-600 dark:text-green-400">
                {message}
              </Text>
            </View>
          ) : null}

          {error ? (
            <View className="mt-4 rounded-lg bg-red-100 px-3 py-2 dark:bg-red-950">
              <Text className="text-sm text-red-600 dark:text-red-400">
                {error}
              </Text>
            </View>
          ) : null}

          {/* New Password */}

          <View className="relative mt-4">
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="New Password"
              placeholderTextColor="#9ca3af"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              className="w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 pr-12 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />

            <Pressable
              onPress={() =>
                setShowPassword(
                  (value) => !value
                )
              }
              disabled={loading}
              className="absolute right-0 top-0 h-12 w-12 items-center justify-center"
            >
              {showPassword ? (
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

          {/* Confirm Password */}

          <View className="relative mt-4">
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Confirm Password"
              placeholderTextColor="#9ca3af"
              secureTextEntry={!showConfirm}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              className="w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 pr-12 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />

            <Pressable
              onPress={() =>
                setShowConfirm(
                  (value) => !value
                )
              }
              disabled={loading}
              className="absolute right-0 top-0 h-12 w-12 items-center justify-center"
            >
              {showConfirm ? (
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

          {/* Submit */}

          <Pressable
            onPress={handleReset}
            disabled={loading}
            className={[
              "mt-4 w-full items-center rounded-lg py-3",
              loading
                ? "bg-indigo-600/60"
                : "bg-indigo-600",
            ].join(" ")}
          >
            {loading ? (
              <View className="flex-row items-center">
                <ActivityIndicator
                  size="small"
                  color="#ffffff"
                />

                <Text className="ml-2 font-semibold text-white">
                  Resetting...
                </Text>
              </View>
            ) : (
              <Text className="font-semibold text-white">
                Reset Password
              </Text>
            )}
          </Pressable>

          {/* Login */}

          <View className="mt-5 flex-row items-center justify-center">
            <Text className="text-sm text-gray-500 dark:text-gray-400">
              Remembered your password?
            </Text>

            <Pressable
              onPress={() =>
                push("/auth/login")
              }
              disabled={loading}
              className="ml-1"
            >
              <Text className="text-sm text-indigo-600 dark:text-indigo-400">
                Login
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}