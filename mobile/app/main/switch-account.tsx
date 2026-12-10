import {
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
  Image,
} from "react-native";

import {
  CheckCircle,
} from "lucide-react-native";

import {
  getAccounts,
  getActiveAccount,
  removeAccount as removeSavedAccount,
  type SavedAccount,
} from "@/utils/accounts";

import {
  switchAccount,
} from "@/lib/switchAccount";

import {
  useNavigation,
} from "@/utils/useNavigation";

import { normalizeImageUri } from "@/utils/normalizeImageUri";

export default function SwitchAccountPage() {
  const [accounts, setAccounts] = useState<SavedAccount[]>([]);

  const [activeAccount, setActiveAccount] =
    useState<string | null>(null);

  const [loading, setLoading] = useState(true);

  const [switchingEmail, setSwitchingEmail] =
    useState<string | null>(null);

  const { push } = useNavigation();

  // LOAD ACCOUNTS
  const loadAccounts = async () => {
    try {
      const [savedAccounts, activeEmail] =
        await Promise.all([
          getAccounts(),
          getActiveAccount(),
        ]);

      setAccounts(
        Array.isArray(savedAccounts)
          ? savedAccounts
          : []
      );

      setActiveAccount(activeEmail);
    } catch (error) {
      console.error("Failed to load accounts:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAccounts();
  }, []);

  // SWITCH ACCOUNT
  const handleSwitch = async (account: SavedAccount) => {
    if (switchingEmail) return;

    if (activeAccount === account.email) {
      return;
    }

    setSwitchingEmail(account.email);

    try {
      await switchAccount(account.email);

      setActiveAccount(account.email);
    } catch (error) {
      console.error("Account switching failed:", error);
    } finally {
      setSwitchingEmail(null);
    }
  };

  // REMOVE ACCOUNT
  const handleRemoveAccount = async (email: string) => {
    try {
      await removeSavedAccount(email);

      await loadAccounts();
    } catch (error) {
      console.error("Failed to remove account:", error);
    }
  };

  return (
    <View className="flex-1 bg-white dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          alignItems: "center",
          paddingHorizontal: 8,
          paddingTop: 36,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-sm">

          <Text className="mb-6 text-center text-2xl font-bold text-gray-800 dark:text-white">
            Switch Account
          </Text>

          {loading ? (
            <View className="items-center py-8">
              <ActivityIndicator
                size="large"
                color="#4F46E5"
              />
            </View>
          ) : (
            <View className="gap-3">

              {accounts.length === 0 && (
                <Text className="text-center text-gray-500">
                  No saved accounts
                </Text>
              )}

              {accounts.map((acc) => {
                const isActive =
                  activeAccount === acc.email;

                const isSwitching =
                  switchingEmail === acc.email;

                const avatarUri =
                  normalizeImageUri(acc.avatar);

                return (
                  <View
                    key={acc.email}
                    className="flex-row items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900"
                  >
                    <Pressable
                      onPress={() => handleSwitch(acc)}
                      disabled={
                        !!switchingEmail || isActive
                      }
                      className="min-w-0 flex-1 flex-row items-center gap-3"
                    >
                      {avatarUri ? (
                        <Image
                          source={{ uri: avatarUri }}
                          className="h-10 w-10 rounded-full"
                          resizeMode="cover"
                        />
                      ) : (
                        <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-200 dark:bg-gray-700">
                          <Text className="font-bold text-gray-700 dark:text-white">
                            {(acc.username || acc.email)
                              .charAt(0)
                              .toUpperCase()}
                          </Text>
                        </View>
                      )}

                      <View className="min-w-0 flex-1">
                        <Text
                          numberOfLines={1}
                          className="font-semibold text-gray-800 dark:text-white"
                        >
                          {acc.username || acc.email}
                        </Text>

                        <Text
                          numberOfLines={1}
                          className="mt-0.5 text-sm text-gray-500 dark:text-gray-400"
                        >
                          {acc.email}
                        </Text>
                      </View>
                    </Pressable>

                    {isSwitching ? (
                      <ActivityIndicator
                        size="small"
                        color="#4F46E5"
                      />
                    ) : isActive ? (
                      <CheckCircle
                        size={20}
                        color="#22c55e"
                        fill="#22c55e"
                        strokeWidth={2}
                      />
                    ) : null}

                    <Text className="shrink-0 text-sm">
                      {acc.type === "google" ? "⚡" : "🔒"}
                    </Text>

                    <Pressable
                      onPress={() =>
                        handleRemoveAccount(acc.email)
                      }
                      disabled={!!switchingEmail}
                      className="shrink-0 px-1"
                    >
                      <Text className="text-sm font-medium text-red-500">
                        ✕
                      </Text>
                    </Pressable>
                  </View>
                );
              })}

            </View>
          )}

          <Pressable
            onPress={() => push("/auth/login")}
            className="mt-6 items-center"
          >
            <Text className="font-medium text-indigo-600">
              + Add another account
            </Text>
          </Pressable>

        </View>
      </ScrollView>
    </View>
  );
}