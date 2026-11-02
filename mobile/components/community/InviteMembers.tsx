import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Text,
  View,
} from "react-native";

import { apiRequest } from "@/utils/api";

import SearchFilter from "@/components/SearchFilter";

import InviteUserCard from "./InviteUserCard";
import InviteSkeleton from "./InviteSkeleton";

type Props = {
  communityId: string;
};

export default function InviteMembers({
  communityId,
}: Props) {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [nextUrl, setNextUrl] = useState<string | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);

  const loadingRef = useRef(false);

  const fetchUsers = useCallback(
    async (url?: string, reset = false) => {
      if (loadingRef.current) return;

      try {
        loadingRef.current = true;
        setLoading(true);

        const endpoint =
          url ||
          `api/communities/${communityId}/invite-users/?q=${encodeURIComponent(
            search
          )}`;

        const data = await apiRequest(endpoint);

        setUsers((prev) =>
          reset
            ? data.results
            : [...prev, ...data.results]
        );

        setNextUrl(data.next || null);
      } catch (err) {
        console.error(err);
      } finally {
        loadingRef.current = false;
        setLoading(false);
        setInitialLoading(false);
      }
    },
    [communityId, search]
  );

  // INITIAL LOAD
  useEffect(() => {
    fetchUsers(undefined, true);
  }, [communityId]);

  // SEARCH
  useEffect(() => {
    const delay = setTimeout(() => {
      fetchUsers(undefined, true);
    }, 400);

    return () => clearTimeout(delay);
  }, [search]);

  // SEND INVITE
  const handleInvite = async (userId: number) => {
    try {
      await apiRequest(
        `api/communities/${communityId}/send-invite/`,
        {
          method: "POST",
          data: {
            user_id: userId,
          },
        }
      );

      setUsers((prev) =>
        prev.map((user) =>
          user.id === userId
            ? {
                ...user,
                invited: true,
              }
            : user
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleLoadMore = () => {
    if (!nextUrl || loadingRef.current) return;

    fetchUsers(nextUrl);
  };

  if (initialLoading) {
    return (
      <View className="flex-1 bg-white dark:bg-gray-950">
        <View className="border-b border-gray-200 p-3 dark:border-gray-800">
          <SearchFilter
            value={search}
            onChange={setSearch}
            placeholder="Search users..."
          />
        </View>

        <InviteSkeleton />
      </View>
    );
  }

  return (
    <View className="my-20 flex-1 bg-white dark:bg-gray-950">
      {/* SEARCH */}
      <View className="border-b border-gray-200 p-3 dark:border-gray-800">
        <SearchFilter
          value={search}
          onChange={setSearch}
          placeholder="Search users..."
        />
      </View>

      {/* USERS */}
      <FlatList
        data={users}
        keyExtractor={(user) => String(user.id)}
        renderItem={({ item }) => (
          <InviteUserCard
            user={item}
            onInvite={handleInvite}
          />
        )}
        keyboardShouldPersistTaps="handled"
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          !loading ? (
            <View className="p-6">
              <Text className="text-center text-sm text-gray-500 dark:text-gray-400">
                No users found
              </Text>
            </View>
          ) : null
        }
        ListFooterComponent={
          loading ? (
            <View className="items-center p-4">
              <ActivityIndicator size="small" color="#4f46e5" />
              <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Loading more users...
              </Text>
            </View>
          ) : (
            <View className="h-10" />
          )
        }
      />
    </View>
  );
}