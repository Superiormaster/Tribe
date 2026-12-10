import React, {
  useCallback,
  useEffect,
  useRef,
} from "react";

import {
  Image,
  Pressable,
  Text,
  View,
  ScrollView,
  ActivityIndicator,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";

import AppLink from "@/components/AppLink";
import SearchSkeleton from "./SearchSkeleton";
import ReelCard from "@/components/ReelCard";
import PostCard from "@/components/PostCard";
import RepostCard from "@/components/repost/RepostCard";
import ShareCard from "@/components/share/SharePostCard";
import { normalizeImageUri } from "@/utils/normalizeImageUri";

type Props = {
  query: string;
  results: any;
  currentUser: any;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  activeTab: string;
  setActiveTab: (v: any) => void;
  loadMore: () => Promise<void>;
};

export default function SearchResults({
  query,
  results,
  loading,
  loadingMore,
  hasMore,
  activeTab,
  setActiveTab,
  currentUser,
  loadMore,
}: Props) {
  const scrollYRef = useRef(0);
  const viewportHeightRef = useRef(0);
  const contentHeightRef = useRef(0);
  const loadMoreLockRef = useRef(false);

  // Reset scroll tracking when the search or category changes.
  useEffect(() => {
    scrollYRef.current = 0;
    viewportHeightRef.current = 0;
    contentHeightRef.current = 0;
    loadMoreLockRef.current = false;
  }, [query, activeTab]);

  // AUTOMATIC LOAD MORE
  const checkLoadMore = useCallback(() => {
    if (
      !query.trim() ||
      activeTab === "all" ||
      loading ||
      loadingMore ||
      !hasMore ||
      loadMoreLockRef.current
    ) {
      return;
    }

    const distanceFromBottom =
      contentHeightRef.current -
      (
        scrollYRef.current +
        viewportHeightRef.current
      );

    const threshold = Math.max(
      500,
      viewportHeightRef.current * 1.25
    );

    if (distanceFromBottom > threshold) {
      return;
    }

    loadMoreLockRef.current = true;

    loadMore()
      .catch((error) => {
        console.error("Search pagination failed:", error);
      })
      .finally(() => {
        loadMoreLockRef.current = false;
      });
  }, [
    query,
    activeTab,
    loading,
    loadingMore,
    hasMore,
    loadMore,
  ]);

  // CHECK WHEN USER SCROLLS
  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const {
        contentOffset,
        layoutMeasurement,
        contentSize,
      } = event.nativeEvent;

      scrollYRef.current = contentOffset.y;
      viewportHeightRef.current = layoutMeasurement.height;
      contentHeightRef.current = contentSize.height;

      checkLoadMore();
    },
    [checkLoadMore]
  );

  // CHECK WHEN MORE CONTENT IS RENDERED
  const handleContentSizeChange = useCallback(
    (_width: number, height: number) => {
      contentHeightRef.current = height;

      checkLoadMore();
    },
    [checkLoadMore]
  );

  // CHECK AFTER LOADING STATE CHANGES
  useEffect(() => {
    if (
      !loading &&
      !loadingMore &&
      hasMore &&
      activeTab !== "all"
    ) {
      const frame = requestAnimationFrame(() => {
        checkLoadMore();
      });

      return () => cancelAnimationFrame(frame);
    }
  }, [
    loading,
    loadingMore,
    hasMore,
    activeTab,
    checkLoadMore,
  ]);

  if (!query?.trim()) return null;

  if (loading) {
    return <SearchSkeleton />;
  }

  const users = results?.users || [];
  const tribes = results?.tribes || [];
  const communities = results?.communities || [];
  const posts = results?.posts || [];

  const isAll = activeTab === "all";

  const visibleUsers = isAll
    ? users.slice(0, 5)
    : activeTab === "people"
      ? users
      : [];

  const visibleTribes = isAll
    ? tribes.slice(0, 5)
    : activeTab === "tribes"
      ? tribes
      : [];

  const visibleCommunities = isAll
    ? communities.slice(0, 5)
    : activeTab === "communities"
      ? communities
      : [];

  const visiblePosts = isAll
    ? posts.slice(0, 5)
    : activeTab === "posts"
      ? posts
      : [];

  const noResults =
    users.length === 0 &&
    tribes.length === 0 &&
    communities.length === 0 &&
    posts.length === 0;

  if (noResults) {
    return (
      <View className="flex-1 items-center justify-center py-10">
        <Text className="text-base font-semibold text-gray-600 dark:text-gray-300">
          No results found
        </Text>

        <Text className="mt-1 text-sm text-gray-400">
          Try searching with different keywords.
        </Text>
      </View>
    );
  }

  const showSeeAll = (
    category: string,
    count: number
  ) => {
    if (!isAll || count <= 5) return null;

    return (
      <Pressable
        onPress={() => setActiveTab(category)}
        className="self-start py-2"
      >
        <Text className="text-sm font-semibold text-indigo-500">
          See all {count} results →
        </Text>
      </Pressable>
    );
  };

  const showEmptyCategory =
    !isAll &&
    (
      (activeTab === "people" && users.length === 0) ||
      (activeTab === "tribes" && tribes.length === 0) ||
      (activeTab === "communities" && communities.length === 0) ||
      (activeTab === "posts" && posts.length === 0)
    );

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{
        paddingHorizontal: 8,
        paddingBottom: 40,
        paddingTop: 16,
        gap: 24,
      }}
      showsVerticalScrollIndicator
      nestedScrollEnabled
      keyboardShouldPersistTaps="handled"
      onScroll={handleScroll}
      onContentSizeChange={handleContentSizeChange}
      onLayout={(event) => {
        viewportHeightRef.current =
          event.nativeEvent.layout.height;

        checkLoadMore();
      }}
      scrollEventThrottle={16}
    >

      {/* PEOPLE */}
      {visibleUsers.map((u: any) => {
        const avatar = normalizeImageUri(u.avatar);
      
        return (
          <AppLink
            key={u.id}
            href={`/main/profile/${u.username}`}
            className="flex-row items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900"
          >
            {avatar ? (
              <Image
                source={{ uri: avatar }}
                accessibilityLabel={u.username}
                className="h-11 w-11 rounded-full"
                resizeMode="cover"
              />
            ) : (
              <View className="h-11 w-11 items-center justify-center rounded-full bg-gray-400">
                <Text className="font-bold text-white">
                  {u.username?.slice(0, 2).toUpperCase()}
                </Text>
              </View>
            )}
      
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-200">
              {u.username}
            </Text>
          </AppLink>
        );
      })}

      {/* TRIBES */}
      {visibleTribes.length > 0 && (
        <View className="gap-3">
          <Text className="text-sm font-bold text-gray-700 dark:text-gray-200">
            🔥 Tribes
          </Text>

          {visibleTribes.map((t: any) => (
            <AppLink
              key={t.id}
              href={`/main/tribe/${t.id}`}
              className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
            >
              <Text className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                {t.name}
              </Text>
            </AppLink>
          ))}

          {showSeeAll("tribes", tribes.length)}
        </View>
      )}

      {/* COMMUNITIES */}
      {visibleCommunities.length > 0 && (
        <View className="gap-3">
          <Text className="text-sm font-bold text-gray-700 dark:text-gray-200">
            💬 Communities
          </Text>
      
          {visibleCommunities.map((c: any) => {
            const coverImage = normalizeImageUri(c.cover_image);
      
            return (
              <AppLink
                key={c.id}
                href={`/main/community/${c.id}`}
                className="flex-row items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900"
              >
                {coverImage ? (
                  <Image
                    source={{ uri: coverImage }}
                    accessibilityLabel={c.name}
                    className="h-11 w-11 rounded-full"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="h-11 w-11 items-center justify-center rounded-full bg-gray-400">
                    <Text className="font-bold text-white">
                      {c.name?.slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                )}
      
                <Text className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  {c.name}
                </Text>
              </AppLink>
            );
          })}
      
          {showSeeAll("communities", communities.length)}
        </View>
      )}

      {/* POSTS */}
      {visiblePosts.length > 0 && (
        <View className="gap-4">
          <Text className="text-sm font-bold text-gray-700 dark:text-gray-200">
            📝 Posts
          </Text>

          {visiblePosts.map((p: any) => (
            <View
              key={`${p.feed_type || p.type || "post"}-${p.id}`}
            >
              {p.feed_type === "share" ||
              p.type === "share" ? (
                <ShareCard
                  share={p}
                  currentUser={currentUser}
                  context="search"
                />
              ) : p.feed_type === "repost" ||
                p.type === "repost" ? (
                <RepostCard
                  repost={p}
                  context="search"
                  currentUser={currentUser}
                  handlePostAction={() => {}}
                  hideStarButton
                />
              ) : p.content_type === "short_video" ? (
                <ReelCard
                  post={p}
                  context="search"
                  showEntertainment
                />
              ) : (
                <PostCard
                  post={p}
                  context="search"
                  hideCommunityName
                  hideStarButton
                  isEmbedded
                  showPinnedLabel={false}
                  showManageButtons={false}
                />
              )}
            </View>
          ))}

          {showSeeAll("posts", posts.length)}
        </View>
      )}

      {/* EMPTY CATEGORY */}
      {showEmptyCategory && (
        <View className="items-center py-10">
          <Text className="text-sm text-gray-500 dark:text-gray-400">
            No {activeTab} found for "{query}".
          </Text>
        </View>
      )}

      {/* LOADING MORE */}
      {!isAll && loadingMore && (
        <View className="items-center justify-center py-5">
          <ActivityIndicator
            size="small"
            color="#6366F1"
          />

          <Text className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            Loading more results...
          </Text>
        </View>
      )}

      {/* END OF RESULTS */}
      {!isAll &&
        !loadingMore &&
        !hasMore &&
        !showEmptyCategory &&
        visibleUsers.length +
          visibleTribes.length +
          visibleCommunities.length +
          visiblePosts.length > 0 && (
          <View className="items-center py-5">
            <Text className="text-xs text-gray-400">
              You've reached the end of the results.
            </Text>
          </View>
        )}

    </ScrollView>
  );
}