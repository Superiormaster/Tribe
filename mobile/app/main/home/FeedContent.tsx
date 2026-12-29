import {
  useState,
  useRef,
  useEffect,
  useContext,
  useCallback,
} from "react";

import {
  ActivityIndicator,
  Alert,
  DeviceEventEmitter,
  Pressable,
  ScrollView,
  Text,
  View,
  RefreshControl,
} from "react-native";

import {
  apiRequest,
  refreshAccessToken,
} from "@/utils/api";
import { updateSocketAccessToken } from "@/lib/globalSocket/updateSocketAccessToken";

import { useNavigation } from "@/utils/useNavigation";

import PostCard from "@/components/PostCard";
import ShareCard from "@/components/share/SharePostCard";

import FeedAdCard, {
  type CampaignAd,
} from "@/components/advertising/FeedAdCard";

import ExploreCommunities from "@/components/ExploreCommunities";

import {
  Plus,
  RefreshCw,
} from "lucide-react-native";

import ReelCard from "@/components/ReelCard";
import RepostCard from "@/components/repost/RepostCard";
import Skeleton from "@/components/Skeleton";

import { useFeedSocket } from "@/lib/useFeedSocket";

import {
  useHomeFeedContext,
} from "@/components/homePage/HomeFeedProvider";

import {
  POST_DELETED_EVENT,
  REPOST_DELETED_EVENT,
  SHARE_DELETED_EVENT,
  POST_CREATED_EVENT,
} from "@/lib/postEvents";

import {
  removePostFromState,
} from "@/lib/removePostFromState";

import useImagePreloader from "@/hooks/homePage/useImagePreloader";

import {
  useSuggestedCommunities,
} from "@/hooks/homePage/useSuggestedCommunities";

import {
  useReconnect,
} from "@/hooks/homePage/useReconnect";

import { UserContext } from "@/components/UserContext";

import {
  useNetwork,
} from "@/components/networkConnection/NetworkContext";

import {
  deletePostEverywhere,
} from "@/utils/deletePost";

import AppLink from "@/components/AppLink";

