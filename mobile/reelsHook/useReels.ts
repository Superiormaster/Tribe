import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Alert,
  DeviceEventEmitter,
} from "react-native";

import { apiRequest } from "@/utils/api";
import { deletePostEverywhere } from "@/utils/deletePost";
import { useReelBuffer } from "@/reelsHook/useReelBuffer";
import { useNavigation } from "@/utils/useNavigation";

// =====================================================
// TYPES
// =====================================================

type Reel = {
  id: number;
  pk?: number;
  post_id?: number;

  content_type?: string;
  item_type?: string;
  type?: string;

  is_liked?: boolean;
  likes_count?: number;

  bookmarked?: boolean;
  is_bookmarked?: boolean;

  comments_count?: number;
  shares_count?: number;
  views_count?: number;

  user?: {
    id: number;
    username: string;
    avatar?: string;
  };

  [key: string]: any;
};

type ReelCampaignAd = {
  item_type: "superior_ad";

  campaign_id: number;

  publisher?: string;
  placement?: string;
  status?: string;

  media?: Array<{
    id?: number;
    media_id?: number;

    media_type: "image" | "video";

    url?: string;
    thumbnail_url?: string;

    duration?: number;
  }>;

  tracking?: {
    enabled?: boolean;

    impression_url?: string;
    impression_event_id?: string | number;

    click_url?: string;
  };

  [key: string]: any;
};

type ReelFeedItem =
  | Reel
  | ReelCampaignAd;


// =====================================================
// FEED HELPERS
// =====================================================

function isCampaignAd(
  item: ReelFeedItem
): item is ReelCampaignAd {
  return (
    item.item_type === "superior_ad" ||
    item.type === "superior_ad"
  );
}


function getReelItemKey(
  item: ReelFeedItem
): string {
  if (isCampaignAd(item)) {
    return `ad-${item.campaign_id}`;
  }

  return `post-${item.id}`;
}


function normalizePostReel(
  reel: Reel
): Reel {
  const id =
    reel.id ??
    reel.pk ??
    reel.post_id;

  return {
    ...reel,

    id,

    likes_count:
      Number(reel.likes_count ?? 0),

    comments_count:
      Number(reel.comments_count ?? 0),

    shares_count:
      Number(reel.shares_count ?? 0),

    views_count:
      Number(reel.views_count ?? 0),

    is_liked:
      Boolean(
        reel.is_liked ??
        reel.liked_by_user ??
        false
      ),

    bookmarked:
      Boolean(
        reel.bookmarked ??
        reel.is_bookmarked ??
        false
      ),
  };
}


function normalizeFeedItem(
  item: any
): ReelFeedItem | null {

  if (
    item?.item_type === "superior_ad" ||
    item?.type === "superior_ad"
  ) {
    const campaignId =
      Number(item.campaign_id);

    if (
      !Number.isFinite(campaignId) ||
      campaignId <= 0
    ) {
      return null;
    }

    return {
      ...item,

      item_type: "superior_ad",

      campaign_id: campaignId,
    } as ReelCampaignAd;
  }

  if (!item) {
    return null;
  }

  const normalized =
    normalizePostReel(item as Reel);

  if (
    !Number.isFinite(Number(normalized.id)) ||
    Number(normalized.id) <= 0
  ) {
    return null;
  }

  // Only actual short-video posts.
  if (
    normalized.content_type !== "short_video"
  ) {
    return null;
  }

  return normalized;
}


// =====================================================
// HOOK
// =====================================================

