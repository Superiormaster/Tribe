import {
  useEffect,
  useState,
} from "react";

import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";
import { apiRequest } from "@/utils/api";
import { removeConnection } from "@/lib/api";
import { openChat as openPrivateChat } from "@/lib/inbox/openChat";

type User = {
  id: number;
  username: string;
  avatar?: string;
  bio?: string;
};

type Tab =
  | "connections"
  | "requests"
  | "sent";

export default function ConnectionsPage() {
  const { push } = useNavigation();

  const [tab, setTab] =
    useState<Tab>("connections");

  const [connectedUsers, setConnectedUsers] =
    useState<User[]>([]);

  const [requests, setRequests] =
    useState<User[]>([]);

  const [sentRequests, setSentRequests] =
    useState<User[]>([]);

  // =========================
  // FETCH DATA
  // =========================

  const fetchConnectedUsers = async () => {
    try {
      const res = await apiRequest(
        "api/users/connected/",
      );

      setConnectedUsers(
        res.results ?? [],
      );
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRequests = async () => {
    try {
      const res = await apiRequest(
        "api/users/pending-requests/",
      );

      setRequests(
        res.results ?? [],
      );
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSentRequests = async () => {
    try {
      const res = await apiRequest(
        "api/users/sent-requests/",
      );

      setSentRequests(
        res.results ?? [],
      );
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchConnectedUsers();
    fetchRequests();
    fetchSentRequests();
  }, []);

  // =========================
  // ACTIONS
  // =========================

  const handleAccept = async (
    id: number,
  ) => {
    await apiRequest(
      `api/users/accept/${id}/`,
      {
        method: "POST",
      },
    );

    setRequests((prev) =>
      prev.filter(
        (u) => u.id !== id,
      ),
    );

    fetchConnectedUsers();
  };

  const handleDecline = async (
    id: number,
  ) => {
    await apiRequest(
      `api/users/decline/${id}/`,
      {
        method: "POST",
      },
    );

    setRequests((prev) =>
      prev.filter(
        (u) => u.id !== id,
      ),
    );
  };

  const handleCancel = async (
    id: number,
  ) => {
    await apiRequest(
      `api/users/cancel/${id}/`,
      {
        method: "POST",
      },
    );

    setSentRequests((prev) =>
      prev.filter(
        (u) => u.id !== id,
      ),
    );
  };

  const handleRemove = async (
    id: number,
  ) => {
    await removeConnection(id);

    setConnectedUsers((prev) =>
      prev.filter(
        (u) => u.id !== id,
      ),
    );
  };

  const handleOpenChat = async (
    user: User,
  ) => {
    try {
      const res =
        await openPrivateChat(
          user.id,
        );

      push(
        `/main/messages/chat/${res.chat.id}?username=${encodeURIComponent(
          res.username,
        )}&avatar=${encodeURIComponent(
          res.avatar || "",
        )}`,
      );
    } catch (err) {
      console.error(
        "Failed to open chat",
        err,
      );
    }
  };

  // =========================
  // UI HELPERS
  // =========================

  const UserCard = ({
    user,
    actions,
  }: {
    user: User;
    actions?: React.ReactNode;
  }) => (
    <View className="flex-row items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
      {/* LEFT */}

      <View className="min-w-0 flex-1 flex-row items-center gap-3">
        {user.avatar ? (
          <Image
            source={{
              uri: user.avatar,
            }}
            className="h-12 w-12 shrink-0 rounded-full"
            resizeMode="cover"
          />
        ) : (
          <View className="h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-400">
            <Text className="font-bold text-white">
              {user.username
                .slice(0, 2)
                .toUpperCase()}
            </Text>
          </View>
        )}

        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="max-w-[120px] font-semibold text-gray-700 dark:text-white"
          >
            {user.username}
          </Text>

          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="mt-0.5 max-w-[150px] text-xs text-gray-500 dark:text-gray-400"
          >
            {user.bio || "No bio"}
          </Text>
        </View>
      </View>

      {/* RIGHT */}

      {actions ? (
        <View className="shrink-0 flex-row gap-2">
          {actions}
        </View>
      ) : null}
    </View>
  );

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: 80,
          paddingBottom: 40,
          paddingHorizontal: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-2xl">
          <Text className="mb-4 text-xl font-bold text-gray-700 dark:text-white">
            Connections
          </Text>

          {/* TABS */}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              gap: 12,
              paddingBottom: 16,
            }}
          >
            <Pressable
              onPress={() =>
                setTab("connections")
              }
              className={`rounded-lg px-3 py-2 ${
                tab === "connections"
                  ? "bg-indigo-600"
                  : "bg-gray-200 dark:bg-gray-800"
              }`}
            >
              <Text
                className={`font-medium ${
                  tab === "connections"
                    ? "text-white"
                    : "text-gray-700 dark:text-gray-200"
                }`}
              >
                Connections
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                setTab("requests")
              }
              className={`rounded-lg px-3 py-2 ${
                tab === "requests"
                  ? "bg-indigo-600"
                  : "bg-gray-200 dark:bg-gray-800"
              }`}
            >
              <Text
                className={`font-medium ${
                  tab === "requests"
                    ? "text-white"
                    : "text-gray-700 dark:text-gray-200"
                }`}
              >
                Requests
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                setTab("sent")
              }
              className={`rounded-lg px-3 py-2 ${
                tab === "sent"
                  ? "bg-indigo-600"
                  : "bg-gray-200 dark:bg-gray-800"
              }`}
            >
              <Text
                className={`font-medium ${
                  tab === "sent"
                    ? "text-white"
                    : "text-gray-700 dark:text-gray-200"
                }`}
              >
                Sent
              </Text>
            </Pressable>
          </ScrollView>

          {/* DISCOVER */}

          <View className="mb-5 flex-row items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <View className="min-w-0 flex-1">
              <Text className="font-semibold text-gray-900 dark:text-white">
                Find new people
              </Text>

              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Discover people nearby and grow your network.
              </Text>
            </View>

            <Pressable
              onPress={() =>
                push("/main/discover")
              }
              className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2 active:bg-indigo-700"
            >
              <Text className="font-medium text-white">
                Discover
              </Text>
            </Pressable>
          </View>

          {/* =========================
              CONNECTIONS
          ========================= */}

          {tab === "connections" && (
            <View className="gap-3">
              {connectedUsers.map(
                (user) => (
                  <UserCard
                    key={user.id}
                    user={user}
                    actions={null}
                  />
                ),
              )}
            </View>
          )}

          {/* =========================
              REQUESTS
          ========================= */}

          {tab === "requests" && (
            <View className="gap-3">
              {requests.map(
                (user) => (
                  <UserCard
                    key={user.id}
                    user={user}
                    actions={
                      <>
                        <Pressable
                          onPress={() =>
                            handleAccept(
                              user.id,
                            )
                          }
                          className="rounded-lg bg-green-500 px-3 py-2 active:bg-green-600"
                        >
                          <Text className="text-sm font-medium text-white">
                            Accept
                          </Text>
                        </Pressable>

                        <Pressable
                          onPress={() =>
                            handleDecline(
                              user.id,
                            )
                          }
                          className="rounded-lg bg-red-500 px-3 py-2 active:bg-red-600"
                        >
                          <Text className="text-sm font-medium text-white">
                            Decline
                          </Text>
                        </Pressable>
                      </>
                    }
                  />
                ),
              )}
            </View>
          )}

          {/* =========================
              SENT REQUESTS
          ========================= */}

          {tab === "sent" && (
            <View className="gap-3">
              {sentRequests.map(
                (user) => (
                  <UserCard
                    key={user.id}
                    user={user}
                    actions={
                      <Pressable
                        onPress={() =>
                          handleCancel(
                            user.id,
                          )
                        }
                        className="rounded-lg bg-red-500 px-3 py-2 active:bg-red-600"
                      >
                        <Text className="text-sm font-medium text-white">
                          Cancel
                        </Text>
                      </Pressable>
                    }
                  />
                ),
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}