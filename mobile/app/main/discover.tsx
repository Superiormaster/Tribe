import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Animated,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { apiRequest } from "@/utils/api";

import {
  connectUser,
  removeConnection,
  cancelConnection,
} from "@/lib/api";

import { useInviteSheet } from "@/components/invite/InviteContext";

type User = {
  id: number;
  username: string;
  avatar?: string;
  bio?: string;
  connected?: boolean;
  requestPending?: boolean;
};

/* =========================
   DISCOVER PEOPLE SKELETON
========================= */

function DiscoverPeopleSkeleton() {
  const opacity = useRef(
    new Animated.Value(0.5),
  ).current;

  useEffect(() => {
    const animation =
      Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 700,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0.5,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
      );

    animation.start();

    return () => {
      animation.stop();
    };
  }, [opacity]);

  return (
    <View className="gap-3">
      {[1, 2, 3, 4, 5].map(
        (item) => (
          <Animated.View
            key={item}
            style={{ opacity }}
            className="flex-row items-center justify-between rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900"
          >
            {/* LEFT */}

            <View className="flex-1 flex-row items-center">
              {/* Avatar */}

              <View className="h-12 w-12 flex-shrink-0 rounded-full bg-gray-200 dark:bg-gray-800" />

              {/* User information */}

              <View className="ml-3 flex-1">
                <View className="mb-2 h-4 w-28 rounded bg-gray-200 dark:bg-gray-800" />

                <View className="h-3 w-40 max-w-full rounded bg-gray-200 dark:bg-gray-800" />
              </View>
            </View>

            {/* RIGHT BUTTON */}

            <View className="h-8 w-20 flex-shrink-0 rounded-lg bg-gray-200 dark:bg-gray-800" />
          </Animated.View>
        ),
      )}
    </View>
  );
}

/* =========================
   USER CARD
========================= */

