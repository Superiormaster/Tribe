import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { apiRequest } from "@/utils/api";

interface Invite {
  id: number;
  community: {
    id: number;
    name: string;
  };
  sender: {
    id: number;
    username: string;
    avatar?: string;
  };
}

export default function CommunityInvitesPage() {
  const [invites, setInvites] =
    useState<Invite[]>([]);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    fetchInvites();
  }, []);

  const fetchInvites = async () => {
    try {
      const res = await apiRequest(
        "api/communities/invites/",
      );

      const list = Array.isArray(res)
        ? res
        : (res.results ?? []);

      setInvites(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const acceptInvite = async (
    inviteId: number,
  ) => {
    try {
      await apiRequest(
        `api/communities/${inviteId}/accept/`,
        {
          method: "POST",
        },
      );

      setInvites((prev) =>
        prev.filter(
          (invite) =>
            invite.id !== inviteId,
        ),
      );
    } catch (err) {
      console.error(err);
    }
  };

  const declineInvite = async (
    inviteId: number,
  ) => {
    try {
      await apiRequest(
        `api/communities/${inviteId}/decline/`,
        {
          method: "POST",
        },
      );

      setInvites((prev) =>
        prev.filter(
          (invite) =>
            invite.id !== inviteId,
        ),
      );
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-gray-900">
        <ActivityIndicator
          size="small"
          color="#4f46e5"
        />

        <Text className="mt-3 text-gray-500 dark:text-gray-400">
          Loading invites...
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 40,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-xl self-center">
          <Text className="mb-4 text-2xl font-bold text-gray-700 dark:text-gray-300">
            Community Invitations
          </Text>

          {(invites?.length ?? 0) === 0 && (
            <Text className="text-gray-500 dark:text-gray-400">
              No pending invites
            </Text>
          )}

          <View className="gap-4">
            {invites.map((invite) => (
              <View
                key={invite.id}
                className="rounded-2xl border border-indigo-500 bg-white p-4 dark:border-indigo-800 dark:bg-gray-900"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 flex-row items-center">
                    <Image
                      source={{
                        uri:
                          invite.sender.avatar ||
                          "https://via.placeholder.com/100",
                      }}
                      className="h-12 w-12 rounded-full"
                      resizeMode="cover"
                    />

                    <View className="ml-3 flex-1">
                      <Text className="font-semibold text-gray-600 dark:text-gray-200">
                        {invite.sender.username}
                      </Text>

                      <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        invited you to join
                      </Text>

                      <Text className="mt-1 text-sm font-medium text-gray-600 dark:text-gray-200">
                        {invite.community.name}
                      </Text>
                    </View>
                  </View>

                  <View className="ml-3 gap-2">
                    <Pressable
                      onPress={() =>
                        acceptInvite(
                          invite.id,
                        )
                      }
                      className="rounded-xl bg-green-600 px-4 py-2 active:opacity-80"
                    >
                      <Text className="text-center text-sm font-semibold text-white">
                        Accept
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() =>
                        declineInvite(
                          invite.id,
                        )
                      }
                      className="rounded-xl bg-red-500 px-4 py-2 active:opacity-80"
                    >
                      <Text className="text-center text-sm font-semibold text-white">
                        Decline
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}