export default function HomePage() {
  console.log("🔥 [HOMEPAGE] RENDER");

  const {
    user,
    loadingUser,
    mutedUserIds,
    blockedUserIds,
  } = useContext(UserContext)!;

  const {
    replace,
    push,
  } = useNavigation();

  const {
    isOnline,
    reconnecting,
    finishReconnect,
  } = useNetwork();

  const [
    refreshingFeed,
    setRefreshingFeed,
  ] = useState(false);

  const refreshClickRef = useRef(false);
  const loadMoreTriggerRef = useRef(false);
  const scrollYRef = useRef(0);
  const viewportHeightRef = useRef(0);
  const contentHeightRef = useRef(0);
  
  const [visiblePostIds, setVisiblePostIds] = useState<Set<number>>(
    new Set()
  );
  
  const postLayoutsRef = useRef(
    new Map<number, { y: number; height: number }>()
  );
  
  const postsContainerYRef = useRef(0);
  
  const updateVisiblePosts = useCallback(() => {
    const viewportTop = scrollYRef.current;
    const viewportBottom =
      viewportTop + viewportHeightRef.current;
  
    const nextVisible = new Set<number>();
  
    postLayoutsRef.current.forEach((layout, postId) => {
      const top = postsContainerYRef.current + layout.y;
      const bottom = top + layout.height;
  
      const visibleHeight = Math.max(
        0,
        Math.min(bottom, viewportBottom) -
          Math.max(top, viewportTop)
      );
  
      const visiblePercent =
        layout.height > 0
          ? (visibleHeight / layout.height) * 100
          : 0;
  
      if (visiblePercent >= 60) {
        nextVisible.add(postId);
      }
    });
  
    setVisiblePostIds((previous) => {
      if (
        previous.size === nextVisible.size &&
        [...previous].every((id) => nextVisible.has(id))
      ) {
        return previous;
      }
  
      return nextVisible;
    });
  }, []);

  const {
    filter,
    setFilter,

    tribes,
    selectedTribe,
    setSelectedTribe,

    showAllTribes,
    setShowAllTribes,
    visibleTribes,

    feed,
    cacheReady,
  } = useHomeFeedContext();

  console.log("🔥 [HOMEPAGE] FEED CONTEXT OK");

  const {
    suggestedCommunities,
  } = useSuggestedCommunities(filter);

  const {
    posts,
    setPosts,
    reels,
    page,
    loading,
    loadingMore,
    initialLoad,
    hasMore,
    setReels,

    fetchPosts,
    fetchReels,

    reachedLimit,
    showConnectionProblem,

    setStarredUsers,
    starredUsers,

    refreshFeed,
    loadMore,
    removePostEverywhere,
    incrementPostView,
    updateFeedPost,
    addFeedPost,
    removeFeedPost,
    updateReel,
  } = feed;

  /*
   * SUPERIOR ADS
   */

  const isCampaignAd = (item: any): boolean =>
    item?.item_type === "superior_ad" ||
    item?.type === "superior_ad";

  const getFeedItemKey = (item: any): string => {
    if (isCampaignAd(item)) {
      return `ad-${Number(item.campaign_id)}`;
    }

    return item.reactKey
      ? String(item.reactKey)
      : `${item.type || item.feed_type || "post"}-${item.id}`;
  };

  const handleRemoveCampaignAd = (
    campaignId: number
  ) => {
    setPosts((previous: any[]) =>
      previous.filter(
        (item: any) =>
          !(
            isCampaignAd(item) &&
            Number(item.campaign_id) ===
              Number(campaignId)
          )
      )
    );
  };

  /*
   * FEED POST STATISTICS
   */

  const handleFeedPostStats = (
    postId: number,
    data: any
  ) => {
    const id = Number(postId);

    if (!id) return;

    setPosts((prev: any[]) =>
      prev.map((item: any) => {
        if (Number(item.id) === id) {
          return {
            ...item,

            likes_count:
              data.likes_count ??
              item.likes_count,

            comments_count:
              data.comments_count ??
              item.comments_count,

            shares_count:
              data.shares_count ??
              item.shares_count,

            views_count:
              data.views_count ??
              item.views_count,
          };
        }

        if (
          item.type === "repost" ||
          item.feed_type === "repost" ||
          item.type === "share" ||
          item.feed_type === "share"
        ) {
          const originalPostId = Number(
            item?.post?.id ??
              item?.data?.post?.id ??
              item?.post_id ??
              item?.original_post_id
          );

          if (originalPostId === id) {
            return {
              ...item,

              post: {
                ...item.post,

                likes_count:
                  data.likes_count ??
                  item.post?.likes_count,

                comments_count:
                  data.comments_count ??
                  item.post?.comments_count,

                shares_count:
                  data.shares_count ??
                  item.post?.shares_count,

                views_count:
                  data.views_count ??
                  item.post?.views_count,
              },
            };
          }
        }

        return item;
      })
    );

    void updateFeedPost(
      id,
      {
        ...(data.likes_count !== undefined && {
          likes_count: data.likes_count,
        }),

        ...(data.comments_count !== undefined && {
          comments_count: data.comments_count,
        }),

        ...(data.shares_count !== undefined && {
          shares_count: data.shares_count,
        }),

        ...(data.views_count !== undefined && {
          views_count: data.views_count,
        }),
      }
    ).catch((err: unknown) => {
      console.error(
        "❌ Failed to persist feed stats",
        {
          postId: id,
          error: err,
        }
      );
    });
  };

  /*
   * GLOBAL FEED SOCKET
   */

  useFeedSocket({
    type: "global",

    onStats: (data) => {
      handleFeedPostStats(
        data.post_id,
        data
      );
    },

    onNewComment: (data) => {
      handleFeedPostStats(
        data.post_id,
        {
          comments_count: data.comments_count,
        }
      );
    },

    onCommentDeleted: (data) => {
      handleFeedPostStats(
        data.post_id,
        {
          comments_count: data.comments_count,
        }
      );
    },

    onCommentUpdated: () => {},
  });

  /*
   * FILTER VISIBLE POSTS
   */

  const visiblePosts = posts.filter((post: any) => {
    // Superior Ads are not ordinary user posts.
    if (isCampaignAd(post)) {
      return (
        Number(post.campaign_id) > 0 &&
        post.publisher === "tribe" &&
        post.status === "active"
      );
    }

    if (post.content_type === "short_video") {
      return false;
    }

    const userId = Number(
      post.user?.id ??
        post.post?.user?.id
    );

    if (!userId) {
      return true;
    }

    if (mutedUserIds.has(userId)) {
      return false;
    }

    if (blockedUserIds.has(userId)) {
      return false;
    }

    return true;
  });

  /*
   * IMAGE PRELOADING
   */

  useImagePreloader({
    posts,
    reels,
  });

  /*
   * NETWORK RECONNECTION
   */

  useReconnect({
    isOnline,
    reconnecting,
    finishReconnect,
    filter,
    selectedTribe,
    fetchPosts,
    fetchReels,
    setRefreshingFeed,
  });

  /*
   * ONBOARDING CHECK
   */

  useEffect(() => {
    if (loadingUser) return;
    if (!user) return;

    const check = async () => {
      try {
        const status = await apiRequest(
          "api/users/onboarding-status/"
        );

        if (!status.completed) {
          replace("/auth/profile-setup");
        }
      } catch (err: unknown) {
        console.error(err);
      }
    };

    void check();
  }, [
    loadingUser,
    user,
    replace,
  ]);

  /*
   * POST / REPOST / SHARE DELETION EVENTS
   */

  useEffect(() => {
    const postDeletedSubscription =
      DeviceEventEmitter.addListener(
        POST_DELETED_EVENT,
        (event: {
          postId: number;
        }) => {
          const deletedPostId = Number(
            event?.postId
          );

          if (!deletedPostId) return;

          setPosts((prev: any[]) =>
            removePostFromState(
              prev,
              deletedPostId
            )
          );

          setReels((prev: any[]) =>
            prev.filter(
              (reel: any) =>
                Number(reel?.id) !==
                deletedPostId
            )
          );
        }
      );

    const repostDeletedSubscription =
      DeviceEventEmitter.addListener(
        REPOST_DELETED_EVENT,
        (event: {
          repostId: number;
        }) => {
          const repostId = Number(
            event?.repostId
          );

          if (!repostId) return;

          setPosts((prev: any[]) =>
            prev.filter(
              (post: any) => {
                const isRepost =
                  post.type === "repost" ||
                  post.feed_type === "repost";

                if (!isRepost) {
                  return true;
                }

                return Number(post.id) !== repostId;
              }
            )
          );
        }
      );

    const shareDeletedSubscription =
      DeviceEventEmitter.addListener(
        SHARE_DELETED_EVENT,
        (event: {
          shareId: number;
        }) => {
          const shareId = Number(
            event?.shareId
          );

          if (!shareId) return;

          setPosts((prev: any[]) =>
            prev.filter(
              (post: any) => {
                const isShare =
                  post.type === "share" ||
                  post.feed_type === "share";

                if (!isShare) {
                  return true;
                }

                return Number(post.id) !== shareId;
              }
            )
          );
        }
      );

    return () => {
      postDeletedSubscription.remove();
      repostDeletedSubscription.remove();
      shareDeletedSubscription.remove();
    };
  }, [
    setPosts,
    setReels,
  ]);

  /*
   * POST CREATED EVENT
   */

  useEffect(() => {
    const postCreatedSubscription =
      DeviceEventEmitter.addListener(
        POST_CREATED_EVENT,
        (event: {
          post: any;
        }) => {
          const post = event?.post;

          if (!post?.id) return;

          console.log(
            "🔥 [HOME][POST CREATED EVENT]",
            {
              postId: post.id,
              communityId: post.community_id,
              currentFilter: filter,
              selectedTribe,
            }
          );

          if (
            filter === "tribes" &&
            selectedTribe &&
            Number(post.tribe_id) !==
              Number(selectedTribe)
          ) {
            console.log(
              "🔥 [HOME][POST CREATED] Not for current tribe"
            );

            return;
          }

          addFeedPost(post);
        }
      );

    return () => {
      postCreatedSubscription.remove();
    };
  }, [
    addFeedPost,
    filter,
    selectedTribe,
  ]);

  /*
   * POST ACTIONS
   */

  const handlePostAction = async (
    action: string,
    postId: number
  ) => {
    switch (action) {
      case "edit":
        replace(
          `/main/create-post?edit=true&postId=${postId}`
        );
        break;

      case "delete":
        try {
          await deletePostEverywhere(
            postId,
            "post"
          );

          await removePostEverywhere(postId);

          setPosts((prev: any[]) =>
            prev.filter((post: any) => {
              if (
                Number(post.id) ===
                Number(postId)
              ) {
                return false;
              }

              if (
                post.type === "repost" ||
                post.feed_type === "repost"
              ) {
                const originalId = Number(
                  post.post?.id ??
                    post.data?.post?.id ??
                    post.post_id
                );

                if (
                  originalId === Number(postId)
                ) {
                  return false;
                }
              }

              return true;
            })
          );

          Alert.alert(
            "Post deleted",
            "The post was deleted successfully."
          );
        } catch (err: unknown) {
          console.error(err);

          Alert.alert(
            "Delete failed",
            "Failed to delete post."
          );
        }

        break;

      case "delete_repost":
        try {
          await deletePostEverywhere(
            postId,
            "repost"
          );

          setPosts((prev: any[]) =>
            prev.filter(
              (post: any) =>
                Number(post.id) !==
                Number(postId)
            )
          );

          Alert.alert(
            "Repost deleted",
            "The repost was deleted successfully."
          );
        } catch (err: unknown) {
          console.error(err);

          Alert.alert(
            "Delete failed",
            "Failed to delete repost."
          );
        }

        break;

      case "delete_share":
        try {
          await deletePostEverywhere(
            postId,
            "share"
          );

          setPosts((prev: any[]) =>
            prev.filter(
              (post: any) => {
                const isShare =
                  post.type === "share" ||
                  post.feed_type === "share";

                if (!isShare) {
                  return true;
                }

                return (
                  Number(post.id) !==
                  Number(postId)
                );
              }
            )
          );

          Alert.alert(
            "Share deleted",
            "The share was deleted successfully."
          );
        } catch (err: unknown) {
          console.error(err);

          Alert.alert(
            "Delete failed",
            "Failed to delete share."
          );
        }

        break;

      case "repost_normal":
        try {
          const repost = await apiRequest(
            `api/post/${postId}/repost/`,
            {
              method: "POST",
              data: {
                type: "normal",
              },
            }
          );

          Alert.alert(
            "Reposted",
            "Post reposted successfully."
          );

          await updateFeedPost?.(
            postId,
            {
              has_reposted: true,
            }
          );

          await addFeedPost(repost);
        } catch (err: unknown) {
          console.error(err);
        }

        break;

      case "repost_quote":
        replace(`/main/repost/${postId}`);
        break;

      default:
        break;
    }
  };

  /*
   * FEED STATE
   */

  const hasVisibleFeed =
    visiblePosts.length > 0;

  const showLoading =
    cacheReady &&
    initialLoad &&
    loading &&
    isOnline &&
    !hasVisibleFeed &&
    !showConnectionProblem;

  /*
   * NATIVE INFINITE SCROLL
   */
  
  const checkLoadMore = useCallback(() => {
    if (
      !isOnline ||
      reconnecting ||
      refreshingFeed ||
      !hasMore ||
      reachedLimit ||
      loading ||
      loadingMore ||
      posts.length === 0 ||
      loadMoreTriggerRef.current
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
      600,
      viewportHeightRef.current * 1.5
    );
  
    if (distanceFromBottom > threshold) {
      return;
    }
  
    loadMoreTriggerRef.current = true;
  
    void loadMore()
      .catch((error) => {
        console.error(
          "❌ [HOME PAGINATION] Load failed",
          error
        );
      })
      .finally(() => {
        loadMoreTriggerRef.current = false;
      });
  }, [
    isOnline,
    reconnecting,
    refreshingFeed,
    hasMore,
    reachedLimit,
    loading,
    loadingMore,
    posts.length,
    loadMore,
  ]);
  
  const handleFeedScroll = useCallback(
    (event: any) => {
      const {
        layoutMeasurement,
        contentOffset,
        contentSize,
      } = event.nativeEvent;
  
      scrollYRef.current = contentOffset.y;
  
      viewportHeightRef.current =
        layoutMeasurement.height;
  
      contentHeightRef.current =
        contentSize.height;
  
      updateVisiblePosts();
  
      checkLoadMore();
    },
    [
      updateVisiblePosts,
      checkLoadMore,
    ]
  );
  
  /*
   * AUTOMATICALLY FILL THE FEED VIEWPORT
   */
  
  useEffect(() => {
    if (
      !isOnline ||
      reconnecting ||
      refreshingFeed ||
      loading ||
      loadingMore ||
      !hasMore ||
      reachedLimit ||
      posts.length === 0
    ) {
      return;
    }
  
    const frame = requestAnimationFrame(() => {
      checkLoadMore();
    });
  
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [
    page,
    posts.length,
    loading,
    loadingMore,
    hasMore,
    reachedLimit,
    isOnline,
    reconnecting,
    refreshingFeed,
    checkLoadMore,
  ]);
  
  const handleRefresh = useCallback(async () => {
    if (refreshClickRef.current) {
      return;
    }
  
    if (!isOnline) {
      Alert.alert(
        "You're offline",
        "Connect to the internet before refreshing."
      );
      return;
    }
  
    refreshClickRef.current = true;
    setRefreshingFeed(true);
  
    try {
      const newAccessToken = await refreshAccessToken();

      updateSocketAccessToken(newAccessToken);
  
      /*
       * Refresh feed data.
       */
      await refreshFeed();
  
      console.log(
        "✅ [PULL REFRESH] Token and feed refreshed successfully."
      );
    } catch (error: any) {
      console.error(
        "❌ [PULL REFRESH] Failed:",
        error
      );
  
      if (
        error?.status === 401 ||
        error?.status === 403
      ) {
        Alert.alert(
          "Session expired",
          "Please sign in again."
        );
      } else {
        Alert.alert(
          "Refresh failed",
          "We couldn't refresh your content. Please try again."
        );
      }
    } finally {
      refreshClickRef.current = false;
      setRefreshingFeed(false);
    }
  }, [
    isOnline,
    refreshFeed,
  ]);

  /*
   * RENDER
   */

  return (
    <View className="flex-1 bg-white dark:bg-gray-900">
  
      {/* FIXED FEED CONTROLS */}
  
      <View className="z-40 w-full border-b border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
        <View className="flex-row items-center justify-center rounded-full border border-gray-200 bg-white px-1 py-1 shadow-md dark:border-gray-800 dark:bg-gray-900">
  
          {/* ALL POSTS */}
  
          <Pressable
            onPress={() => setFilter("all")}
            className={[
              "rounded-full px-4 py-2",
              filter === "all"
                ? "bg-indigo-600"
                : "bg-transparent",
            ].join(" ")}
          >
            <Text
              className={[
                "text-sm font-medium",
                filter === "all"
                  ? "text-white"
                  : "text-gray-600 dark:text-gray-300",
              ].join(" ")}
            >
              All Posts
            </Text>
          </Pressable>
  
          {/* TRIBES */}
  
          <Pressable
            onPress={() => setFilter("tribes")}
            className={[
              "rounded-full px-4 py-2",
              filter === "tribes"
                ? "bg-indigo-600"
                : "bg-transparent",
            ].join(" ")}
          >
            <Text
              className={[
                "text-sm font-medium",
                filter === "tribes"
                  ? "text-white"
                  : "text-gray-600 dark:text-gray-300",
              ].join(" ")}
            >
              Tribes
            </Text>
          </Pressable>
  
          {/* REFRESH */}
  
          <Pressable
            onPress={handleRefresh}
            disabled={refreshingFeed}
            accessibilityLabel="Refresh feed"
            className={[
              "h-9 w-9 items-center justify-center rounded-full",
              refreshingFeed
                ? "opacity-40"
                : "active:bg-gray-100 dark:active:bg-gray-800",
            ].join(" ")}
          >
            {refreshingFeed ? (
              <ActivityIndicator
                size="small"
                color="#4f46e5"
              />
            ) : (
              <RefreshCw
                size={18}
                color="#6b7280"
              />
            )}
          </Pressable>
  
        </View>
      </View>
  
      {/* SCROLLABLE FEED CONTENT */}
  
      <ScrollView
        className="flex-1"
        nestedScrollEnabled={true}
        directionalLockEnabled={true}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: 12,
          paddingBottom: 120,
        }}
        showsVerticalScrollIndicator={false}
        onScroll={handleFeedScroll}
        onContentSizeChange={(width, height) => {
          contentHeightRef.current = height;
  
          requestAnimationFrame(() => {
            checkLoadMore();
          });
        }}
        onLayout={(event) => {
          viewportHeightRef.current =
            event.nativeEvent.layout.height;
  
          checkLoadMore();
        }}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshingFeed}
            onRefresh={handleRefresh}
            colors={["#4f46e5"]}
            tintColor="#4f46e5"
            progressBackgroundColor="#ffffff"
            enabled={isOnline}
          />
        }
      >

        {/* TRIBES SELECTOR */}

        {filter === "tribes" &&
          tribes.length > 0 && (
            <View className="mb-4 px-4">
              <View className="flex-row flex-wrap gap-2">
                {visibleTribes.map((tribe: any) => (
                  <Pressable
                    key={tribe.id}
                    onPress={() =>
                      setSelectedTribe(tribe.id)
                    }
                    className={[
                      "rounded-full px-3 py-1.5",
                      selectedTribe === tribe.id
                        ? "bg-indigo-600"
                        : "bg-gray-200 dark:bg-gray-800",
                    ].join(" ")}
                  >
                    <Text
                      className={[
                        "text-sm font-medium",
                        selectedTribe === tribe.id
                          ? "text-white"
                          : "text-gray-700 dark:text-white",
                      ].join(" ")}
                    >
                      {tribe.name}
                    </Text>
                  </Pressable>
                ))}

                {tribes.length > 3 && (
                  <Pressable
                    onPress={() =>
                      setShowAllTribes(
                        (prev) => !prev
                      )
                    }
                    className="rounded-full bg-gray-200 px-3 py-1.5 dark:bg-gray-800"
                  >
                    <Text className="text-sm text-gray-700 dark:text-white">
                      {showAllTribes
                        ? "Less"
                        : `+${tribes.length - 3} More`}
                    </Text>
                  </Pressable>
                )}
              </View>

              <Pressable
                onPress={() => {
                  if (selectedTribe) {
                    push(
                      `/main/tribe/${selectedTribe}`
                    );
                  }
                }}
                className="mt-3 w-full rounded-xl bg-green-500 px-3 py-2.5 active:opacity-80"
              >
                <Text className="text-center font-medium text-white">
                  Discover Communities
                </Text>
              </Pressable>
            </View>
          )}

        {/* SUGGESTED COMMUNITIES */}

        {filter === "all" &&
          suggestedCommunities.length > 0 && (
            <ExploreCommunities
              communities={suggestedCommunities}
            />
          )}

        {/* FEED */}

        {!cacheReady ? null : (
          <>
            {showLoading ? (
              <View className="gap-4 px-3">
                <Skeleton />
                <Skeleton />
                <Skeleton />
              </View>
            ) : showConnectionProblem &&
              !hasVisibleFeed ? (
              <FeedConnectionCard
                onReload={() => {
                  replace("/main/home");
                }}
              />
            ) : (
              <>
                {/* OFFLINE NOTICE */}

                {!isOnline && hasVisibleFeed && (
                  <View className="mx-3 mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 dark:border-amber-800 dark:bg-amber-950">
                    <View className="flex-row items-center gap-2">
                      <Text className="text-sm">
                        📡
                      </Text>

                      <Text className="flex-1 text-xs text-amber-700 dark:text-amber-300">
                        You're offline. Showing saved
                        posts from your last visit.
                      </Text>
                    </View>
                  </View>
                )}

                {/* POSTS */}

                {hasVisibleFeed ? (
                  <View
                    className="gap-2"
                    onLayout={(event) => {
                      postsContainerYRef.current =
                        event.nativeEvent.layout.y;
                
                      updateVisiblePosts();
                    }}
                  >
                    {visiblePosts.map(
                      (post: any, index: number) => {
                        /*
                         * SUPERIOR AD CARD
                         */

                        if (isCampaignAd(post)) {
                          return (
                            <FeedAdCard
                              key={getFeedItemKey(post)}
                              ad={post as CampaignAd}
                              placement="in_feed"
                              onRemove={handleRemoveCampaignAd}
                            />
                          );
                        }

                        if (
                          post.content_type ===
                          "short_video"
                        ) {
                          return null;
                        }

                        return (
                          <View
                            key={getFeedItemKey(post)}
                            onLayout={(event) => {
                              const { y, height } = event.nativeEvent.layout;
                          
                              postLayoutsRef.current.set(Number(post.id), {
                                y,
                                height,
                              });
                          
                              updateVisiblePosts();
                            }}
                          >
                            {/* SHARE */}

                            {post.feed_type === "share" ||
                            post.type === "share" ? (
                              <ShareCard
                                share={post}
                                currentUser={user}
                                starredUserIds={starredUsers}
                              />
                            ) : post.feed_type === "repost" ||
                              post.type === "repost" ? (
                              /* REPOST */

                              <RepostCard
                                repost={post}
                                currentUser={user}
                                handlePostAction={handlePostAction}
                                starredUserIds={starredUsers}
                              />
                            ) : (
                              /* NORMAL POST */

                              <PostCard
                                post={post}
                                isVisible={visiblePostIds.has(Number(post.id))}
                                setPosts={setPosts}
                                updateFeedPost={updateFeedPost}
                                removeFeedPost={removeFeedPost}
                                starredUserIds={starredUsers}
                                setStarredUsers={setStarredUsers}

                                showJoinButton={
                                  !!post.community_id &&
                                  !post.community_joined
                                }

                                hideStarButton={
                                  (
                                    post.community_id &&
                                    !post.community_joined
                                  ) ||
                                  Number(post.user?.id) ===
                                    Number(user?.id)
                                }

                                handlePostAction={handlePostAction}

                                canRepost={true}
                                canReport={true}

                                showManageButtons={true}
                                showPinnedLabel={false}

                                onViewed={() =>
                                  incrementPostView(post.id)
                                }
                              />
                            )}

                            {/* REEL INJECTION */}

                            {filter === "all" &&
                              reels.length > 0 &&
                              (index + 1) % 5 === 0 &&
                              (() => {
                                const reelIndex =
                                  Math.floor(
                                    (index + 1) / 5
                                  ) - 1;

                                const reel =
                                  reels[
                                    reelIndex % reels.length
                                  ];

                                if (!reel) {
                                  return null;
                                }

                                return (
                                  <View className="mt-4">
                                    <ReelCard
                                      post={reel}
                                      updateReel={updateReel}
                                      showEntertainment
                                    />
                                  </View>
                                );
                              })()}
                          </View>
                        );
                      }
                    )}
                  </View>
                ) : !isOnline ? (
                  !initialLoad ? (
                    <NoInternetCard />
                  ) : null
                ) : (
                  <View className="items-center px-6 py-10">
                    <Text className="text-center text-gray-500 dark:text-gray-400">
                      No posts yet.
                    </Text>
                  </View>
                )}
              </>
            )}
          </>
        )}

        {/* AUTOMATIC FEED LOADING */}

        {isOnline &&
          !reconnecting &&
          !refreshingFeed &&
          hasMore &&
          !reachedLimit &&
          posts.length > 0 &&
          loadingMore && (
            <View className="items-center py-6">
              <View className="flex-row items-center gap-2">
                <ActivityIndicator
                  size="small"
                  color="#4f46e5"
                />
        
                <Text className="text-sm text-gray-500 dark:text-gray-400">
                  Loading more posts...
                </Text>
              </View>
            </View>
          )}

        {/* END OF FEED */}

        {isOnline &&
          !reconnecting &&
          !refreshingFeed &&
          (!hasMore || reachedLimit) && (
            <View className="items-center gap-3 py-8">
              <Text className="text-center text-sm text-gray-500 dark:text-gray-400">
                {reachedLimit
                  ? "Refresh to discover more posts"
                  : "You've reached the end of the feed"}
              </Text>

              <Pressable
                onPress={() => void refreshFeed()}
                className="rounded-xl bg-green-600 px-6 py-3 active:opacity-80"
              >
                <Text className="font-medium text-white">
                  Refresh Feed
                </Text>
              </Pressable>
            </View>
          )}
      </ScrollView>

      {/* CREATE POST BUTTON */}

      <AppLink
        href="/main/create-post?mode=post"
        className="absolute bottom-16 right-6 h-10 w-10 items-center justify-center rounded-full bg-indigo-600 shadow-lg"
      >
        <Plus
          size={24}
          color="#ffffff"
        />
      </AppLink>
    </View>
  );
}

/*
 * NO INTERNET CARD
 */

function NoInternetCard() {
  return (
    <View className="mx-3 mt-4 items-center rounded-2xl border border-red-300 bg-red-50 p-6 dark:border-red-800 dark:bg-red-950">
      <Text className="mb-3 text-4xl">
        📡
      </Text>

      <Text className="text-center text-lg font-semibold text-gray-700 dark:text-gray-200">
        No Internet Connection
      </Text>

      <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
        Please check your internet and
        try again.
      </Text>
    </View>
  );
}

/*
 * FEED CONNECTION CARD
 */

function FeedConnectionCard({
  onReload,
}: {
  onReload: () => void;
}) {
  return (
    <View className="mx-3 my-4 items-center rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-800 dark:bg-amber-950">
      <Text className="mb-2 text-3xl">
        📡
      </Text>

      <Text className="text-center font-semibold text-gray-800 dark:text-gray-100">
        Connection is taking too long
      </Text>

      <Text className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
        We couldn't load the latest posts.
        Your saved feed is still available.
      </Text>

      <Pressable
        onPress={onReload}
        className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 active:opacity-80"
      >
        <Text className="text-sm font-medium text-white">
          Reload App
        </Text>
      </Pressable>
    </View>
  );
}