import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Eye, EyeOff } from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";
import { apiRequest } from "@/utils/api";

export default function RegisterPage() {
  const { push } = useNavigation();

  const [username, setUsername] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirm, setShowConfirm] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function validatePassword(password: string) {
    if (password.length < 8) {
      return "Password must be at least 8 characters";
    }

    if (!/[A-Z]/.test(password)) {
      return "Password must include an uppercase letter";
    }

    if (!/[a-z]/.test(password)) {
      return "Password must include a lowercase letter";
    }

    if (!/\d/.test(password)) {
      return "Password must include a number";
    }

    return null;
  }

  const handleRegister = async () => {
    if (loading) return;

    const passwordError =
      validatePassword(password);

    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await apiRequest("api/users/register/", {
        method: "POST",
        data: {
          username,
          email,
          password,
        },
      });

      push(
        `/auth/verify-email?email=${encodeURIComponent(
          email
        )}`
      );
    } catch (err: any) {
      console.log(err);

      if (err?.username) {
        setError(err.username[0]);
      } else if (err?.email) {
        setError(err.email[0]);
      } else if (err?.password) {
        setError(err.password[0]);
      } else if (err?.detail) {
        setError(err.detail);
      } else {
        setError("Registration failed");
      }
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
        <View className="w-full self-center rounded-2xl bg-white p-8 shadow-lg dark:bg-gray-900">
          <Text className="text-center text-2xl font-bold text-gray-900 dark:text-gray-100">
            Create your Tribe account
          </Text>

          {/* Username */}

          <View className="mt-5">
            <Text className="mb-1 text-sm text-gray-600 dark:text-gray-400">
              Username
            </Text>

            <TextInput
              value={username}
              onChangeText={setUsername}
              placeholder="Enter username"
              placeholderTextColor="#9ca3af"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              className="w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </View>

          {/* Email */}

          <View className="mt-5">
            <Text className="mb-1 text-sm text-gray-600 dark:text-gray-400">
              Email
            </Text>

            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Enter email"
              placeholderTextColor="#9ca3af"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              className="w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </View>

          {/* Password */}

          <View className="relative mt-5">
            <Text className="mb-1 text-sm text-gray-600 dark:text-gray-400">
              Password
            </Text>

            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password"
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
              className="absolute right-0 top-6 h-12 w-12 items-center justify-center"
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

          <View className="relative mt-5">
            <Text className="mb-1 text-sm text-gray-600 dark:text-gray-400">
              Confirm Password
            </Text>

            <TextInput
              value={confirm}
              onChangeText={setConfirm}
              placeholder="Confirm password"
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
              className="absolute right-0 top-6 h-12 w-12 items-center justify-center"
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

          {/* Error */}

          {error ? (
            <View className="mt-5 rounded-lg bg-red-100 px-3 py-2 dark:bg-red-950">
              <Text className="text-sm text-red-600 dark:text-red-400">
                {error}
              </Text>
            </View>
          ) : null}

          {/* Submit */}

          <Pressable
            onPress={handleRegister}
            disabled={loading}
            className={[
              "mt-5 w-full items-center rounded-lg py-3",
              loading
                ? "bg-indigo-600/50"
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
                  Creating account...
                </Text>
              </View>
            ) : (
              <Text className="font-semibold text-white">
                Create Account
              </Text>
            )}
          </Pressable>

          {/* Login */}

          <View className="mt-5 flex-row items-center justify-center">
            <Text className="text-sm text-gray-500 dark:text-gray-400">
              Already have an account?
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