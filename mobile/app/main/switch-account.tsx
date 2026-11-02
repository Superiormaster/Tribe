import {
  useEffect,
  useState,
} from "react";

import {
  CheckCircle,
} from "lucide-react-native";

import {
  Pressable,
  ScrollView,
  Text,
  View,
  Image,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  getAccounts,
  getActiveAccount,
} from "@/utils/accounts";

import {
  switchAccount,
} from "@/lib/switchAccount";

import {
  useNavigation,
} from "@/utils/useNavigation";

import {
  logout,
} from "@/utils/auth";

type Account = {
  email: string;
  type: "google" | "password";
  avatar?: string;
  username?: string;
};

export default function SwitchAccountPage() {
  const [accounts, setAccounts] =
    useState<Account[]>([]);

  const [activeAccount, setActiveAccount] =
    useState<string | null>(null);

  const { push } =
    useNavigation();

  // =========================
  // LOAD ACCOUNTS
  // =========================

  useEffect(() => {
    setAccounts(getAccounts());
    setActiveAccount(
      getActiveAccount(),
    );
  }, []);

  // =========================
  // REMOVE ACCOUNT
  // =========================

  const removeAccount = async (
    email: string,
  ) => {
    const updated =
      accounts.filter(
        (acc) => acc.email !== email,
      );

    setAccounts(updated);

    await AsyncStorage.setItem(
      "accounts",
      JSON.stringify(updated),
    );
  };

  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          alignItems: "center",
          paddingHorizontal: 8,
          paddingTop: 96,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-sm">
          {/* HEADER */}

          <Text className="mb-6 text-center text-2xl font-bold text-gray-800 dark:text-white">
            Switch Account
          </Text>

          {/* ACCOUNTS */}

          <View className="gap-3">
            {accounts.length === 0 && (
              <Text className="text-center text-gray-500">
                No saved accounts
              </Text>
            )}

            {accounts.map((acc) => (
              <View
                key={acc.email}
                className="flex-row items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900"
              >
                {/* ACCOUNT BUTTON */}

                <Pressable
                  onPress={() => {
                    setActiveAccount(
                      acc.email,
                    );

                    switchAccount(
                      acc.email,
                    );
                  }}
                  className="min-w-0 flex-1 flex-row items-center gap-3 active:opacity-70"
                >
                  <Image
                    source={{
                      uri:
                        acc.avatar ||
                        "https://via.placeholder.com/100",
                    }}
                    className="h-10 w-10 shrink-0 rounded-full"
                    resizeMode="cover"
                  />

                  <View className="min-w-0 flex-1">
                    <Text
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      className="font-semibold text-gray-800 dark:text-white"
                    >
                      {acc.username ||
                        acc.email}
                    </Text>

                    <Text
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      className="mt-0.5 text-sm text-gray-500 dark:text-gray-400"
                    >
                      {acc.email}
                    </Text>
                  </View>
                </Pressable>

                {/* ACTIVE ACCOUNT */}

                {activeAccount ===
                  acc.email && (
                  <CheckCircle
                    size={20}
                    color="#22c55e"
                    fill="#22c55e"
                    strokeWidth={2}
                  />
                )}

                {/* TYPE */}

                <Text className="shrink-0 text-sm">
                  {acc.type ===
                  "google"
                    ? "⚡"
                    : "🔒"}
                </Text>

                {/* REMOVE */}

                <Pressable
                  onPress={() =>
                    removeAccount(
                      acc.email,
                    )
                  }
                  className="shrink-0 px-1 active:opacity-60"
                >
                  <Text className="text-sm font-medium text-red-500">
                    ✕
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>

          {/* ADD ACCOUNT */}

          <Pressable
            onPress={() =>
              push("/auth/login")
            }
            className="mt-6 items-center active:opacity-70"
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