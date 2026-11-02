import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { apiRequest } from "@/utils/api";
import { useNavigation } from "@/utils/useNavigation";
import Skeleton from "@/components/Skeleton";

import { ChevronRight } from "lucide-react-native";

interface Community {
  id: number;
  name: string;
  members: number;
  cover_image?: string;
}

interface Tribe {
  id: number;
  name: string;
  community_count: number;

  communities?: Community[];
  expanded?: boolean;
  loading?: boolean;
  communityPage?: number;
  hasMoreCommunities?: boolean;
}

export default function DiscoverPage() {
  const { push } = useNavigation();

  const [tribes, setTribes] =
    useState<Tribe[]>([]);

  const [hasMore, setHasMore] =
    useState(true);

  const [loading, setLoading] =
    useState(false);

  const [initialLoading, setInitialLoading] =
    useState(true);

  const initialized =
    useRef(false);

  const pageRef =
    useRef(1);

  const loadingRef =
    useRef(false);

  async function loadTribes(
    pageNumber = pageRef.current
  ) {
    if (
      pageNumber !== 1 &&
      (loadingRef.current ||
        loading ||
        !hasMore)
    ) {
      return;
    }

    setLoading(true);

    if (pageNumber === 1) {
      setInitialLoading(true);
    }

    loadingRef.current = true;

    try {
      const data = await apiRequest(
        `api/users/discover-communities/?page=${pageNumber}`
      );

      const newTribes =
        data.results.map(
          (t: Tribe) => ({
            ...t,
            communities: [],
            expanded: false,
            loading: false,
            communityPage: 1,
            hasMoreCommunities: true,
          })
        );

      setTribes((prev) => {
        const existing = new Set(
          prev.map((t) => t.id)
        );

        return [
          ...prev,
          ...newTribes.filter(
            (t: Tribe) =>
              !existing.has(t.id)
          ),
        ];
      });

      pageRef.current++;

      setHasMore(
        data.next !== null
      );
    } finally {
      setLoading(false);

      if (pageNumber === 1) {
        setInitialLoading(false);
      }

      loadingRef.current = false;
    }
  }

  useEffect(() => {
    if (initialized.current) {
      return;
    }

    initialized.current = true;

    loadTribes(1);
  }, []);

  async function toggleTribe(
    tribeId: number
  ) {
    const tribe = tribes.find(
      (t) => t.id === tribeId
    );

    if (!tribe) return;

    if (tribe.expanded) {
      setTribes((prev) =>
        prev.map((t) => ({
          ...t,
          expanded:
            t.id === tribeId,
          loading:
            t.id === tribeId,
        }))
      );

      return;
    }

    if (
      tribe.communities!.length === 0
    ) {
      setTribes((prev) =>
        prev.map((t) => ({
          ...t,
          expanded:
            t.id === tribeId,
          loading:
            t.id === tribeId,
        }))
      );

      try {
        const data =
          await apiRequest(
            `api/users/tribes/${tribeId}/communities/?page=1`
          );

        setTribes((prev) =>
          prev.map((t) =>
            t.id === tribeId
              ? {
                  ...t,
                  expanded: true,
                  loading: false,
                  communities:
                    data.results,
                  communityPage: 2,
                  hasMoreCommunities:
                    data.next !== null,
                }
              : t
          )
        );
      } catch (err) {
        console.error(err);

        setTribes((prev) =>
          prev.map((t) =>
            t.id === tribeId
              ? {
                  ...t,
                  loading: false,
                  expanded: false,
                }
              : t
          )
        );
      }
    } else {
      setTribes((prev) =>
        prev.map((t) => ({
          ...t,
          expanded:
            t.id === tribeId,
        }))
      );
    }
  }

  async function loadMoreCommunities(
    tribeId: number
  ) {
    if (loadingRef.current) {
      return;
    }

    try {
      const tribe = tribes.find(
        (t) => t.id === tribeId
      );

      if (
        !tribe ||
        tribe.loading ||
        !tribe.hasMoreCommunities
      ) {
        return;
      }

      loadingRef.current = true;

      setTribes((prev) =>
        prev.map((t) =>
          t.id === tribeId
            ? {
                ...t,
                loading: true,
              }
            : t
        )
      );

      const data =
        await apiRequest(
          `api/users/tribes/${tribeId}/communities/?page=${tribe.communityPage}`
        );

      setTribes((prev) =>
        prev.map((t) =>
          t.id === tribeId
            ? {
                ...t,
                loading: false,
                communities: [
                  ...(t.communities ?? []),
                  ...data.results,
                ],
                communityPage:
                  (t.communityPage ?? 1) +
                  1,
                hasMoreCommunities:
                  data.next !== null,
              }
            : t
        )
      );
    } finally {
      loadingRef.current = false;
    }
  }

  const handleMainScroll = (
    event: any
  ) => {
    if (
      loadingRef.current ||
      !hasMore
    ) {
      return;
    }

    const {
      layoutMeasurement,
      contentOffset,
      contentSize,
    } = event.nativeEvent;

    const paddingToBottom = 300;

    if (
      layoutMeasurement.height +
        contentOffset.y >=
      contentSize.height -
        paddingToBottom
    ) {
      loadTribes();
    }
  };

  const handleCommunityScroll = (
    event: any,
    tribeId: number
  ) => {
    const {
      layoutMeasurement,
      contentOffset,
      contentSize,
    } = event.nativeEvent;

    const paddingToBottom = 100;

    if (
      layoutMeasurement.height +
        contentOffset.y >=
      contentSize.height -
        paddingToBottom
    ) {
      loadMoreCommunities(
        tribeId
      );
    }
  };

  if (initialLoading) {
    return (
      <View className="flex-1 bg-white px-4 pt-20 dark:bg-gray-950">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 80,
          paddingBottom: 40,
        }}
        onScroll={handleMainScroll}
        scrollEventThrottle={300}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-6xl self-center">
          {/* HEADER */}

          <Text className="mb-2 text-3xl font-bold text-gray-700 dark:text-gray-200">
            Discover
          </Text>

          <Text className="mb-8 text-gray-500">
            Browse tribes and communities.
          </Text>

          {/* TRIBES */}

          <View>
            {tribes.map((tribe) => (
              <View
                key={tribe.id}
                className="mb-6 rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
              >
                {/* TRIBE HEADER */}

                <View className="mb-5 flex-row items-center justify-between">
                  <Pressable
                    onPress={() =>
                      push(
                        `/main/tribe/${tribe.id}`
                      )
                    }
                    className="flex-1 active:opacity-70"
                  >
                    <Text className="text-2xl font-bold text-gray-700 dark:text-gray-200">
                      {tribe.name}
                    </Text>

                    <Text className="mt-1 text-sm text-gray-500">
                      {
                        tribe.community_count
                      }{" "}
                      communities
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      toggleTribe(
                        tribe.id
                      )
                    }
                    className="ml-3 rounded-full p-2 active:bg-gray-100 dark:active:bg-gray-800"
                  >
                    <ChevronRight
                      size={24}
                      color="#6b7280"
                      style={{
                        transform: [
                          {
                            rotate:
                              tribe.expanded
                                ? "90deg"
                                : "0deg",
                          },
                        ],
                      }}
                    />
                  </Pressable>
                </View>

                {/* COMMUNITIES */}

                {tribe.expanded && (
                  <ScrollView
                    className="max-h-96"
                    nestedScrollEnabled
                    showsVerticalScrollIndicator
                    onScroll={(event) =>
                      handleCommunityScroll(
                        event,
                        tribe.id
                      )
                    }
                    scrollEventThrottle={300}
                  >
                    <View>
                      {tribe.communities?.map(
                        (community) => (
                          <Pressable
                            key={
                              community.id
                            }
                            onPress={() =>
                              push(
                                `/main/community/${community.id}`
                              )
                            }
                            className="mb-3 w-full rounded-2xl border border-gray-200 bg-gray-50 px-5 py-3 active:border-indigo-600 active:bg-indigo-600 dark:border-gray-700 dark:bg-gray-800"
                          >
                            <Text className="font-medium text-gray-700 dark:text-gray-200">
                              {
                                community.name
                              }
                            </Text>
                          </Pressable>
                        )
                      )}

                      {tribe.loading && (
                        <View className="py-3">
                          <Skeleton />
                        </View>
                      )}

                      {tribe.communities
                        ?.length ===
                        0 &&
                        !tribe.loading && (
                          <Text className="py-4 text-center text-sm text-gray-500">
                            No communities
                            found.
                          </Text>
                        )}
                    </View>
                  </ScrollView>
                )}
              </View>
            ))}
          </View>

          {/* MAIN LOADING */}

          {loading &&
            !initialLoading && (
              <Text className="py-6 text-center text-gray-500">
                Loading...
              </Text>
            )}

          {!hasMore && (
            <Text className="py-6 text-center text-gray-500">
              No more tribes
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}