export function useReels(
  reelId?: number
) {
  const PAGE_SIZE = 5;

  const { push } = useNavigation();

  // ---------------------------------------------------
  // FEED STATE
  // ---------------------------------------------------

  const [reels, setReels] =
    useState<ReelFeedItem[]>([]);

  const [page, setPage] =
    useState(1);

  const [hasNext, setHasNext] =
    useState(true);


  // ---------------------------------------------------
  // LOADING STATE
  // ---------------------------------------------------

  const [loading, setLoading] =
    useState(true);

  const [loadingMore, setLoadingMore] =
    useState(false);

  const [refreshingFeed, setRefreshingFeed] =
    useState(false);

  const [waitingForNetwork, setWaitingForNetwork] =
    useState(false);


  // ---------------------------------------------------
  // REFS
  // ---------------------------------------------------

  const initializedRef =
    useRef(false);

  const refreshDoneRef =
    useRef(false);

  const refreshingRef =
    useRef(false);

  const loadingRef =
    useRef(false);

  const hasReelsRef =
    useRef(false);


  // ---------------------------------------------------
  // USER STATE
  // ---------------------------------------------------

  const [currentUser, setCurrentUser] =
    useState<any>(null);

  const [starredUsers, setStarredUsers] =
    useState<Set<number>>(new Set());


  // ---------------------------------------------------
  // COMMENTS
  // ---------------------------------------------------

  const [
    openCommentsPostId,
    setOpenCommentsPostId,
  ] = useState<number | null>(null);


  // ---------------------------------------------------
  // NETWORK
  // ---------------------------------------------------

  const {
    isOnline,
    serverReachable,
    reconnecting,
  } = useReelBuffer();

  const canLoadReels =
    isOnline &&
    serverReachable &&
    !reconnecting;


  // =====================================================
  // FETCH CURRENT USER
  // =====================================================

  const fetchCurrentUser =
    useCallback(async () => {
      try {
        const res =
          await apiRequest(
            "api/users/me/"
          );

        setCurrentUser(res);

      } catch (err) {
        console.error(
          "[useReels] Failed to fetch current user:",
          err
        );
      }
    }, []);


  // =====================================================
  // FETCH STARRED USERS
  // =====================================================

  const fetchStarred =
    useCallback(async () => {
      try {
        const res =
          await apiRequest(
            "api/users/starred/"
          );

        setStarredUsers(
          new Set(
            res.starred_users || []
          )
        );

      } catch (err) {
        console.error(
          "[useReels] Failed to fetch starred users:",
          err
        );
      }
    }, []);


  // =====================================================
  // FETCH INITIAL REELS
  // =====================================================

  const fetchInitialReels =
    useCallback(async () => {

      if (!canLoadReels) {
        setWaitingForNetwork(true);
        return;
      }

      setWaitingForNetwork(false);
      setLoading(true);

      try {
        const res =
          await apiRequest(
            `api/post/reels/?page=1&page_size=${PAGE_SIZE}`
          );

        const normalized: ReelFeedItem[] =
          (res.results || [])
            .map(normalizeFeedItem)
            .filter(
              (
                item: ReelFeedItem | null
              ): item is ReelFeedItem =>
                item !== null
            );


        // -----------------------------------------------
        // OPEN SPECIFIC REEL
        // -----------------------------------------------

        if (reelId) {

          const clicked =
            normalized.find(
              (item): item is Reel =>
                !isCampaignAd(item) &&
                Number(item.id) ===
                  Number(reelId)
            );

          if (clicked) {

            const others =
              normalized.filter(
                (item) =>
                  isCampaignAd(item) ||
                  Number(item.id) !==
                    Number(reelId)
              );

            setReels([
              clicked,
              ...others,
            ]);

          } else {
            setReels(normalized);
          }

        } else {
          setReels(normalized);
        }


        hasReelsRef.current =
          normalized.length > 0;

        setPage(1);

        setHasNext(
          Boolean(res.next)
        );

      } catch (err) {

        console.error(
          "[useReels] Failed to fetch reels:",
          err
        );

        if (
          !isOnline ||
          !serverReachable
        ) {
          setWaitingForNetwork(true);
        } else {
          setWaitingForNetwork(false);
        }

      } finally {
        setLoading(false);
      }

    }, [
      canLoadReels,
      reelId,
      isOnline,
      serverReachable,
    ]);


  // =====================================================
  // INITIALIZATION
  // =====================================================

  useEffect(() => {

    if (!canLoadReels) {
      setWaitingForNetwork(true);
      return;
    }

    if (initializedRef.current) {
      return;
    }

    initializedRef.current = true;

    const initialize =
      async () => {

        setWaitingForNetwork(false);
        setLoading(true);

        try {

          // Rebuild backend reels cache once.
          if (!refreshDoneRef.current) {

            refreshDoneRef.current = true;

            try {
              await apiRequest(
                "api/post/refresh_reels/",
                {
                  method: "POST",
                }
              );

            } catch (error) {

              console.warn(
                "[useReels] Failed to refresh reels cache:",
                error
              );

            }
          }

          await Promise.all([
            fetchInitialReels(),
            fetchCurrentUser(),
            fetchStarred(),
          ]);

        } catch (error) {

          console.error(
            "[useReels] Initialization failed:",
            error
          );

        } finally {
          setLoading(false);
        }
      };

    initialize();

  }, [
    canLoadReels,
    fetchInitialReels,
    fetchCurrentUser,
    fetchStarred,
  ]);


  // =====================================================
  // NETWORK RECONNECTION
  // =====================================================

  useEffect(() => {

    const handleReconnect = () => {

      console.log(
        "[useReels] Network restored — retrying reels"
      );

      setWaitingForNetwork(false);

      if (
        reels.length === 0 ||
        !hasNext
      ) {
        fetchInitialReels();
      }

    };

    const subscription =
      DeviceEventEmitter.addListener(
        "network-reconnected",
        handleReconnect
      );

    return () => {
      subscription.remove();
    };

  }, [
    reels.length,
    hasNext,
    fetchInitialReels,
  ]);


  // =====================================================
  // REFRESH REELS
  // =====================================================

  const refreshReels =
    async () => {

      if (refreshingRef.current) {
        return;
      }

      if (
        !isOnline ||
        !serverReachable ||
        reconnecting
      ) {
        Alert.alert(
          "Connection unavailable",
          "Check your connection and try again."
        );

        return;
      }

      refreshingRef.current = true;

      setRefreshingFeed(true);

      try {

        // Step 1: Rebuild backend cache.
        await apiRequest(
          "api/post/refresh_reels/",
          {
            method: "POST",
          }
        );


        // Step 2: Fetch rebuilt feed.
        const feedRes =
          await apiRequest(
            `api/post/reels/?page=1&page_size=${PAGE_SIZE}`
          );


        // Step 3: Normalize feed items.
        const normalized: ReelFeedItem[] =
          (feedRes.results || [])
            .map(normalizeFeedItem)
            .filter(
              (
                item: ReelFeedItem | null
              ): item is ReelFeedItem =>
                item !== null
            );


        // Step 4: Update feed.
        setReels(normalized);

        setPage(1);

        setHasNext(
          Boolean(feedRes.next)
        );

        hasReelsRef.current =
          normalized.length > 0;


        // Step 5: Feedback.
        Alert.alert(
          "Reels",
          normalized.length > 0
            ? "Reels refreshed"
            : "No reels available right now"
        );

      } catch (error) {

        console.error(
          "[useReels] Failed to refresh reels:",
          error
        );

        Alert.alert(
          "Refresh failed",
          "Couldn't refresh reels. Please try again."
        );

      } finally {

        refreshingRef.current = false;

        setRefreshingFeed(false);
      }
    };


  // =====================================================
  // LOAD MORE
  // =====================================================

  const loadMore =
    async () => {

      if (
        !isOnline ||
        !serverReachable ||
        reconnecting
      ) {
        return;
      }

      if (loadingRef.current) {
        return;
      }

      if (!hasNext) {
        return;
      }

      loadingRef.current = true;

      setLoadingMore(true);

      try {

        const nextPage =
          page + 1;

        const res =
          await apiRequest(
            `api/post/reels/?page=${nextPage}&page_size=${PAGE_SIZE}`
          );


        const normalized: ReelFeedItem[] =
          (res.results || [])
            .map(normalizeFeedItem)
            .filter(
              (
                item: ReelFeedItem | null
              ): item is ReelFeedItem =>
                item !== null
            );


        if (normalized.length === 0) {

          setHasNext(false);

          return;
        }


        setReels((prev) => {

          const existingKeys =
            new Set(
              prev.map(getReelItemKey)
            );

          const fresh =
            normalized.filter(
              (item) =>
                !existingKeys.has(
                  getReelItemKey(item)
                )
            );

          return [
            ...prev,
            ...fresh,
          ];

        });


        setPage(nextPage);

        setHasNext(
          Boolean(res.next)
        );

      } catch (err: any) {

        console.error(
          "[useReels] loadMore failed:",
          err
        );

        if (
          err?.status === 404 ||
          err?.response?.status === 404
        ) {
          setHasNext(false);
        }

      } finally {

        loadingRef.current = false;

        setLoadingMore(false);
      }
    };


  // =====================================================
  // LIKE
  // =====================================================

  const handleLike =
    async (reel: Reel) => {

      if (!reel?.id) {
        return;
      }

      const reelId =
        Number(reel.id);

      const previousLiked =
        Boolean(reel.is_liked);

      const previousCount =
        Number(reel.likes_count ?? 0);


      // Optimistic update.
      setReels((prev) =>
        prev.map((item) =>
          !isCampaignAd(item) &&
          Number(item.id) === reelId
            ? {
                ...item,

                is_liked: !previousLiked,

                likes_count: previousLiked
                  ? Math.max(0, previousCount - 1)
                  : previousCount + 1,
              }
            : item
        )
      );


      try {

        const res =
          await apiRequest(
            `api/likes/${reelId}/toggle/`,
            {
              method: "POST",
            }
          );


        // Server is authoritative.
        setReels((prev) =>
          prev.map((item) =>
            !isCampaignAd(item) &&
            Number(item.id) === reelId
              ? {
                  ...item,

                  is_liked:
                    Boolean(res.liked),

                  likes_count:
                    Number(res.likes_count ?? 0),
                }
              : item
          )
        );

      } catch (err) {

        // Rollback.
        setReels((prev) =>
          prev.map((item) =>
            !isCampaignAd(item) &&
            Number(item.id) === reelId
              ? {
                  ...item,

                  is_liked: previousLiked,

                  likes_count: previousCount,
                }
              : item
          )
        );

        console.error(
          "[useReels] Failed to update like:",
          err
        );

        Alert.alert(
          "Like failed",
          "Couldn't update like. Check your connection."
        );
      }
    };


  // =====================================================
  // BOOKMARK
  // =====================================================

  const handleBookmark =
    async (reel: Reel) => {

      if (!reel?.id) {
        return;
      }

      const reelId =
        Number(reel.id);

      const previousBookmarked =
        Boolean(
          reel.bookmarked ??
          reel.is_bookmarked ??
          false
        );


      // Optimistic update.
      setReels((prev) =>
        prev.map((item) =>
          !isCampaignAd(item) &&
          Number(item.id) === reelId
            ? {
                ...item,

                bookmarked: !previousBookmarked,

                is_bookmarked: !previousBookmarked,
              }
            : item
        )
      );


      try {

        const result =
          await apiRequest(
            "api/bookmarks/toggle/",
            {
              method: "POST",

              data: {
                type: "reel",
                post_id: reelId,
              },
            }
          );


        const serverBookmarked =
          Boolean(result.bookmarked);


        setReels((prev) =>
          prev.map((item) =>
            !isCampaignAd(item) &&
            Number(item.id) === reelId
              ? {
                  ...item,

                  bookmarked: serverBookmarked,

                  is_bookmarked: serverBookmarked,
                }
              : item
          )
        );

      } catch (error) {

        // Rollback.
        setReels((prev) =>
          prev.map((item) =>
            !isCampaignAd(item) &&
            Number(item.id) === reelId
              ? {
                  ...item,

                  bookmarked: previousBookmarked,

                  is_bookmarked: previousBookmarked,
                }
              : item
          )
        );

        console.error(
          "[useReels] Failed to toggle bookmark:",
          error
        );

        Alert.alert(
          "Bookmark failed",
          "Failed to update bookmark."
        );
      }
    };


  // =====================================================
  // STAR USER
  // =====================================================

  const toggleStar =
    async (userId: number) => {

      if (!userId) {
        return;
      }

      const previous =
        starredUsers.has(userId);


      // Optimistic update.
      setStarredUsers((prev) => {

        const copy = new Set(prev);

        if (previous) {
          copy.delete(userId);
        } else {
          copy.add(userId);
        }

        return copy;
      });


      try {

        const res =
          await apiRequest(
            `api/users/star/${userId}/toggle/`,
            {
              method: "POST",
            }
          );


        // Server truth.
        setStarredUsers((prev) => {

          const copy = new Set(prev);

          if (res.starred) {
            copy.add(userId);
          } else {
            copy.delete(userId);
          }

          return copy;
        });

      } catch (err) {

        // Rollback.
        setStarredUsers((prev) => {

          const copy = new Set(prev);

          if (previous) {
            copy.add(userId);
          } else {
            copy.delete(userId);
          }

          return copy;
        });

        console.error(
          "[useReels] Failed to toggle star:",
          err
        );

        Alert.alert(
          "Star failed",
          "Failed to update star."
        );
      }
    };


  // =====================================================
  // MUTE USER
  // =====================================================

  const handleMute =
    async (userId: number) => {

      if (!userId) {
        return;
      }

      try {

        await apiRequest(
          `api/users/mute/${userId}/`,
          {
            method: "POST",
          }
        );

        Alert.alert(
          "Success",
          "User muted."
        );

      } catch (err) {

        console.error(
          "[useReels] Failed to mute user:",
          err
        );

        Alert.alert(
          "Mute failed",
          "Failed to mute user."
        );
      }
    };


  // =====================================================
  // BLOCK USER
  // =====================================================

  const handleBlock =
    async (
      userId: number,
      username: string
    ) => {

      if (!userId) {
        return;
      }

      Alert.alert(
        `Block @${username}?`,

        "You will no longer see this user's content.",

        [
          {
            text: "Cancel",
            style: "cancel",
          },

          {
            text: "Block",

            style: "destructive",

            onPress: async () => {

              try {

                await apiRequest(
                  `api/users/block/${userId}/`,
                  {
                    method: "POST",
                  }
                );


                setReels((prev) =>
                  prev.filter(
                    (item) =>
                      isCampaignAd(item) ||
                      Number(item.user?.id) !==
                        Number(userId)
                  )
                );


                Alert.alert(
                  "Success",
                  "User blocked."
                );

              } catch (err) {

                console.error(
                  "[useReels] Failed to block user:",
                  err
                );

                Alert.alert(
                  "Block failed",
                  "Failed to block user."
                );
              }
            },
          },
        ]
      );
    };


  // =====================================================
  // REPORT
  // =====================================================

  const handleReport =
    async (
      reelId: number,
      reason: string,
      details: string
    ) => {

      const res =
        await apiRequest(
          `api/post/${reelId}/report/`,
          {
            method: "POST",

            data: {
              reason,
              details,
            },
          }
        );

      return res;
    };


  // =====================================================
  // DELETE
  // =====================================================

  const handleDelete =
    async (postId: number) => {

      try {

        await deletePostEverywhere(
          postId,
          "post"
        );


        setReels((prev) =>
          prev.filter(
            (item) =>
              isCampaignAd(item) ||
              Number(item.id) !== Number(postId)
          )
        );


        Alert.alert(
          "Success",
          "Reel deleted."
        );

      } catch (err) {

        console.error(
          "[useReels] Failed to delete reel:",
          err
        );

        Alert.alert(
          "Delete failed",
          "Failed to delete reel."
        );
      }
    };


  // =====================================================
  // EDIT
  // =====================================================

  const handleEdit =
    (postId: number) => {

      push(
        `/main/create-post?edit=true&postId=${postId}`
      );
    };


  // =====================================================
  // RETURN
  // =====================================================

  return {

    // Feed
    reels,
    setReels,

    // Pagination
    loadMore,

    // Loading
    loading,
    loadingMore,
    refreshingFeed,
    waitingForNetwork,

    // Refresh
    refreshReels,

    // User
    currentUser,
    starredUsers,

    // Comments
    openCommentsPostId,
    setOpenCommentsPostId,

    // Interactions
    handleLike,
    handleBookmark,
    toggleStar,

    // Moderation
    handleMute,
    handleBlock,
    handleReport,

    // Post management
    handleDelete,
    handleEdit,
  };
}