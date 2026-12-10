import {
  useEffect,
  useState,
  useRef,
  useCallback,
} from "react";

import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useLocalSearchParams } from "expo-router";

import AppLink from "@/components/AppLink";
import { Users } from "lucide-react-native";

import {
  fetchTribeData,
  joinCommunity,
} from "@/lib/API_dev";

import Skeleton from "@/components/Skeleton";

interface Community {
  id: string;
  name: string;
  membersCount: number;
  cover_image: string | string[] | null;
  joined: boolean;
  requested?: boolean;
  invited?: boolean;
  join_approval_required?: boolean;
}

interface Tribe {
  id: string;
  name: string;
  description?: string;
  communities: Community[];
}

export default function TribePage() {
  const params =
    useLocalSearchParams<{
      id?: string | string[];
    }>();

  const id = Array.isArray(params.id)
    ? params.id[0]
    : params.id;

  const loadingRef = useRef(false);
  const pageRef = useRef(1);
  const hasMoreRef = useRef(true);

  const [tribe, setTribe] =
    useState<Tribe | null>(null);

  const [loading, setLoading] =
    useState(true);

  const loadTribe = useCallback(
    async () => {
      if (
        !id ||
        !hasMoreRef.current ||
        loadingRef.current
      ) {
        return;
      }

      setLoading(true);
      loadingRef.current = true;

      try {
        const data =
          await fetchTribeData(
            id,
            pageRef.current
          );

        console.log(
          "COMMUNITIES FROM API",
          data.communities
        );

        setTribe((prev) => {
          if (!prev) return data;

          const existingIds = new Set(
            prev.communities.map(
              (c) => c.id
            )
          );

          const newCommunities =
            data.communities.filter(
              (c) =>
                !existingIds.has(c.id)
            );

          return {
            ...prev,
            communities: [
              ...prev.communities,
              ...newCommunities,
            ],
          };
        });

        pageRef.current += 1;

        hasMoreRef.current =
          data.communities.length > 0;
      } catch (err) {
        console.error(
          "Failed to fetch tribe:",
          err
        );
      } finally {
        setLoading(false);
        loadingRef.current = false;
      }
    },
    [id]
  );

  useEffect(() => {
    pageRef.current = 1;
    hasMoreRef.current = true;
    setTribe(null);

    loadTribe();
  }, [loadTribe]);

  const handleScroll = (
    event: any
  ) => {
    if (
      loadingRef.current ||
      !hasMoreRef.current
    ) {
      return;
    }

    const {
      layoutMeasurement,
      contentOffset,
      contentSize,
    } = event.nativeEvent;

    const paddingToBottom = 300;

    const isNearBottom =
      layoutMeasurement.height +
        contentOffset.y >=
      contentSize.height -
        paddingToBottom;

    if (isNearBottom) {
      loadTribe();
    }
  };

  const handleJoinToggle = async (
    communityId: string
  ) => {
    try {
      const response =
        await joinCommunity(
          communityId
        );

      console.log(
        "TRIBE JOIN RESPONSE",
        response
      );

      setTribe((prev) => {
        if (!prev) return prev;

        return {
          ...prev,
          communities:
            prev.communities.map(
              (community) => {
                if (
                  community.id !==
                  communityId
                ) {
                  return community;
                }

                switch (
                  response.status
                ) {
                  case "joined":
                  case "already_joined":
                    return {
                      ...community,
                      joined: true,
                      requested: false,
                      invited: false,
                      membersCount:
                        community.membersCount +
                        1,
                    };

                  case "requested":
                  case "already_requested":
                    return {
                      ...community,
                      joined: false,
                      requested: true,
                      invited: false,
                    };

                  case "invited":
                    return {
                      ...community,
                      joined: false,
                      requested: false,
                      invited: true,
                    };

                  default:
                    return community;
                }
              }
            ),
        };
      });
    } catch (err) {
      console.error(
        "Failed to join:",
        err
      );
    }
  };

  if (!tribe) {
    return (
      <View className="flex-1 bg-white px-4 pt-20 dark:bg-gray-900">
        <Skeleton />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 60,
          paddingBottom: 48,
        }}
        onScroll={handleScroll}
        scrollEventThrottle={300}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-4xl self-center">
          {/* HEADER */}

          <View className="mb-6 rounded-xl border border-indigo-600 p-4 dark:border-white">
            <Text className="text-3xl font-bold text-gray-700 dark:text-white">
              {tribe.name}
            </Text>

            <Text className="mt-1 text-gray-600 dark:text-gray-400">
              {tribe.description ?? ""}
            </Text>

            <View className="mt-3 flex-row items-center">
              <AppLink
                href={`/main/create-community?tribe=${tribe.id}`}
                className="rounded-full bg-green-500 px-3 py-2"
              >
                <Text className="text-sm text-white">
                  + Create Community
                </Text>
              </AppLink>
            </View>
          </View>

          {/* COMMUNITIES */}

          <View>
            {tribe.communities.map(
              (community) => {
                const disabled =
                  community.joined ||
                  community.requested ||
                  community.invited;

                return (
                  <View
                    key={community.id}
                    className="mb-4 overflow-hidden rounded-xl border border-indigo-600 dark:border-white"
                  >
                    {/* COVER */}

                    <Image
                      source={{
                        uri: getCommunityCover(community.cover_image),
                      }}
                      resizeMode="cover"
                      className="h-32 w-full"
                    />

                    {/* CONTENT */}

                    <View className="p-4">
                      <View className="flex-row items-center justify-between">
                        <AppLink
                          href={`/main/community/${community.id}`}
                          className="flex-1"
                        >
                          <Text className="text-lg font-semibold text-gray-700 dark:text-white">
                            {
                              community.name
                            }
                          </Text>
                        </AppLink>

                        <View className="ml-3 flex-row items-center">
                          <Users
                            size={14}
                            color="#6b7280"
                          />

                          <Text className="ml-1 text-xs text-gray-700 opacity-60 dark:text-white">
                            {community.membersCount ??
                              0}
                          </Text>
                        </View>
                      </View>

                      {/* JOIN BUTTON */}

                      <Pressable
                        onPress={() =>
                          handleJoinToggle(
                            community.id
                          )
                        }
                        disabled={
                          disabled
                        }
                        className={`mt-3 self-start rounded-full px-3 py-2 ${
                          community.joined
                            ? "bg-green-300 dark:bg-green-700"
                            : community.requested
                              ? "bg-yellow-300 dark:bg-yellow-700"
                              : "bg-blue-100 dark:bg-blue-700"
                        } ${
                          disabled
                            ? "opacity-80"
                            : "active:opacity-70"
                        }`}
                      >
                        <Text
                          className={`text-xs font-medium ${
                            community.joined ||
                            community.requested ||
                            community.invited
                              ? "text-black dark:text-white"
                              : "text-black dark:text-white"
                          }`}
                        >
                          {community.joined
                            ? "Joined"
                            : community.requested
                              ? "Requested"
                              : community.invited
                                ? "Already Invited"
                                : community.join_approval_required
                                  ? "Request to Join"
                                  : "Join"}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              }
            )}
          </View>

          {/* LOADING */}

          {loading && (
            <View className="mt-4">
              <Skeleton />
            </View>
          )}

          {/* END */}

          {!hasMoreRef.current && (
            <Text className="mt-4 text-center text-gray-500">
              No more communities
            </Text>
          )}

          <View className="h-4" />
        </View>
      </ScrollView>
    </View>
  );
}

function getCommunityCover(image: string | string[] | null | undefined) {
  if (Array.isArray(image)) {
    return image.find(
      (url) => typeof url === "string" && url.trim().length > 0
    );
  }

  if (typeof image === "string" && image.trim()) {
    return image;
  }

  return "";
}