function DiscoverUserCard({
  user,
  onConnect,
  onCancel,
  onRemove,
}: {
  user: User;
  onConnect: (id: number) => void;
  onCancel: (id: number) => void;
  onRemove: (id: number) => void;
}) {
  const opacity = useRef(
    new Animated.Value(0),
  ).current;

  const translateY = useRef(
    new Animated.Value(10),
  ).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(
        translateY,
        {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        },
      ),
    ]).start();
  }, [opacity, translateY]);

  return (
    <Animated.View
      style={{
        opacity,
        transform: [
          {
            translateY,
          },
        ],
      }}
      className="flex-row items-center justify-between rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900"
    >
      {/* LEFT */}

      <View className="flex-1 flex-row items-center">
        {user.avatar ? (
          <Image
            source={{
              uri: user.avatar,
            }}
            accessibilityLabel={
              user.username
            }
            className="h-12 w-12 flex-shrink-0 rounded-full"
            resizeMode="cover"
          />
        ) : (
          <View className="h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-gray-400">
            <Text className="font-bold text-white">
              {user.username
                .slice(0, 2)
                .toUpperCase()}
            </Text>
          </View>
        )}

        <View className="ml-3 flex-1">
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="font-semibold text-gray-900 dark:text-white"
          >
            {user.username}
          </Text>

          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="mt-1 text-xs text-gray-500 dark:text-gray-400"
          >
            {user.bio ||
              "No bio available"}
          </Text>
        </View>
      </View>

      {/* RIGHT ACTIONS */}

      <View className="ml-3 flex-shrink-0 items-end">
        {/* CONNECT */}

        {!user.connected &&
          !user.requestPending && (
            <Pressable
              onPress={() =>
                onConnect(user.id)
              }
              className="rounded-lg bg-indigo-600 px-3 py-2 active:opacity-80"
            >
              <Text className="text-sm font-medium text-white">
                Connect
              </Text>
            </Pressable>
          )}

        {/* PENDING */}

        {user.requestPending && (
          <View className="items-end">
            <Text className="mb-2 text-xs font-medium text-yellow-500">
              Request Sent
            </Text>

            <Pressable
              onPress={() =>
                onCancel(user.id)
              }
              className="rounded-lg bg-yellow-500 px-3 py-2 active:opacity-80"
            >
              <Text className="text-sm font-medium text-white">
                Cancel
              </Text>
            </Pressable>
          </View>
        )}

        {/* CONNECTED */}

        {user.connected && (
          <Pressable
            onPress={() =>
              onRemove(user.id)
            }
            className="rounded-lg bg-red-500 px-3 py-2 active:opacity-80"
          >
            <Text className="text-sm font-medium text-white">
              Remove
            </Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

export default function DiscoverPage() {
  const [users, setUsers] =
    useState<User[]>([]);

  const [loading, setLoading] =
    useState(false);

  const { showInvite } =
    useInviteSheet();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);

      const data =
        await apiRequest(
          "api/users/discover-connect/",
        );

      setUsers(
        data.results ?? data,
      );
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  /* =========================
     CONNECT
  ========================= */

  const handleConnect = async (
    id: number,
  ) => {
    const previousUsers = users;

    setUsers((prev) =>
      prev.map((u) =>
        u.id === id
          ? {
              ...u,
              requestPending: true,
              connected: false,
            }
          : u,
      ),
    );

    try {
      await connectUser(id);
    } catch (err) {
      console.error(err);

      setUsers(previousUsers);
    }
  };

  /* =========================
     REMOVE CONNECTION
  ========================= */

  const handleRemove = async (
    id: number,
  ) => {
    const previousUsers = users;

    setUsers((prev) =>
      prev.map((u) =>
        u.id === id
          ? {
              ...u,
              connected: false,
              requestPending: false,
            }
          : u,
      ),
    );

    try {
      await removeConnection(id);
    } catch (err) {
      console.error(err);

      setUsers(previousUsers);
    }
  };

  /* =========================
     CANCEL REQUEST
  ========================= */

  const handleCancel = async (
    id: number,
  ) => {
    const previousUsers = users;

    setUsers((prev) =>
      prev.map((u) =>
        u.id === id
          ? {
              ...u,
              requestPending: false,
              connected: false,
            }
          : u,
      ),
    );

    try {
      await cancelConnection(id);
    } catch (err) {
      console.error(err);

      setUsers(previousUsers);
    }
  };

  /* =========================
     EMPTY STATE
  ========================= */

  if (
    !loading &&
    users.length === 0
  ) {
    return (
      <View className="flex-1 bg-white dark:bg-gray-950">
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 24,
            paddingVertical: 80,
          }}
          showsVerticalScrollIndicator={
            false
          }
        >
          <View className="h-24 w-24 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900/30">
            <Text className="text-5xl">
              🚀
            </Text>
          </View>

          <Text className="mt-6 text-center text-2xl font-bold text-gray-900 dark:text-white">
            Help Grow Your Tribe
          </Text>

          <Text className="mt-3 max-w-md text-center text-gray-500 dark:text-gray-400">
            We couldn't find anyone to
            connect with right now.
            Invite your friends to join
            Tribe and be among the first
            to build an amazing
            community together.
          </Text>

          <Pressable
            onPress={showInvite}
            className="mt-8 rounded-xl bg-indigo-600 px-6 py-3 active:bg-indigo-700"
          >
            <Text className="font-semibold text-white">
              Invite Friends
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 80,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={
          false
        }
      >
        <View className="w-full max-w-2xl self-center">
          {/* HEADER */}

          <Text className="mb-4 text-xl font-bold text-gray-900 dark:text-white">
            Discover People
          </Text>

          {/* LOADING SKELETON */}

          {loading ? (
            <DiscoverPeopleSkeleton />
          ) : (
            /* LIST */
            <View className="gap-3">
              {users.map((user) => (
                <DiscoverUserCard
                  key={user.id}
                  user={user}
                  onConnect={
                    handleConnect
                  }
                  onCancel={
                    handleCancel
                  }
                  onRemove={
                    handleRemove
                  }
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}