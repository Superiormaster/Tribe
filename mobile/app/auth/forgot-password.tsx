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

export default function ForgotPasswordPage() {
  const { push } = useNavigation();

  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleForgotPassword = async () => {
    if (loading) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const data = await apiRequest("api/users/forgot-password/", {
        method: "POST",
        data: { email },
      });

      setMessage(data.message);
    } catch (err: any) {
      setError(err?.message || "Something went wrong.");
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
            Forgot Password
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

          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Enter your email"
            placeholderTextColor="#9ca3af"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
            className="mt-4 w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />

          <Pressable
            onPress={handleForgotPassword}
            disabled={loading}
            className={[
              "mt-4 w-full items-center rounded-lg py-3",
              loading ? "bg-indigo-600/60" : "bg-indigo-600",
            ].join(" ")}
          >
            {loading ? (
              <View className="flex-row items-center">
                <ActivityIndicator size="small" color="#ffffff" />

                <Text className="ml-2 font-semibold text-white">
                  Sending...
                </Text>
              </View>
            ) : (
              <Text className="font-semibold text-white">
                Send Reset Link
              </Text>
            )}
          </Pressable>

          <View className="mt-5 flex-row items-center justify-center">
            <Text className="text-sm text-gray-500 dark:text-gray-400">
              Remembered your password?
            </Text>

            <Pressable
              onPress={() => push("/auth/login")}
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