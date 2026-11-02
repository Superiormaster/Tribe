import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Search } from "lucide-react-native";

import { apiRequest } from "@/utils/api";
import { useNavigation } from "@/utils/useNavigation";

type User = {
  id: number;
  username: string;
  full_name: string;
  avatar?: string;
};

export default function MutedPage() {
  const [users, setUsers] =
    useState<User[]>([]);

  const [search, setSearch] =
    useState("");

  const [page, setPage] =
    useState(1);

  const [next, setNext] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(false);

  const { push, replace } =
    useNavigation();

  const fetchMuted = async (
    reset = false,
    query = search,
    pageNum = 1,
  ) => {
    try {
      setLoading(true);

      const data = await apiRequest(
        `api/users/mutes/?search=${encodeURIComponent(
          query,
        )}&page=${pageNum}`,
      );

      const newUsers =
        data.results ?? [];

      setUsers((prev) =>
        reset
          ? newUsers
          : [...prev, ...newUsers],
      );

      setNext(data.next ?? null);
      setPage(pageNum);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // 🔍 debounce search
  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchMuted(true, search, 1);
    }, 400);

    return () =>
      clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    fetchMuted(true, "", 1);
  }, []);

  // 🔇 UNMUTE ACTION
  const handleUnmute = async (
    userId: number,
  ) => {
    try {
      await apiRequest(
        `api/users/unmute/${userId}/`,
        {
          method: "POST",
        },
      );

      // remove from UI instantly
      setUsers((prev) =>
        prev.filter(
          (u) => u.id !== userId,
        ),
      );
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 80,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={
          false
        }
      >
        <View className="w-full max-w-2xl self-center">
          {/* HEADER */}

          <Text className="mb-4 text-2xl font-bold text-gray-700 dark:text-gray-300">
            Muted Users
          </Text>

          {/* SEARCH */}

          <View className="relative mb-4">
            <Search
              size={17}
              color="#9ca3af"
              style={{
                position: "absolute",
                left: 12,
                top: 12,
                zIndex: 1,
              }}
            />

            <TextInput
              value={search}
              onChangeText={
                setSearch
              }
              placeholder="Search muted users..."
              placeholderTextColor="#9ca3af"
              className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-3 text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
            />
          </View>

          {/* LIST */}

          <View className="gap-3">
            {users.length === 0 &&
              !loading && (
                <Text className="mt-10 text-center text-gray-500 dark:text-gray-400">
                  No muted users found.
                </Text>
              )}

            {users.map((user) => (
              <View
                key={user.id}
                className="flex-row items-center justify-between rounded-lg bg-white p-3 dark:bg-gray-900"
              >
                {/* LEFT SIDE */}

                <Pressable
                  onPress={() =>
                    push(
                      `/main/profile/${user.username}`,
                    )
                  }
                  className="flex-1 flex-row items-center active:opacity-70"
                >
                  <Image
                    source={{
                      uri:
                        user.avatar ||
                        "https://via.placeholder.com/100",
                    }}
                    className="h-10 w-10 rounded-full"
                    resizeMode="cover"
                  />

                  <View className="ml-3 flex-1">
                    <Text
                      className="font-semibold text-gray-600 dark:text-gray-300"
                      numberOfLines={1}
                    >
                      {user.full_name}
                    </Text>

                    <Text className="text-sm text-gray-500 dark:text-gray-400">
                      @{user.username}
                    </Text>
                  </View>
                </Pressable>

                {/* RIGHT SIDE - UNMUTE */}

                <Pressable
                  onPress={() =>
                    handleUnmute(
                      user.id,
                    )
                  }
                  className="ml-3 rounded-lg bg-red-500 px-3 py-1.5 active:bg-red-600"
                >
                  <Text className="text-sm font-medium text-white">
                    Unmute
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>

          {/* LOAD MORE */}

          {next && (
            <Pressable
              onPress={() =>
                fetchMuted(
                  false,
                  search,
                  page + 1,
                )
              }
              disabled={loading}
              className="mt-4 w-full items-center justify-center rounded-lg bg-indigo-600 py-2 active:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? (
                <View className="flex-row items-center gap-2">
                  <ActivityIndicator
                    size="small"
                    color="#ffffff"
                  />

                  <Text className="text-white">
                    Loading...
                  </Text>
                </View>
              ) : (
                <Text className="font-medium text-white">
                  Load more
                </Text>
              )}
            </Pressable>
          )}

          {loading &&
            users.length === 0 && (
              <View className="mt-5 items-center">
                <ActivityIndicator
                  size="small"
                  color="#4f46e5"
                />
              </View>
            )}
        </View>
      </ScrollView>
    </View>
  );
}