import {
  useEffect,
  useState,
  useContext,
  useCallback,
} from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useLocalSearchParams } from "expo-router";

import PostCard from "@/components/PostCard";
import RepostCard from "@/components/repost/RepostCard";
import ReelCard from "@/components/ReelCard";
import ShareCard from "@/components/share/SharePostCard";

import { apiRequest } from "@/utils/api";
import { UserContext } from "@/components/UserContext";

type FeedItem = {
  type: "post" | "share" | "repost";
  id: number;
  [key: string]: any;
};

type SelectedItem = {
  type: "post" | "share" | "repost";
  id: number;
};

export default function ApprovedPostsPage() {
  const params =
    useLocalSearchParams<{
      id?: string | string[];
    }>();

  const communityId = Array.isArray(params?.id)
    ? params.id[0]
    : params?.id;

  const {
    user: currentUser,
  } = useContext(UserContext)!;

  const [posts, setPosts] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [community, setCommunity] = useState<any>({});
  const [nextUrl, setNextUrl] = useState<string | null>(null);
  const [selectedPosts, setSelectedPosts] = useState<SelectedItem[]>([]);
  const [selectMode, setSelectMode] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isAdmin =
    community?.my_role === "admin";

  const isModerator =
    community?.my_role === "moderator";

  const isOwner =
    community?.my_role === "owner";

  const canModerate =
    isOwner ||
    isAdmin ||
    isModerator;

  const fetchCommunity = async () => {
    if (!communityId) return;

    try {
      const data = await apiRequest(
        `api/communities/${communityId}/`
      );

      setCommunity(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchApprovedPosts = useCallback(
    async () => {
      if (!communityId) return;

      try {
        setLoading(true);

        const data = await apiRequest(
          `api/communities/${communityId}/approved_posts/`
        );

        const results =
          data.results || [];

        setPosts(results);

        setNextUrl(
          data.next || null
        );
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    },
    [communityId]
  );

  const loadMore = async () => {
    if (!nextUrl || loadingMore) {
      return;
    }

    try {
      setLoadingMore(true);

      const data = await apiRequest(
        nextUrl
      );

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
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (!communityId) return;

    fetchCommunity();
    fetchApprovedPosts();
  }, [
    communityId,
    fetchApprovedPosts,
  ]);

  const isSelected = (
    type: FeedItem["type"],
    id: number
  ) => {
    return selectedPosts.some(
      (item) =>
        item.type === type &&
        Number(item.id) === Number(id)
    );
  };

  const toggleSelect = (
    item: FeedItem | SelectedItem
  ) => {
    const selection: SelectedItem = {
      type: item.type,
      id: Number(item.id),
    };

    setSelectedPosts((prev) => {
      const exists = prev.some(
        (selected) =>
          selected.type === selection.type &&
          Number(selected.id) ===
            Number(selection.id)
      );

      if (exists) {
        return prev.filter(
          (selected) =>
            !(
              selected.type === selection.type &&
              Number(selected.id) ===
                Number(selection.id)
            )
        );
      }

      return [
        ...prev,
        selection,
      ];
    });
  };

  const selectAll = () => {
    if (
      selectedPosts.length ===
      posts.length
    ) {
      setSelectedPosts([]);
      return;
    }

    const allItems: SelectedItem[] =
      posts.map((item) => ({
        type: item.type,
        id: Number(item.id),
      }));

    setSelectedPosts(allItems);
  };

  const clearSelection = () => {
    setSelectedPosts([]);
    setSelectMode(false);
  };

  const handleBulkDelete = async () => {
    if (
      !selectedPosts.length ||
      deleting ||
      !communityId
    ) {
      return;
    }

    try {
      setDeleting(true);

      await apiRequest(
        `api/post/bulk-delete/`,
        {
          method: "POST",
          data: {
            community_id:
              Number(communityId),
            items: selectedPosts,
          },
        }
      );

      setPosts((prev) =>
        prev.filter(
          (item) =>
            !selectedPosts.some(
              (selected) =>
                selected.type === item.type &&
                Number(selected.id) ===
                  Number(item.id)
            )
        )
      );

      setSelectedPosts([]);
      setSelectMode(false);
    } catch (err) {
      console.error(err);
    } finally {
      setDeleting(false);
    }
  };

  const handleItemPress = (
    item: FeedItem
  ) => {
    if (selectMode) {
      toggleSelect(item);
    }
  };

  const handleLongPress = (
    item: FeedItem
  ) => {
    if (!canModerate) return;

    setSelectMode(true);
    toggleSelect(item);
  };

  const handleDelete = (id: number) => {
    setPosts((prev) =>
      prev.filter(
        (post) =>
          !(
            post.type === "post" &&
            Number(post.id) === Number(id)
          )
      )
    );
  };

  if (!communityId) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Text className="text-base text-gray-600 dark:text-gray-300">
          Invalid community ID
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-100 dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingBottom:
            selectMode &&
            canModerate &&
            selectedPosts.length > 0
              ? 110
              : 32,
        }}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
      >
        {/* HEADER */}
        <View className="border-b border-gray-300 bg-gray-200 px-4 py-4 dark:border-gray-800 dark:bg-gray-950">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-2xl font-bold text-gray-700 dark:text-gray-200">
                Approved Posts
              </Text>

              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                View approved content in this community.
              </Text>
            </View>

            {/* SELECT BUTTON */}
            {canModerate && (
              <Pressable
                onPress={() => {
                  if (selectMode) {
                    clearSelection();
                  } else {
                    setSelectMode(true);
                  }
                }}
                className="rounded-lg bg-blue-600 px-4 py-2 active:opacity-80"
              >
                <Text className="text-sm font-semibold text-white">
                  {selectMode
                    ? "Cancel"
                    : "Select"}
                </Text>
              </Pressable>
            )}
          </View>

          {/* SELECT ALL */}
          {selectMode && canModerate && (
            <View className="mt-3 flex-row items-center justify-between">
              <Text className="text-sm text-gray-500 dark:text-gray-400">
                {selectedPosts.length} selected
              </Text>

              <Pressable
                onPress={selectAll}
                className="px-2 py-1 active:opacity-70"
              >
                <Text className="text-sm font-medium text-blue-600">
                  {selectedPosts.length ===
                  posts.length
                    ? "Clear all"
                    : "Select all"}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* LOADING */}
        {loading && (
          <View className="items-center justify-center py-10">
            <ActivityIndicator
              size="small"
              color="#4f46e5"
            />

            <Text className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              Loading...
            </Text>
          </View>
        )}

        {/* EMPTY */}
        {!loading &&
          posts.length === 0 && (
            <View className="items-center justify-center px-6 py-20">
              <Text className="text-center text-gray-500 dark:text-gray-400">
                No approved posts found.
              </Text>
            </View>
          )}

        {/* POSTS */}
        {!loading && posts.length > 0 && (
          <View className="mt-3 gap-4 px-1">
            {posts.map((item) => {
              const selected =
                isSelected(
                  item.type,
                  item.id
                );

              return (
                <View
                  key={`${item.type}-${item.id}`}
                  className={[
                    "relative w-full overflow-hidden",
                    selectMode && selected
                      ? "rounded-xl border-2 border-blue-500"
                      : "",
                  ].join(" ")}
                >
                  {/* SELECT CHECKBOX */}
                  {selectMode &&
                    canModerate && (
                      <Pressable
                        onPress={() =>
                          toggleSelect(item)
                        }
                        className="absolute right-3 top-3 z-30 h-9 w-9 items-center justify-center rounded-full border border-gray-300 bg-white shadow-md dark:border-gray-700 dark:bg-gray-900"
                      >
                        {selected ? (
                          <View className="h-6 w-6 items-center justify-center rounded-full bg-blue-600">
                            <Text className="text-sm font-bold text-white">
                              ✓
                            </Text>
                          </View>
                        ) : (
                          <View className="h-6 w-6 rounded-full border border-gray-400 dark:border-gray-600" />
                        )}
                      </Pressable>
                    )}

                  {/* SHARE */}
                  {item.type === "share" ? (
                    <Pressable
                      disabled={!selectMode}
                      onPress={() =>
                        handleItemPress(item)
                      }
                      onLongPress={() =>
                        handleLongPress(item)
                      }
                    >
                      <ShareCard
                        share={item}
                        currentUser={
                          currentUser
                        }
                        starredUserIds={
                          new Set()
                        }
                        hideStarButton
                        canBulkSelect={
                          selectMode
                        }
                        isSelected={
                          selected
                        }
                        onSelect={() =>
                          toggleSelect(item)
                        }
                        onLongPress={() => {
                          setSelectMode(
                            true
                          );
                          toggleSelect(item);
                        }}
                        setSelectMode={
                          setSelectMode
                        }
                      />
                    </Pressable>
                  ) : item.type ===
                    "repost" ? (
                    /* REPOST */
                    <Pressable
                      disabled={!selectMode}
                      onPress={() =>
                        handleItemPress(item)
                      }
                      onLongPress={() =>
                        handleLongPress(item)
                      }
                    >
                      <RepostCard
                        repost={item}
                        currentUser={
                          currentUser
                        }
                        hideStarButton
                        canModerateReposts={
                          canModerate
                        }
                      />
                    </Pressable>
                  ) : item.content_type ===
                    "short_video" ? (
                    /* REEL */
                    <Pressable
                      disabled={!selectMode}
                      onPress={() =>
                        handleItemPress(item)
                      }
                      onLongPress={() =>
                        handleLongPress(item)
                      }
                    >
                      <ReelCard
                        post={item}
                        hideCommunityName
                        showManageButtons={
                          canModerate
                        }
                        canDelete={
                          canModerate
                        }
                        canEdit={false}
                        canRepost={false}
                        canBulkSelect={
                          selectMode
                        }
                        isSelected={
                          selected
                        }
                        onSelect={() =>
                          toggleSelect(item)
                        }
                        onLongPress={() => {
                          setSelectMode(
                            true
                          );
                          toggleSelect(item);
                        }}
                        setSelectMode={
                          setSelectMode
                        }
                        onDelete={(
                          id: number
                        ) =>
                          handleDelete(id)
                        }
                      />
                    </Pressable>
                  ) : (
                    /* POST */
                    <Pressable
                      disabled={!selectMode}
                      onPress={() =>
                        handleItemPress(item)
                      }
                      onLongPress={() =>
                        handleLongPress(item)
                      }
                    >
                      <PostCard
                        post={item as any}
                        hideCommunityName
                        hideStarButton
                        showPinnedLabel={false}
                        showManageButtons={
                          canModerate
                        }
                        canDelete={
                          canModerate ||
                          Number(
                            item.user?.id
                          ) ===
                            Number(
                              currentUser?.id
                            )
                        }
                        canEdit={
                          canModerate ||
                          Number(
                            item.user?.id
                          ) ===
                            Number(
                              currentUser?.id
                            )
                        }
                        canRepost={
                          canModerate ||
                          Number(
                            item.user?.id
                          ) ===
                            Number(
                              currentUser?.id
                            )
                        }
                        canBulkSelect={
                          selectMode
                        }
                        isSelected={
                          selected
                        }
                        onSelect={() =>
                          toggleSelect(item)
                        }
                        onLongPress={() => {
                          setSelectMode(
                            true
                          );
                          toggleSelect(item);
                        }}
                        setSelectMode={
                          setSelectMode
                        }
                        onDelete={(
                          id: number
                        ) =>
                          handleDelete(id)
                        }
                      />
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* LOAD MORE */}
        {nextUrl && !loading && (
          <View className="items-center py-6">
            <Pressable
              onPress={loadMore}
              disabled={loadingMore}
              className="rounded-xl bg-gray-200 px-5 py-2 dark:bg-gray-800 active:opacity-80"
            >
              {loadingMore ? (
                <View className="flex-row items-center gap-2">
                  <ActivityIndicator
                    size="small"
                    color="#6b7280"
                  />

                  <Text className="text-sm text-gray-600 dark:text-gray-300">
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
          posts.length > 0 &&
          !loading && (
            <View className="items-center py-6">
              <Text className="text-center text-sm text-gray-500 dark:text-gray-400">
                You've reached the end.
              </Text>
            </View>
          )}
      </ScrollView>

      {/* BULK ACTION BAR */}
      {selectMode &&
        canModerate &&
        selectedPosts.length > 0 && (
          <View className="absolute bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white px-4 py-3 shadow-xl dark:border-gray-800 dark:bg-gray-950">
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1">
                <Text className="font-semibold text-gray-900 dark:text-white">
                  {selectedPosts.length} selected
                </Text>

                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Post, repost or share
                </Text>
              </View>

              <Pressable
                disabled={deleting}
                onPress={
                  handleBulkDelete
                }
                className={[
                  "rounded-lg bg-red-600 px-5 py-2",
                  deleting
                    ? "opacity-50"
                    : "active:opacity-80",
                ].join(" ")}
              >
                {deleting ? (
                  <View className="flex-row items-center gap-2">
                    <ActivityIndicator
                      size="small"
                      color="#ffffff"
                    />

                    <Text className="text-sm font-semibold text-white">
                      Deleting...
                    </Text>
                  </View>
                ) : (
                  <Text className="text-sm font-semibold text-white">
                    Delete selected
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        )}
    </View>
  );
}