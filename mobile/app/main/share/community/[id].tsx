import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { useLocalSearchParams } from "expo-router";

import { apiRequest } from "@/utils/api";
import PostCard from "@/components/PostCard";
import Skeleton from "@/components/Skeleton";
import { useNavigation } from "@/utils/useNavigation";

interface Community {
  id: string;
  name: string;
  cover_image: string;
}

export default function CommunitySharePage() {
  const params = useLocalSearchParams<{
    id?: string | string[];
  }>();

  const postId = Array.isArray(params.id)
    ? params.id[0]
    : params.id;

  const [post, setPost] = useState<any>(null);
  const { back } = useNavigation();

  const [text, setText] = useState("");
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loadingCommunities, setLoadingCommunities] =
    useState(true);

  const MAX_COMMUNITIES = 10;

  const [postLoading, setPostLoading] =
    useState(true);

  const [
    selectedCommunities,
    setSelectedCommunities,
  ] = useState<Set<string>>(new Set());

  const loadingRef = useRef(false);

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [loadingMore, setLoadingMore] =
    useState(false);

  useEffect(() => {
    const fetchPost = async () => {
      try {
        const res = await apiRequest(
          `api/post/${postId}/`
        );

        setPost(res);
      } catch (error) {
        console.error(
          "Failed to fetch post:",
          error
        );
      } finally {
        setPostLoading(false);
      }
    };

    if (postId) {
      fetchPost();
    }
  }, [postId]);

  const handleShare = async () => {
    if (
      !postId ||
      selectedCommunities.size === 0
    ) {
      return;
    }

    try {
      setSharing(true);

      const res = await apiRequest(
        `api/post/${postId}/community-share/`,
        {
          method: "POST",
          data: {
            community_ids: Array.from(
              selectedCommunities
            ),
            share_text: text.trim(),
          },
        }
      );

      console.log(
        "COMMUNITY SHARE RESPONSE:",
        res
      );

      if (res.status === "approved") {
        Alert.alert(
          "Success",
          "Shared successfully"
        );
      } else if (res.status === "pending") {
        Alert.alert(
          "Submitted",
          "Waiting for community approval"
        );
      } else if (res.status === "mixed") {
        Alert.alert(
          "Share submitted",
          `Shared to ${res.approved_count} ${
            res.approved_count === 1
              ? "community"
              : "communities"
          }. ${
            res.pending_count
          } waiting for approval.`
        );
      } else if (
        res.status === "already_shared"
      ) {
        Alert.alert(
          "Already shared",
          "Already shared to the selected communities."
        );
      }

      back();
    } catch (error) {
      console.error(
        "Failed to share post:",
        error
      );

      Alert.alert(
        "Error",
        "Failed to share post."
      );
    } finally {
      setSharing(false);
    }
  };

  const loadCommunities = useCallback(
    async (pageNumber: number) => {
      if (loadingRef.current) {
        return;
      }

      if (pageNumber > 1 && !hasMore) {
        return;
      }

      loadingRef.current = true;

      if (pageNumber === 1) {
        setLoadingCommunities(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const res = await apiRequest(
          `api/communities/joined-communities/?page=${pageNumber}`
        );

        console.log(
          "COMMUNITY RESPONSE:",
          res
        );

        const newCommunities: Community[] =
          Array.isArray(res?.results)
            ? res.results
            : [];

        setCommunities((prev) => {
          if (pageNumber === 1) {
            return newCommunities;
          }

          const existingIds = new Set(
            prev.map(
              (community) => community.id
            )
          );

          const uniqueCommunities =
            newCommunities.filter(
              (community) =>
                !existingIds.has(
                  community.id
                )
            );

          return [
            ...prev,
            ...uniqueCommunities,
          ];
        });

        const nextExists = Boolean(res?.next);

        setHasMore(nextExists);

        if (nextExists) {
          setPage(pageNumber + 1);
        }
      } catch (error) {
        console.error(
          "Failed to fetch communities:",
          error
        );
      } finally {
        loadingRef.current = false;
        setLoadingCommunities(false);
        setLoadingMore(false);
      }
    },
    [hasMore]
  );

  useEffect(() => {
    loadCommunities(1);
  }, [loadCommunities]);

  const handleScroll = (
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

    const isNearBottom =
      layoutMeasurement.height +
        contentOffset.y >=
      contentSize.height -
        paddingToBottom;

    if (isNearBottom) {
      loadCommunities(page);
    }
  };

  const toggleCommunity = (
    communityId: string
  ) => {
    setSelectedCommunities((prev) => {
      const next = new Set(prev);

      if (next.has(communityId)) {
        next.delete(communityId);
        return next;
      }

      if (
        next.size >= MAX_COMMUNITIES
      ) {
        Alert.alert(
          "Maximum reached",
          `You can only share to ${MAX_COMMUNITIES} communities at once.`
        );

        return prev;
      }

      next.add(communityId);

      return next;
    });
  };

  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
      {/* TOP SECTION */}

      <View className="border-b border-gray-200 bg-white dark:border-zinc-800 dark:bg-gray-900">
        <View className="px-4 py-4">
          <Text className="text-center text-lg font-semibold text-gray-800 dark:text-white">
            Share to Community
          </Text>

          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Write something... (optional)"
            placeholderTextColor="#9ca3af"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            className="mt-4 min-h-[90px] w-full rounded-xl border border-gray-300 bg-gray-100 p-3 text-sm text-gray-800 dark:border-zinc-700 dark:bg-gray-900 dark:text-gray-200"
          />
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingBottom: 150,
        }}
        onScroll={handleScroll}
        scrollEventThrottle={300}
        showsVerticalScrollIndicator={false}
      >
        {/* ORIGINAL POST */}

        <View className="px-4 py-4">
          <Text className="mb-3 text-sm font-semibold text-gray-600 dark:text-gray-400">
            Original Post
          </Text>

          {postLoading ? (
            <Skeleton />
          ) : post ? (
            <PostCard
              post={post}
              hideStarButton={true}
              showJoinButton={false}
              canRepost={false}
            />
          ) : (
            <Text className="py-8 text-center text-sm text-red-500">
              Failed to load the original
              post.
            </Text>
          )}
        </View>

        {/* COMMUNITIES */}

        <View className="px-4 pb-8">
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-sm font-semibold text-gray-600 dark:text-gray-400">
              Choose communities
            </Text>

            <Text
              className={`text-xs font-medium ${
                selectedCommunities.size >=
                MAX_COMMUNITIES
                  ? "text-indigo-600"
                  : "text-gray-500"
              }`}
            >
              {selectedCommunities.size}/
              {MAX_COMMUNITIES}
            </Text>
          </View>

          {loadingCommunities ? (
            <Skeleton />
          ) : communities.length === 0 ? (
            <Text className="py-8 text-center text-sm text-gray-500">
              You haven't joined any
              communities yet.
            </Text>
          ) : (
            <View>
              {communities.map(
                (community) => {
                  const selected =
                    selectedCommunities.has(
                      community.id
                    );

                  return (
                    <Pressable
                      key={community.id}
                      onPress={() =>
                        toggleCommunity(
                          community.id
                        )
                      }
                      className={`mb-4 w-full overflow-hidden rounded-xl border active:opacity-90 ${
                        selected
                          ? "border-indigo-600"
                          : "border-gray-200 dark:border-zinc-800"
                      }`}
                    >
                      {/* COVER */}

                      <Image
                        source={{
                          uri:
                            community.cover_image ||
                            "https://via.placeholder.com/600x300",
                        }}
                        resizeMode="cover"
                        className="h-32 w-full"
                      />

                      {/* INFO */}

                      <View className="flex-row items-center justify-between p-4">
                        <View className="flex-1">
                          <Text className="font-semibold text-gray-800 dark:text-white">
                            {community.name}
                          </Text>
                        </View>

                        {selected && (
                          <View className="h-7 w-7 items-center justify-center rounded-full bg-indigo-600">
                            <Text className="font-bold text-white">
                              ✓
                            </Text>
                          </View>
                        )}
                      </View>
                    </Pressable>
                  );
                }
              )}
            </View>
          )}

          {/* LOAD MORE */}

          {loadingMore && (
            <View className="py-4">
              <Skeleton />
            </View>
          )}

          {hasMore && !loadingMore && (
            <View className="h-10" />
          )}
        </View>
      </ScrollView>

      {/* SHARE BUTTON */}

      <View className="absolute bottom-0 left-0 right-0 border-t border-gray-200 bg-white px-4 pb-8 pt-4 dark:border-gray-800 dark:bg-gray-950">
        <Pressable
          disabled={
            selectedCommunities.size ===
              0 || sharing
          }
          onPress={handleShare}
          className={`w-full rounded-xl py-3 ${
            selectedCommunities.size > 0 &&
            !sharing
              ? "bg-indigo-600 active:opacity-80"
              : "bg-gray-200 dark:bg-gray-800"
          }`}
        >
          <Text
            className={`text-center text-sm font-semibold ${
              selectedCommunities.size > 0 &&
              !sharing
                ? "text-white"
                : "text-gray-400"
            }`}
          >
            {sharing
              ? "Sharing..."
              : selectedCommunities.size >
                0
              ? `Share to ${selectedCommunities.size} ${
                  selectedCommunities.size ===
                  1
                    ? "community"
                    : "communities"
                }`
              : "Select a community"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}