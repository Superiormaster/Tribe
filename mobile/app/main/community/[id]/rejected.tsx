import {
  useEffect,
  useState,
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
import ReelCard from "@/components/ReelCard";
import ShareCard from "@/components/share/SharePostCard";
import ModerationBar from "@/components/community/ModerationBar";

import { apiRequest } from "@/utils/api";

type SelectedItem = {
  type: "post" | "share";
  id: number;
};

export default function RejectedPostsPage() {
  const params =
    useLocalSearchParams<{
      id?: string | string[];
    }>();

  const communityId = Array.isArray(params.id)
    ? params.id[0]
    : params.id;

  const [posts, setPosts] =
    useState<any[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [selectedPosts, setSelectedPosts] =
    useState<SelectedItem[]>([]);

  const [selectMode, setSelectMode] =
    useState(false);

  const [community, setCommunity] =
    useState<any>({});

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

  // =========================
  // INITIAL LOAD
  // =========================

  useEffect(() => {
    if (!communityId) return;

    fetchCommunity();
    fetchRejectedPosts();
  }, [communityId]);

  // =========================
  // FETCH COMMUNITY
  // =========================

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

  // =========================
  // FETCH REJECTED POSTS
  // =========================

  const fetchRejectedPosts =
    async () => {
      if (!communityId) return;

      try {
        const data = await apiRequest(
          `api/communities/${communityId}/rejected_posts/`
        );

        setPosts(
          data.results || data
        );
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

  // =========================
  // CHECK SELECTED
  // =========================

  const isSelected = (
    type: "post" | "share",
    id: number
  ) => {
    return selectedPosts.some(
      (item) =>
        item.type === type &&
        Number(item.id) === Number(id)
    );
  };

  // =========================
  // TOGGLE SELECT
  // =========================

  const toggleSelect = (
    type: "post" | "share",
    id: number
  ) => {
    setSelectedPosts((prev) => {
      const exists = prev.some(
        (item) =>
          item.type === type &&
          Number(item.id) === Number(id)
      );

      if (exists) {
        return prev.filter(
          (item) =>
            !(
              item.type === type &&
              Number(item.id) ===
                Number(id)
            )
        );
      }

      return [
        ...prev,
        {
          type,
          id: Number(id),
        },
      ];
    });
  };

  // =========================
  // ENTER SELECT MODE
  // =========================

  const enterSelectMode = () => {
    setSelectMode(true);
  };

  // =========================
  // BULK DELETE
  // =========================

  const handleBulkDelete =
    async () => {
      if (
        !selectedPosts.length ||
        !communityId
      ) {
        return;
      }

      try {
        await apiRequest(
          "api/communities/bulk_delete/",
          {
            method: "POST",
            data: {
              items: selectedPosts,
              community_id:
                Number(communityId),
            },
          }
        );

        setPosts((prev) =>
          prev.filter(
            (post) =>
              !selectedPosts.some(
                (selected) =>
                  selected.type ===
                    post.type &&
                  Number(
                    selected.id
                  ) === Number(post.id)
              )
          )
        );

        setSelectedPosts([]);
        setSelectMode(false);
      } catch (err) {
        console.error(err);
      }
    };

  // =========================
  // REMOVE DELETED POST
  // =========================

  const handlePostDelete = (
    id: number
  ) => {
    setPosts((prev) =>
      prev.filter(
        (post) =>
          Number(post.id) !==
          Number(id)
      )
    );

    setSelectedPosts((prev) =>
      prev.filter(
        (selectedItem) =>
          !(
            selectedItem.type ===
              "post" &&
            Number(
              selectedItem.id
            ) === Number(id)
          )
      )
    );
  };

  // =========================
  // INVALID COMMUNITY ID
  // =========================

  if (!communityId) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Text className="text-gray-500 dark:text-gray-400">
          Loading...
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingBottom:
            selectMode &&
            selectedPosts.length > 0
              ? 100
              : 24,
        }}
        showsVerticalScrollIndicator={
          false
        }
      >
        {/* HEADER */}

        <View className="border-b border-gray-300 bg-gray-200 px-4 py-4 dark:border-gray-800 dark:bg-gray-950">
          <View className="flex-row items-center justify-between">
            <View className="mr-3 flex-1">
              <Text className="text-2xl font-bold text-gray-700 dark:text-gray-300">
                Rejected Posts
              </Text>

              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {canModerate
                  ? "All rejected posts in this community."
                  : "Your rejected posts only."}
              </Text>
            </View>

            {/* SELECT */}

            {canModerate &&
              !selectMode &&
              posts.length > 0 && (
                <Pressable
                  onPress={
                    enterSelectMode
                  }
                  className="rounded-lg bg-gray-900 px-4 py-2 active:opacity-80 dark:bg-white"
                >
                  <Text className="text-sm font-medium text-white dark:text-black">
                    Select
                  </Text>
                </Pressable>
              )}

            {/* CANCEL */}

            {selectMode && (
              <Pressable
                onPress={() => {
                  setSelectMode(false);
                  setSelectedPosts([]);
                }}
                className="rounded-lg bg-gray-200 px-4 py-2 active:opacity-80 dark:bg-gray-800"
              >
                <Text className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  Cancel
                </Text>
              </Pressable>
            )}
          </View>

          {/* SELECTION COUNT */}

          {selectMode && (
            <Text className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              {selectedPosts.length > 0
                ? `${selectedPosts.length} selected`
                : "Tap posts to select them"}
            </Text>
          )}
        </View>

        {/* LOADING */}

        {loading && (
          <View className="items-center py-10">
            <ActivityIndicator
              size="small"
              color="#6366f1"
            />

            <Text className="mt-3 text-gray-500 dark:text-gray-400">
              Loading...
            </Text>
          </View>
        )}

        {/* EMPTY */}

        {!loading &&
          posts.length === 0 && (
            <View className="items-center py-20">
              <Text className="text-gray-500 dark:text-gray-400">
                No rejected posts found.
              </Text>
            </View>
          )}

        {/* POSTS */}

        <View className="px-4 pt-4">
          {posts.map((post) => {
            const type =
              post.type === "share"
                ? "share"
                : "post";

            const selected =
              isSelected(
                type,
                Number(post.id)
              );

            return (
              <View
                key={`${post.type}-${post.id}`}
                className="relative mb-4"
              >
                {/* SHARE */}

                {post.type ===
                "share" ? (
                  <Pressable
                    disabled={!selectMode}
                    onPress={() => {
                      if (selectMode) {
                        toggleSelect(
                          "share",
                          Number(
                            post.id
                          )
                        );
                      }
                    }}
                  >
                    <ShareCard
                      share={post}
                      currentUser={null}
                      hideStarButton={
                        true
                      }
                      canModerateShares={
                        canModerate
                      }
                      canReport={false}
                    />
                  </Pressable>
                ) : post.content_type ===
                  "short_video" ? (
                  /* REEL */

                  <ReelCard
                    post={post}
                    hideCommunityName
                    showManageButtons={
                      canModerate
                    }
                    canDelete={true}
                    canEdit={false}
                    canRepost={false}
                    canBulkSelect={
                      selectMode
                    }
                    isSelected={
                      selected
                    }
                    onSelect={() =>
                      toggleSelect(
                        "post",
                        Number(
                          post.id
                        )
                      )
                    }
                    onLongPress={() => {
                      setSelectMode(
                        true
                      );

                      toggleSelect(
                        "post",
                        Number(
                          post.id
                        )
                      );
                    }}
                    setSelectMode={
                      setSelectMode
                    }
                    onDelete={(
                      id: number
                    ) => {
                      handlePostDelete(
                        id
                      );
                    }}
                  />
                ) : (
                  /* NORMAL POST */

                  <PostCard
                    post={post}
                    hideCommunityName
                    hideStarButton
                    showPinnedLabel={
                      false
                    }
                    showManageButtons={
                      canModerate
                    }
                    canDelete={true}
                    canEdit={false}
                    canRepost={false}
                    canBulkSelect={
                      selectMode
                    }
                    isSelected={
                      selected
                    }
                    onSelect={() =>
                      toggleSelect(
                        "post",
                        Number(
                          post.id
                        )
                      )
                    }
                    onLongPress={() => {
                      setSelectMode(
                        true
                      );

                      toggleSelect(
                        "post",
                        Number(
                          post.id
                        )
                      );
                    }}
                    setSelectMode={
                      setSelectMode
                    }
                    onDelete={(
                      id: number
                    ) => {
                      handlePostDelete(
                        id
                      );
                    }}
                  />
                )}

                {/* VISIBLE SELECT CONTROL */}

                {selectMode &&
                  canModerate && (
                    <Pressable
                      onPress={() =>
                        toggleSelect(
                          type,
                          Number(
                            post.id
                          )
                        )
                      }
                      className={[
                        "absolute right-3 top-3 z-20 h-9 w-9 items-center justify-center rounded-full shadow-lg",
                        selected
                          ? "bg-green-500"
                          : "bg-gray-500",
                      ].join(" ")}
                    >
                      {selected && (
                        <Text className="text-lg font-bold text-white">
                          ✓
                        </Text>
                      )}
                    </Pressable>
                  )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* BULK ACTION BAR */}

      {selectMode &&
        selectedPosts.length > 0 && (
          <View className="absolute bottom-0 left-0 right-0">
            <ModerationBar
              selectedCount={
                selectedPosts.length
              }
              onDelete={
                handleBulkDelete
              }
              onCancel={() => {
                setSelectMode(false);
                setSelectedPosts([]);
              }}
            />
          </View>
        )}
    </View>
  );
}