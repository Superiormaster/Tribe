import {
  useEffect,
  useContext,
  useState,
  useMemo,
} from "react";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  Alert,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";

import { UserContext } from "@/components/UserContext";

import {
  connectUser,
  starCreator,
} from "@/lib/api";

import { apiRequest } from "@/utils/api";
import { useOnboardingGuard } from "@/utils/useOnboardingGuard";

type Person = {
  id: number;
  username: string;
  avatar?: string;
  bio?: string;

  starred?: boolean;

  connected?: boolean;
  requestPending?: boolean;
  requestReceived?: boolean;

  type?: string;
};

export default function DiscoverPeoplePage() {
  const { user, loadingUser } =
    useContext(UserContext)!;

  const { push, replace } =
    useNavigation();

  const [people, setPeople] =
    useState<Person[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [expandedId, setExpandedId] =
    useState<number | null>(null);

  useOnboardingGuard("star");

  // =========================
  // CONTINUE LOGIC
  // =========================

  const canContinue = useMemo(() => {
    return people.some(
      (p) =>
        p.starred ||
        p.connected ||
        p.requestPending
    );
  }, [people]);

  // =========================
  // INITIAL LOAD
  // =========================

  useEffect(() => {
    if (!user && !loadingUser) {
      replace("/auth/login");
      return;
    }

    if (user) {
      loadPeople();
    }
  }, [user, loadingUser]);

  // =========================
  // LOAD PEOPLE
  // =========================

  const loadPeople = async () => {
    try {
      setLoading(true);

      const data = await apiRequest(
        "api/users/discover-people/"
      );

      setPeople(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // STAR USER
  // =========================

  const handleStar = async (
    id: number
  ) => {
    // Save previous state for rollback
    const previousPerson = people.find(
      (person) => person.id === id
    );

    if (!previousPerson) return;

    // UPDATE UI FIRST
    setPeople((prev) =>
      prev.map((person) =>
        person.id === id
          ? {
              ...person,
              starred: true,
            }
          : person
      )
    );

    try {
      // SYNC WITH BACKEND
      const res = await starCreator(id);

      // Keep server's actual result
      setPeople((prev) =>
        prev.map((person) =>
          person.id === id
            ? {
                ...person,
                starred: res.starred,
              }
            : person
        )
      );
    } catch (err: any) {
      console.error(err);

      // ROLLBACK UI
      setPeople((prev) =>
        prev.map((person) =>
          person.id === id
            ? previousPerson
            : person
        )
      );

      Alert.alert(
        "Unable to star user",
        err?.message ||
          "Failed to star user"
      );
    }
  };

  // =========================
  // CONNECT USER
  // =========================

  const handleConnect = async (
    id: number
  ) => {
    // Save previous state for rollback
    const previousPerson = people.find(
      (person) => person.id === id
    );

    if (!previousPerson) return;

    // UPDATE UI FIRST
    setPeople((prev) =>
      prev.map((person) =>
        person.id === id
          ? {
              ...person,
              connected: false,
              requestPending: true,
            }
          : person
      )
    );

    try {
      // SYNC WITH BACKEND
      await connectUser(id);
    } catch (err: any) {
      console.error(err);

      // ROLLBACK UI
      setPeople((prev) =>
        prev.map((person) =>
          person.id === id
            ? previousPerson
            : person
        )
      );

      Alert.alert(
        "Unable to connect",
        err?.message ||
          "Failed to connect"
      );
    }
  };

  // =========================
  // FINISH ONBOARDING
  // =========================

  const finishOnboarding = async () => {
    try {
      await apiRequest(
        "api/users/complete-onboarding/",
        {
          method: "POST",
        }
      );

      push("/main/home");
    } catch (err: any) {
      console.error(err);
    }
  };

  // =========================
  // TOGGLE BIO
  // =========================

  const toggleExpand = (
    id: number
  ) => {
    setExpandedId((prev) =>
      prev === id ? null : id
    );
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 24,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}

        <View className="mb-6">
          <Text className="text-center text-3xl font-bold text-gray-900 dark:text-white">
            Discover People
          </Text>

          <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
            Follow creators and connect with people around you
          </Text>
        </View>

        {/* CONTENT */}

        {loading && (
          <View className="items-center py-8">
            <ActivityIndicator
              size="small"
              color="#6366f1"
            />

            <Text className="mt-3 text-center text-gray-500 dark:text-gray-400">
              Loading people...
            </Text>
          </View>
        )}

        {!loading &&
          people.length === 0 && (
            <Text className="py-8 text-center text-gray-500 dark:text-gray-400">
              No people found
            </Text>
          )}

        {/* PEOPLE */}

        {!loading &&
          people.map((person) => {
            const expanded =
              expandedId === person.id;

            return (
              <View
                key={person.id}
                className="mb-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800"
              >
                {/* TOP */}

                <View className="flex-row items-start justify-between">
                  {/* LEFT */}

                  <View className="mr-3 flex-1 flex-row items-start">
                    {/* AVATAR */}

                    {person.avatar ? (
                      <Image
                        source={{
                          uri: person.avatar,
                        }}
                        className="h-14 w-14 flex-shrink-0 rounded-full"
                        resizeMode="cover"
                      />
                    ) : (
                      <View className="h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-gray-400">
                        <Text className="font-bold text-white">
                          {person.username
                            .slice(0, 2)
                            .toUpperCase()}
                        </Text>
                      </View>
                    )}

                    {/* USER INFO */}

                    <View className="ml-3 flex-1">
                      <Text
                        className="text-lg font-semibold text-gray-900 dark:text-white"
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {person.username}
                      </Text>
                    </View>
                  </View>

                  {/* BUTTONS */}

                  <View className="w-[110px]">
                    {/* STAR */}

                    <Pressable
                      disabled={
                        person.starred
                      }
                      onPress={() =>
                        handleStar(
                          person.id
                        )
                      }
                      className={[
                        "mb-2 items-center rounded-xl px-3 py-2",
                        person.starred
                          ? "bg-yellow-500"
                          : "bg-indigo-600",
                        person.starred
                          ? "opacity-100"
                          : "active:opacity-80",
                      ].join(" ")}
                    >
                      <Text className="text-center text-sm font-medium text-white">
                        {person.starred
                          ? "⭐ Starred"
                          : "Star"}
                      </Text>
                    </Pressable>

                    {/* CONNECT */}

                    <Pressable
                      disabled={
                        person.connected ||
                        person.requestPending
                      }
                      onPress={() =>
                        handleConnect(
                          person.id
                        )
                      }
                      className={[
                        "items-center rounded-xl px-3 py-2",
                        person.connected
                          ? "bg-green-600"
                          : person.requestPending
                          ? "bg-yellow-500"
                          : "bg-gray-900",
                        !person.connected &&
                        !person.requestPending
                          ? "active:opacity-80"
                          : "",
                      ].join(" ")}
                    >
                      <Text className="text-center text-sm font-medium text-white">
                        {person.connected
                          ? "Connected"
                          : person.requestPending
                          ? "Request Sent"
                          : "Connect"}
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {/* BIO */}

                <Pressable
                  onPress={() =>
                    toggleExpand(
                      person.id
                    )
                  }
                  className="mt-4"
                >
                  <Text
                    className="text-sm text-gray-600 dark:text-gray-300"
                    numberOfLines={
                      expanded ? undefined : 2
                    }
                    ellipsizeMode="tail"
                  >
                    {person.bio ||
                      "No bio available"}
                  </Text>
                </Pressable>
              </View>
            );
          })}

        {/* CONTINUE */}

        <Pressable
          disabled={!canContinue}
          onPress={finishOnboarding}
          className={[
            "mt-2 w-full items-center rounded-2xl py-3",
            canContinue
              ? "bg-black active:opacity-80"
              : "bg-gray-400",
          ].join(" ")}
        >
          <Text
            className={[
              "font-semibold",
              canContinue
                ? "text-white"
                : "text-gray-200",
            ].join(" ")}
          >
            Continue
          </Text>
        </Pressable>

        {/* SKIP */}

        <Pressable
          onPress={finishOnboarding}
          className="items-center py-3"
        >
          <Text className="text-sm text-gray-500 underline dark:text-gray-400">
            Skip for now
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}