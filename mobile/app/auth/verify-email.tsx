import {
  useEffect,
  useContext,
  useState,
} from "react";

import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useLocalSearchParams } from "expo-router";

import {
  apiRequest,
  setAccessToken,
} from "@/utils/api";

import {
  saveAccount,
  getAccounts,
  setActiveAccount,
} from "@/utils/accounts";

import {
  handleOnboardingRedirect,
} from "@/utils/handleOnboardingRedirect";

import {
  storeRefreshToken,
  getRefreshToken,
} from "@/lib/keyStore";

import { useNavigation } from "@/utils/useNavigation";

import AppLink from "@/components/AppLink";

import { UserContext } from "@/components/UserContext";

export default function VerifyEmailPage() {
  const searchParams =
    useLocalSearchParams<{
      email?: string;
      code?: string;
    }>();

  const { push } = useNavigation();

  const {
    user,
    setUser,
    loadingUser,
  } = useContext(UserContext)!;

  const email =
    typeof searchParams.email === "string"
      ? searchParams.email
      : undefined;

  const code =
    typeof searchParams.code === "string"
      ? searchParams.code
      : undefined;

  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const [seconds, setSeconds] =
    useState(60);

  // =========================
  // RESEND COUNTDOWN
  // =========================

  useEffect(() => {
    if (!email) return;

    const timer = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [email]);

  // =========================
  // VERIFY EMAIL
  // =========================

  useEffect(() => {
    if (!code) return;

    verifyEmail();
  }, [code]);

  const verifyEmail = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await apiRequest(
        `api/users/verify-email/?code=${code}`,
        {
          method: "GET",
        }
      );

      const {
        access,
        refresh,
        user,
      } = res;

      if (res.access) {
        setAccessToken(res.access);

        await storeRefreshToken(
          res.user.email,
          res.refresh
        );
      }

      saveAccount(
        user,
        "password"
      );

      setActiveAccount(
        user.email
      );

      const profile =
        await apiRequest(
          "api/users/me/",
          {
            method: "GET",
          }
        );

      setUser(profile);

      setActiveAccount(
        profile.email
      );

      saveAccount(
        profile,
        profile.auth_provider ===
          "google"
          ? "google"
          : "password"
      );

      setMessage(
        "Email verified successfully."
      );

      setTimeout(async () => {
        await handleOnboardingRedirect(
          push
        );
      }, 1500);
    } catch (err: any) {
      setError(
        err?.message ||
          "Verification failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // RESEND EMAIL
  // =========================

  const resendEmail = async () => {
    if (!email) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const res =
        await apiRequest(
          "api/users/resend-verification/",
          {
            method: "POST",
            data: {
              email,
            },
          }
        );

      setMessage(res.message);
      setSeconds(60);
    } catch (err: any) {
      setError(
        err?.message ||
          "Unable to resend email."
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // VERIFICATION RESULT
  // =========================

  if (code) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-gray-950">
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            padding: 24,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View className="w-full self-center rounded-xl bg-white p-8 shadow-lg dark:bg-gray-900">
            <Text className="mb-4 text-center text-2xl font-bold text-gray-900 dark:text-white">
              Verifying Email
            </Text>

            {loading && (
              <View className="items-center">
                <ActivityIndicator
                  size="small"
                  color="#4f46e5"
                />

                <Text className="mt-3 text-center text-gray-600 dark:text-gray-300">
                  Verifying your account...
                </Text>
              </View>
            )}

            {message ? (
              <Text className="text-center text-green-600 dark:text-green-400">
                {message}
              </Text>
            ) : null}

            {error ? (
              <View className="items-center">
                <Text className="mb-4 text-center text-red-600 dark:text-red-400">
                  {error}
                </Text>

                {email ? (
                  <Pressable
                    onPress={resendEmail}
                    disabled={loading}
                    className="rounded-lg bg-indigo-600 px-5 py-3 active:opacity-80"
                  >
                    {loading ? (
                      <ActivityIndicator
                        size="small"
                        color="#ffffff"
                      />
                    ) : (
                      <Text className="font-semibold text-white">
                        Resend Verification Email
                      </Text>
                    )}
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        </ScrollView>
      </View>
    );
  }

  // =========================
  // EMAIL SENT SCREEN
  // =========================

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full self-center rounded-xl bg-white p-8 shadow-xl dark:bg-gray-900">
          <View className="items-center">
            <Text className="mb-4 text-6xl">
              📧
            </Text>

            <Text className="text-center text-2xl font-bold text-gray-900 dark:text-white">
              Verify your email
            </Text>

            <Text className="mt-4 text-center text-gray-500 dark:text-gray-400">
              We've sent a verification email to
            </Text>

            <Text className="mt-2 text-center font-semibold text-gray-900 dark:text-white">
              {email}
            </Text>
          </View>

          {message ? (
            <View className="mt-5 rounded-lg bg-green-100 p-3 dark:bg-green-950">
              <Text className="text-green-700 dark:text-green-400">
                {message}
              </Text>
            </View>
          ) : null}

          {error ? (
            <View className="mt-5 rounded-lg bg-red-100 p-3 dark:bg-red-950">
              <Text className="text-red-700 dark:text-red-400">
                {error}
              </Text>
            </View>
          ) : null}

          {/* OPEN GMAIL */}

          <Pressable
            onPress={() =>
              Linking.openURL(
                "https://mail.google.com"
              )
            }
            className="mt-6 w-full items-center rounded-lg bg-indigo-600 py-3 active:opacity-80"
          >
            <Text className="font-semibold text-white">
              Open Gmail
            </Text>
          </Pressable>

          {/* RESEND */}

          <Pressable
            disabled={
              seconds > 0 || loading
            }
            onPress={resendEmail}
            className={[
              "mt-3 w-full items-center rounded-lg border border-indigo-600 py-3",
              seconds > 0 || loading
                ? "opacity-50"
                : "active:opacity-80",
            ].join(" ")}
          >
            {loading ? (
              <ActivityIndicator
                size="small"
                color="#4f46e5"
              />
            ) : (
              <Text className="font-semibold text-indigo-600 dark:text-indigo-400">
                {seconds > 0
                  ? `Resend in ${seconds}s`
                  : "Resend Verification Email"}
              </Text>
            )}
          </Pressable>

          {/* CHANGE EMAIL */}

          <AppLink
            href="/auth/register"
            className="mt-5 items-center"
          >
            <Text className="text-indigo-600 dark:text-indigo-400">
              Change Email Address
            </Text>
          </AppLink>
        </View>
      </ScrollView>
    </View>
  );
}