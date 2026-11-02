import {
  useEffect,
  useState,
  useCallback,
} from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";
import PostCard from "@/components/PostCard";
import RepostCard from "@/components/repost/RepostCard";
import ReelCard from "@/components/ReelCard";
import ShareCard from "@/components/share/SharePostCard";
import { Bookmark } from "lucide-react-native";

import { apiRequest } from "@/utils/api";

type FeedItem = {
  id: number;
  type: "post" | "reel" | "share" | "repost";
  post?: any;
  repost?: any;
  share?: any;
  created_at?: string;
};

export default function BookmarksPage() {
  const { push } = useNavigation();

  const [posts, setPosts] =
    useState<FeedItem[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [loadingMore, setLoadingMore] =
    useState(false);

  const [nextUrl, setNextUrl] =
    useState<string | null>(null);

  const fetchBookmarks =
    useCallback(async () => {
      try {
        setLoading(true);

        const data = await apiRequest(
          "api/bookmarks/"
        );

        const results =
          data.results || [];

        setPosts(results);

        setNextUrl(
          data.next || null
        );
      } catch (err) {
        console.error(
          "Failed to fetch bookmarks:",
          err
        );
      } finally {
        setLoading(false);
      }
    }, []);

  const loadMore = async () => {
    if (
      !nextUrl ||
      loadingMore
    ) {
      return;
    }

    try {
      setLoadingMore(true);

      const data =
        await apiRequest(nextUrl);

      const results =
        data.results || [];

      setPosts((prev) => [
        ...prev,
        ...results,
      ]);

      setNextUrl(
        data.next || null
      );
    } catch (err) {
      console.error(
        "Failed to load more bookmarks:",
        err
      );
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchBookmarks();
  }, [fetchBookmarks]);

  const removeBookmark = (
    bookmarkId: number
  ) => {
    setPosts((prev) =>
      prev.filter(
        (item) =>
          Number(item.id) !==
          Number(bookmarkId)
      )
    );
  };

  return (
    <View className="flex-1 bg-gray-200 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: 56,
          paddingBottom: 96,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-3xl self-center">
          {/* HEADER */}

          <View className="border-b border-gray-300 bg-gray-200 p-4 dark:border-gray-800 dark:bg-gray-950">
            <Text className="text-2xl font-bold text-gray-700 dark:text-gray-200">
              Bookmarks
            </Text>

            <Text className="mt-1 text-sm text-gray-500">
              Posts you've saved for later.
            </Text>
          </View>

          {/* LOADING */}

          {loading && (
            <View className="items-center justify-center py-10">
              <ActivityIndicator
                size="small"
                color="#6b7280"
              />

              <Text className="mt-3 text-gray-500">
                Loading bookmarks...
              </Text>
            </View>
          )}

          {/* EMPTY */}

          {!loading &&
            posts.length === 0 && (
              <View className="items-center justify-center px-6 py-20">
                <View className="mb-3">
                  <Bookmark
                    size={42}
                    color="#6b7280"
                  />
                </View>

                <Text className="text-lg font-semibold text-gray-700 dark:text-gray-200">
                  No bookmarks yet
                </Text>

                <Text className="mt-1 text-center text-sm text-gray-500">
                  Posts you bookmark will appear here.
                </Text>
              </View>
            )}

          {/* BOOKMARKED CONTENT */}

          <View className="mt-3 px-1">
            {posts.map((item) => {
              if (item.type === "share") {
                const share =
                  item.share;

                if (!share) {
                  return null;
                }

                return (
                  <View
                    key={`share-${item.id}`}
                    className="relative mb-4 w-full max-w-full overflow-hidden"
                  >
                    <ShareCard
                      share={share}
                      currentUser={
                        undefined
                      }
                      starredUserIds={
                        new Set()
                      }
                      hideStarButton
                    />
                  </View>
                );
              }

              if (
                item.type ===
                "repost"
              ) {
                const repost =
                  item.repost;

                if (!repost) {
                  return null;
                }

                return (
                  <View
                    key={`repost-${item.id}`}
                    className="relative mb-4 w-full max-w-full overflow-hidden"
                  >
                    <RepostCard
                      repost={repost}
                      currentUser={
                        undefined
                      }
                      hideStarButton
                      canReport={false}
                    />
                  </View>
                );
              }

              const post =
                item.post;

              if (!post) {
                return null;
              }

              if (
                post.content_type ===
                "short_video"
              ) {
                return (
                  <View
                    key={`reel-${item.id}`}
                    className="relative mb-4 w-full max-w-full overflow-hidden"
                  >
                    <ReelCard
                      post={post}
                      hideCommunityName
                      hideStarButton
                      canEdit={false}
                      canDelete={false}
                      canRepost={false}
                    />
                  </View>
                );
              }

              return (
                <View
                  key={`post-${item.id}`}
                  className="relative mb-4 w-full max-w-full overflow-hidden"
                >
                  <PostCard
                    post={post}
                    hideCommunityName
                    hideStarButton
                    canEdit={false}
                    showPinnedLabel={
                      false
                    }
                    canDelete={false}
                    canRepost={false}
                    setPosts={setPosts}
                    onBookmarkRemoved={() => {
                      removeBookmark(
                        item.id
                      );
                    }}
                    onDelete={() => {
                      removeBookmark(
                        item.id
                      );
                    }}
                  />
                </View>
              );
            })}
          </View>

          {/* LOAD MORE */}

          {nextUrl && (
            <View className="items-center py-6">
              <Pressable
                onPress={loadMore}
                disabled={
                  loadingMore
                }
                className={`rounded-xl bg-gray-200 px-5 py-3 dark:bg-gray-800 ${
                  loadingMore
                    ? "opacity-50"
                    : "active:opacity-70"
                }`}
              >
                {loadingMore ? (
                  <View className="flex-row items-center">
                    <ActivityIndicator
                      size="small"
                      color="#6b7280"
                    />

                    <Text className="ml-2 text-sm text-gray-700 dark:text-gray-200">
                      Loading...
                    </Text>
                  </View>
                ) : (
                  <Text className="text-sm text-gray-700 dark:text-gray-200">
                    Load more
                  </Text>
                )}
              </Pressable>
            </View>
          )}

          {/* END */}

          {!nextUrl &&
            posts.length > 0 && (
              <View className="items-center py-6">
                <Text className="text-center text-sm text-gray-500">
                  You've reached the end.
                </Text>
              </View>
            )}
        </View>
      </ScrollView>
    </View>
  );
}