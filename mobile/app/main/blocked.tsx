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

import { apiRequest } from "@/utils/api";
import { useNavigation } from "@/utils/useNavigation";
import { Search } from "lucide-react-native";

type User = {
  id: number;
  username: string;
  full_name: string;
  avatar?: string;
};

export default function BlockedPage() {
  const [users, setUsers] =
    useState<User[]>([]);

  const { push } =
    useNavigation();

  const [search, setSearch] =
    useState("");

  const [page, setPage] =
    useState(1);

  const [next, setNext] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(false);

  const fetchBlocked = async (
    reset = false,
    query = search,
    pageNum = 1
  ) => {
    try {
      setLoading(true);

      const data =
        await apiRequest(
          `api/users/blocks/?search=${encodeURIComponent(
            query
          )}&page=${pageNum}`
        );

      const newUsers =
        data.results;

      setUsers((prev) =>
        reset
          ? newUsers
          : [...prev, ...newUsers]
      );

      setNext(data.next);
      setPage(pageNum);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUnblock = async (
    userId: number
  ) => {
    try {
      await apiRequest(
        `api/users/unblock/${userId}/`,
        {
          method: "POST",
        }
      );

      setUsers((prev) =>
        prev.filter(
          (user) => user.id !== userId
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  // Debounce search
  useEffect(() => {
    const timeout =
      setTimeout(() => {
        fetchBlocked(
          true,
          search,
          1
        );
      }, 400);

    return () =>
      clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    fetchBlocked(
      true,
      "",
      1
    );
  }, []);

  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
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
            Blocked Users
          </Text>

          {/* SEARCH */}

          <View className="relative mb-4">
            <Search
              size={17}
              color="#9ca3af"
              style={{
                position: "absolute",
                left: 12,
                top: 13,
                zIndex: 1,
              }}
            />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search blocked users..."
              placeholderTextColor="#9ca3af"
              className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-10 pr-3 text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
            />
          </View>

          {/* LIST */}

          <View>
            {users.length === 0 &&
              !loading && (
                <Text className="mt-10 text-center text-gray-500">
                  No blocked users found.
                </Text>
              )}

            {users.map((user) => (
              <View
                key={user.id}
                className="mb-3 flex-row items-center justify-between rounded-lg bg-white p-3 dark:bg-gray-900"
              >
                {/* LEFT SIDE */}

                <Pressable
                  onPress={() =>
                    push(
                      `/main/profile/${user.username}`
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
                    <Text className="font-semibold text-gray-600 dark:text-gray-300">
                      {user.full_name}
                    </Text>

                    <Text className="text-sm text-gray-500">
                      @{user.username}
                    </Text>
                  </View>
                </Pressable>

                {/* UNBLOCK */}

                <Pressable
                  onPress={() =>
                    handleUnblock(
                      user.id
                    )
                  }
                  className="ml-3 rounded-lg bg-red-200 px-3 py-2 active:opacity-70 dark:bg-red-900"
                >
                  <Text className="text-sm font-medium text-red-700 dark:text-red-200">
                    Unblock
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>

          {/* LOAD MORE */}

          {next && (
            <Pressable
              onPress={() =>
                fetchBlocked(
                  false,
                  search,
                  page + 1
                )
              }
              disabled={loading}
              className={`mt-4 w-full items-center rounded-lg bg-red-600 py-3 ${
                loading
                  ? "opacity-50"
                  : "active:opacity-80"
              }`}
            >
              {loading ? (
                <View className="flex-row items-center">
                  <ActivityIndicator
                    size="small"
                    color="#ffffff"
                  />

                  <Text className="ml-2 font-medium text-white">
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
        </View>
      </ScrollView>
    </View>
  );
}