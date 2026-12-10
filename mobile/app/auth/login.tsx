import { useEffect, useState, useContext } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import {
  GoogleSignin,
  isSuccessResponse,
} from "@react-native-google-signin/google-signin";

import { apiRequest, setAccessToken } from "@/utils/api";
import { UserContext } from "@/components/UserContext";
import AuthLoading from "@/components/AuthLoading";
import LoadingScreen from "@/components/LoadingScreen";
import {
  saveAccount,
  getAccounts,
  getActiveAccount,
  setActiveAccount,
} from "@/utils/accounts";
import { handleOnboardingRedirect } from "@/utils/handleOnboardingRedirect";
import { useLocalSearchParams } from "expo-router";
import { storeRefreshToken, getRefreshToken } from "@/lib/keyStore";
import { saveCachedUser } from "@/lib/userCache";
import { useNavigation } from "@/utils/useNavigation";
import { updateSocketAccessToken } from "@/lib/globalSocket/updateSocketAccessToken";

export default function LoginPage() {
  const searchParams = useLocalSearchParams<{ email?: string }>();

  const initialEmail =
    typeof searchParams.email === "string"
      ? searchParams.email
      : "";

  const [email, setEmail] = useState(initialEmail || "");

  const { push, replace } = useNavigation();

  const { user, setUser, authReady, setAuthFailed } =
    useContext(UserContext)!;

  const isVerified = user?.is_verified;
  const isGoogleLogin = user?.auth_provider === "google";

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showResend, setShowResend] = useState(false);

  useEffect(() => {
    GoogleSignin.configure({
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    });
  
    async function loadSavedAccount() {
      try {
        const accounts = await getAccounts();
        const activeEmail = await getActiveAccount();
  
        if (!activeEmail) return;
  
        const activeAccount = accounts.find(
          (account) => account.email === activeEmail
        );
  
        if (activeAccount?.type === "password") {
          setEmail(activeAccount.email);
        }
      } catch (error) {
        console.error("Failed to load saved account:", error);
      }
    }
  
    loadSavedAccount();
  }, []);

  async function handleGoogleLogin() {
    if (authLoading || loading) return;
  
    setAuthLoading(true);
    setError("");
  
    try {
      // Clear the previous Google Sign-In session.
      // This allows the user to select another Google account.
      try {
        await GoogleSignin.signOut();
      } catch (signOutError) {
        console.log(
          "No previous Google session to clear:",
          signOutError
        );
      }
  
      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });
  
      // Open Google account selection.
      const googleResult = await GoogleSignin.signIn();
      
      if (!isSuccessResponse(googleResult)) {
        return;
      }
      
      const idToken = googleResult.data.idToken;
      
      if (!idToken) {
        throw new Error(
          "Google authentication token was not received."
        );
      }
  
      const res = await apiRequest(
        "api/users/google-login/",
        {
          method: "POST",
          data: {
            token: idToken,
          },
        }
      );
  
      const {
        access,
        refresh,
        user,
      } = res;
  
      await storeRefreshToken(user.email, refresh);
  
      setAccessToken(access);
  
      updateSocketAccessToken(access);
  
      await setActiveAccount(user.email);
  
      if (remember) {
        await saveAccount(user, "google");
      }
  
      const profile = await apiRequest(
        "api/users/me/",
        {
          method: "GET",
        }
      );
  
      setUser(profile);
  
      setAuthFailed(false);
  
      await saveCachedUser(profile);
  
      try {
        await handleOnboardingRedirect(push);
      } catch (error) {
        console.error(
          "Onboarding redirect failed:",
          error
        );
      }
  
    } catch (err: any) {
      console.error("Google login error:", err);
  
      const errorMessage =
        err?.message ||
        err?.detail ||
        "Google login failed.";
  
      if (
        errorMessage.toLowerCase().includes("cancel") ||
        errorMessage.toLowerCase().includes("cancelled")
      ) {
        return;
      }
  
      Alert.alert(
        "Google login failed",
        errorMessage
      );
  
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogin() {
    if (loading) return;
  
    setLoading(true);
    setError("");
    setAuthLoading(true);
  
    try {
      const res = await apiRequest("api/users/login/", {
        method: "POST",
        data: {
          email,
          password,
        },
      });
  
      const { access, refresh, user } = res;

      await storeRefreshToken(user.email, refresh);
      
      setAccessToken(access);
      
      updateSocketAccessToken(access);
      
      await setActiveAccount(user.email);
      
      if (remember) {
        await saveAccount(user, "password");
      }
      
      const profile = await apiRequest("api/users/me/", {
        method: "GET",
      });
      
      setUser(profile);
      
      console.log("After login setUser", profile);
      
      setAuthFailed(false);
      
      await saveCachedUser(profile);
      
      try {
        await handleOnboardingRedirect(push);
      } catch (e) {
        console.error(e);
      }
    } catch (err: any) {
      const detail =
        err?.detail ||
        err?.message ||
        "Login failed";
  
      if (
        detail
          .toLowerCase()
          .includes("email not verified")
      ) {
        push(
          `/auth/verify-email?email=${encodeURIComponent(email)}`
        );
  
        return;
      }
  
      if (
        detail
          .toLowerCase()
          .includes("credentials")
      ) {
        setError("Wrong email or password.");
      } else {
        setError(detail);
      }
    } finally {
      setLoading(false);
      setAuthLoading(false);
    }
  }

  return (
    <>
      <AuthLoading
        show={authLoading}
        text="Signing you into Tribe..."
      />

      <ScrollView
        className="flex-1 bg-gray-50 dark:bg-gray-950"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: 24,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full self-center rounded-2xl bg-white p-6 shadow-lg dark:bg-gray-900">
          <Text className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Login to Tribe
          </Text>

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
            placeholder="Email"
            placeholderTextColor="#9ca3af"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
            className="mt-4 w-full rounded-lg border border-gray-300 bg-gray-100 px-3 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />

          <View className="relative mt-4">
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              placeholderTextColor="#9ca3af"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              className="w-full rounded-lg border border-gray-300 bg-gray-100 px-3 py-3 pr-12 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />

            <Pressable
              onPress={() =>
                setShowPassword((value) => !value)
              }
              disabled={loading}
              className="absolute right-0 top-0 h-full w-12 items-center justify-center"
            >
              {showPassword ? (
                <EyeOff
                  size={18}
                  color="#9ca3af"
                />
              ) : (
                <Eye
                  size={18}
                  color="#9ca3af"
                />
              )}
            </Pressable>
          </View>

          <View className="mt-4 flex-row items-center justify-between">
            <Pressable
              onPress={() =>
                setRemember((value) => !value)
              }
              disabled={loading}
              className="flex-row items-center"
            >
              <Switch
                value={remember}
                onValueChange={setRemember}
                disabled={loading}
                trackColor={{
                  false: "#d1d5db",
                  true: "#818cf8",
                }}
                thumbColor={
                  remember ? "#4f46e5" : "#f4f4f5"
                }
              />

              <Text className="mr-2 text-sm text-gray-600 dark:text-gray-300">
                Remember me
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                push("/auth/forgot-password")
              }
              disabled={loading}
            >
              <Text className="text-sm text-indigo-600 dark:text-indigo-400">
                Forgot password?
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={handleLogin}
            disabled={loading}
            className={[
              "mt-5 w-full items-center rounded-lg py-3",
              loading
                ? "bg-gray-400"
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
                  Logging in...
                </Text>
              </View>
            ) : (
              <Text className="font-semibold text-white">
                Login
              </Text>
            )}
          </Pressable>

          <View className="my-5 flex-row items-center">
            <View className="h-px flex-1 bg-gray-300 dark:bg-gray-700" />

            <Text className="mx-3 text-sm text-gray-400">
              OR
            </Text>

            <View className="h-px flex-1 bg-gray-300 dark:bg-gray-700" />
          </View>

          <Pressable
            onPress={handleGoogleLogin}
            disabled={authLoading || loading}
            className={[
              "w-full flex-row items-center justify-center rounded-lg border py-3",
              authLoading || loading
                ? "border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-800"
                : "border-gray-300 bg-white dark:border-gray-700 dark:bg-gray-900",
            ].join(" ")}
          >
            <Text className="mr-2 text-lg font-bold text-[#4285F4]">
              G
            </Text>

            <Text className="font-semibold text-gray-700 dark:text-gray-200">
              Continue with Google
            </Text>
          </Pressable>

          <View className="mt-5 flex-row items-center justify-center">
            <Text className="text-sm text-gray-500 dark:text-gray-400">
              Don’t have an account?
            </Text>

            <Pressable
              onPress={() => push("/auth/register")}
              disabled={loading}
              className="ml-1"
            >
              <Text className="text-sm text-indigo-600 dark:text-indigo-400">
                Register
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </>
  );
}