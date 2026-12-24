import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { ChevronRight } from "lucide-react-native";

import { apiRequest } from "@/utils/api";
import { useNavigation } from "@/utils/useNavigation";
import { useOnboardingGuard } from "@/utils/useOnboardingGuard";

interface Community {
  id: number;
  name: string;
}

interface Tribe {
  id: number;
  name: string;
  community_count: number;

  expanded?: boolean;
  loading?: boolean;
  communityPage?: number;
  hasMoreCommunities?: boolean;

  communities?: Community[];
}

export default function DiscoverCommunities() {
  const { push } = useNavigation();

  useOnboardingGuard("discover");

  const [tribes, setTribes] = useState<Tribe[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const initialized = useRef(false);
  const pageRef = useRef(1);
  const loadingTribesRef = useRef(false);
  const loadingCommunitiesRef = useRef<
    Record<number, boolean>
  >({});

  useEffect(() => {
    if (initialized.current) return;

    initialized.current = true;
    load(1);
  }, []);

  async function load(
    pageNumber = pageRef.current
  ) {
    if (
      pageNumber !== 1 &&
      (loadingTribesRef.current ||
        loadingMore ||
        !hasMore)
    ) {
      return;
    }

    loadingTribesRef.current = true;

    try {
      pageNumber === 1
        ? setLoading(true)
        : setLoadingMore(true);

      const data = await apiRequest(
        `api/users/discover-communities/?page=${pageNumber}`
      );

      const newTribes = data.results.map(
        (tribe: Tribe) => ({
          ...tribe,
          expanded: false,
          loading: false,
          communityPage: 1,
          hasMoreCommunities: true,
          communities: [],
        })
      );

      if (pageNumber === 1) {
        setTribes(newTribes);

        if (newTribes.length === 0) {
          push("/auth/star");
          return;
        }
      } else {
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
      }

      pageRef.current++;
      setHasMore(data.next !== null);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      loadingTribesRef.current = false;
    }
  }

  async function toggleTribe(id: number) {
    const tribe = tribes.find(
      (t) => t.id === id
    );

    if (!tribe) return;

    if (tribe.expanded) {
      setTribes((prev) =>
        prev.map((t) => ({
          ...t,
          expanded:
            t.id === id
              ? !t.expanded
              : false,
        }))
      );

      return;
    }

    if (tribe.communities!.length > 0) {
      setTribes((prev) =>
        prev.map((t) => ({
          ...t,
          expanded:
            t.id === id
              ? !t.expanded
              : false,
        }))
      );

      return;
    }

    setTribes((prev) =>
      prev.map((t) => ({
        ...t,
        expanded: t.id === id,
        loading: t.id === id,
      }))
    );

    try {
      const data = await apiRequest(
        `api/users/tribes/${id}/communities/?page=1`
      );

      setTribes((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                expanded: true,
                loading: false,
                communities: data.results,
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
          t.id === id
            ? {
                ...t,
                loading: false,
                expanded: false,
              }
            : t
        )
      );
    }
  }

  async function loadMoreCommunities(
    id: number
  ) {
    if (loadingCommunitiesRef.current[id])
      return;

    loadingCommunitiesRef.current[id] =
      true;

    try {
      const tribe = tribes.find(
        (t) => t.id === id
      );

      if (
        !tribe ||
        tribe.loading ||
        !tribe.hasMoreCommunities
      ) {
        return;
      }

      setTribes((prev) =>
        prev.map((t) =>
          t.id === id
            ? { ...t, loading: true }
            : t
        )
      );

      try {
        const data = await apiRequest(
          `api/users/tribes/${id}/communities/?page=${tribe.communityPage}`
        );

        setTribes((prev) =>
          prev.map((t) => {
            if (t.id !== id) return t;

            const existing = new Set(
              t.communities!.map(
                (c) => c.id
              )
            );

            return {
              ...t,
              loading: false,
              communities: [
                ...t.communities!,
                ...data.results.filter(
                  (c: Community) =>
                    !existing.has(c.id)
                ),
              ],
              communityPage:
                t.communityPage! + 1,
              hasMoreCommunities:
                data.next !== null,
            };
          })
        );
      } catch (err) {
        console.error(err);

        setTribes((prev) =>
          prev.map((t) =>
            t.id === id
              ? {
                  ...t,
                  loading: false,
                  expanded: false,
                }
              : t
          )
        );
      }
    } finally {
      loadingCommunitiesRef.current[id] =
        false;
    }
  }

  function handleScroll({
    nativeEvent,
  }: {
    nativeEvent: {
      layoutMeasurement: {
        height: number;
      };
      contentOffset: {
        y: number;
      };
      contentSize: {
        height: number;
      };
    };
  }) {
    if (
      loadingTribesRef.current ||
      loadingMore ||
      !hasMore
    ) {
      return;
    }

    const {
      layoutMeasurement,
      contentOffset,
      contentSize,
    } = nativeEvent;

    const distanceFromBottom =
      contentSize.height -
      (contentOffset.y +
        layoutMeasurement.height);

    if (distanceFromBottom <= 300) {
      load();
    }
  }

  function toggle(id: number) {
    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
    );
  }

  async function save() {
    if (selected.length > 0) {
      await apiRequest(
        "api/users/discover-join/",
        {
          method: "POST",
          data: {
            community_ids: selected,
          },
        }
      );
    }

    push("/auth/star");
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-6 dark:bg-gray-950">
        <ActivityIndicator
          size="small"
          color="#4f46e5"
        />

        <Text className="mt-3 text-sm text-gray-500 dark:text-gray-400">
          Loading...
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 45,
          paddingBottom: 32,
        }}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={200}
      >
        <Text className="text-3xl font-bold text-gray-900 dark:text-white">
          Discover Communities
        </Text>

        <Text className="mt-2 text-base text-gray-500 dark:text-gray-400">
          Pick communities that match your
          interests.
        </Text>

        <Text className="mb-8 mt-2 text-sm font-medium text-indigo-600 dark:text-indigo-400">
          Select at least one community to
          continue.
        </Text>

        {tribes.map((tribe) => (
          <View
            key={tribe.id}
            className="mb-10"
          >
            <Pressable
              onPress={() =>
                toggleTribe(tribe.id)
              }
              className="mb-4 flex-row items-center justify-between"
            >
              <View className="flex-1 pr-4">
                <Text className="text-xl font-bold text-gray-900 dark:text-white">
                  {tribe.name}
                </Text>

                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {tribe.community_count}{" "}
                  communities
                </Text>
              </View>

              <ChevronRight
                size={22}
                color={
                  tribe.expanded
                    ? "#4f46e5"
                    : "#9ca3af"
                }
                style={{
                  transform: [
                    {
                      rotate: tribe.expanded
                        ? "90deg"
                        : "0deg",
                    },
                  ],
                }}
              />
            </Pressable>

            {tribe.expanded && (
              <View className="max-h-96">
                <ScrollView
                  nestedScrollEnabled
                  showsVerticalScrollIndicator
                  onScroll={({
                    nativeEvent,
                  }) => {
                    const {
                      layoutMeasurement,
                      contentOffset,
                      contentSize,
                    } = nativeEvent;

                    const distanceFromBottom =
                      contentSize.height -
                      (contentOffset.y +
                        layoutMeasurement.height);

                    if (
                      distanceFromBottom <=
                        100 &&
                      !tribe.loading &&
                      tribe.hasMoreCommunities
                    ) {
                      loadMoreCommunities(
                        tribe.id
                      );
                    }
                  }}
                  scrollEventThrottle={200}
                  contentContainerStyle={{
                    paddingBottom: 4,
                  }}
                >
                  <View className="flex-row flex-wrap">
                    {tribe.communities?.map(
                      (community) => {
                        const active =
                          selected.includes(
                            community.id
                          );

                        return (
                          <View
                            key={community.id}
                            className="w-1/2 p-1.5"
                          >
                            <Pressable
                              onPress={() =>
                                toggle(
                                  community.id
                                )
                              }
                              className={[
                                "min-h-[70px] items-center justify-center rounded-xl border p-4",
                                active
                                  ? "border-indigo-600 bg-indigo-600"
                                  : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900",
                              ].join(" ")}
                            >
                              <Text
                                className={[
                                  "text-center text-sm font-semibold",
                                  active
                                    ? "text-white"
                                    : "text-gray-900 dark:text-white",
                                ].join(" ")}
                              >
                                {
                                  community.name
                                }
                              </Text>
                            </Pressable>
                          </View>
                        );
                      }
                    )}
                  </View>

                  {tribe.loading && (
                    <View className="items-center py-4">
                      <ActivityIndicator
                        size="small"
                        color="#4f46e5"
                      />

                      <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        Loading...
                      </Text>
                    </View>
                  )}
                </ScrollView>
              </View>
            )}
          </View>
        ))}

        <Pressable
          onPress={save}
          disabled={selected.length === 0}
          className={[
            "mt-2 w-full items-center rounded-xl py-3",
            selected.length === 0
              ? "bg-gray-300 dark:bg-gray-700"
              : "bg-indigo-600",
          ].join(" ")}
        >
          <Text
            className={[
              "text-sm font-bold",
              selected.length === 0
                ? "text-gray-500 dark:text-gray-400"
                : "text-white",
            ].join(" ")}
          >
            Continue
          </Text>
        </Pressable>

        {loadingMore && (
          <View className="items-center py-6">
            <ActivityIndicator
              size="small"
              color="#4f46e5"
            />

            <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Loading more...
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}