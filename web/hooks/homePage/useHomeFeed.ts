"use client";

import {
  useState,
  useRef,
  useCallback,
  useEffect,
} from "react";

import { apiRequest } from "@/utils/api";
import { useNetwork } from "@/components/networkConnection/NetworkContext";
import { REFRESH_HOME_EVENT } from "@/lib/authEvents";

import {
  saveFeed,
  replaceFeed,
  saveReels,
  getFeed,
  clearFeed,
  clearReels,
  updateFeedPost,
  insertFeedPost,
  removeFeedPost,
  updateReel,
} from "@/lib/feedDb";

import { removePostFromAllFeedCaches } from "@/lib/feedDb";

import { emitPostDeleted } from "@/lib/postEvents";
import { removePostFromState } from "@/lib/removePostFromState";

interface UseHomeFeedProps {
  filter: "all" | "tribes";
  selectedTribe: number | null;
}

const REFRESH_TIMEOUT = 10000;
const FEED_SLOW_TIMEOUT = 10000;

export function useHomeFeed({
  filter,
  selectedTribe,
}: UseHomeFeedProps) {
  const { isOnline } = useNetwork();

  const [posts, setPosts] = useState<any[]>([]);
  const [reels, setReels] = useState<any[]>([]);
  const [feedResponse, setFeedResponse] = useState<any>(null);
  const protectedPostIdsRef = useRef<Set<number>>(new Set());
  const getFeedKey = useCallback(
    (
      feedFilter: "all" | "tribes",
      tribe: number | null
    ) =>
      `${feedFilter}:${tribe ?? "all"}`,
    []
  );
  
  const activeFeedKeyRef = useRef(
    `${filter}:${selectedTribe ?? "all"}`
  );
  const refreshingRef = useRef(false);
  const [showConnectionProblem, setShowConnectionProblem] =
    useState(false);
  const slowNetworkTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const [starredUsers, setStarredUsers] =
    useState<Set<number>>(new Set());

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [reachedLimit, setReachedLimit] = useState(false);

  const MAX_PAGES = 10;

  const pagesCache = useRef<Record<number, any[]>>({});
  const reelsCache = useRef<any[]>([]);

  const lastPageRef = useRef(1);

  const hasCacheRef = useRef(false);

  const loadingRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const hasMoreRef = useRef(true);

  const postsRequestIdRef = useRef(0);
  const reelsRequestIdRef = useRef(0);

  const loadMoreRef =
    useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);
  
  useEffect(() => {
    activeFeedKeyRef.current =
      getFeedKey(filter, selectedTribe);
  }, [
    filter,
    selectedTribe,
    getFeedKey,
  ]);

  useEffect(() => {
    loadingMoreRef.current = loadingMore;
  }, [loadingMore]);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  useEffect(() => {
    let mounted = true;

    const fetchStarredUsers = async () => {
      try {
        const res = await apiRequest(
          "api/users/starred/"
        );

        if (!mounted) return;

        setStarredUsers(
          new Set(res.starred_users ?? [])
        );
      } catch (err) {
        console.error(
          "Failed to fetch starred users",
          err
        );
      }
    };

    fetchStarredUsers();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!starredUsers.size) return;

    const normalPosts = (items: any[]) =>
      items.filter(
        post =>
          post?.item_type !== "superior_ad" &&
          post?.type !== "superior_ad" &&
          post?.feed_type !== "superior_ad"
      );

    setPosts(prev =>
      prev.map(post => {
        if (
          post?.item_type === "superior_ad" ||
          post?.type === "superior_ad" ||
          post?.feed_type === "superior_ad"
        ) {
          return post;
        }

        return {
          ...post,
          is_starred_by_user: starredUsers.has(
            Number(post.user?.id)
          ),
        };
      })
    );

    const syncStarred = async () => {
      const currentPosts = normalPosts(posts);

      await Promise.all(
        currentPosts
          .filter(post => Number(post?.id) > 0)
          .map(post =>
            updateFeedPost(post.id, {
              is_starred_by_user: starredUsers.has(
                Number(post.user?.id)
              ),
            })
          )
      );
    };

    syncStarred().catch(err =>
      console.error("Failed to sync starred state", err)
    );
  }, [starredUsers]);
  
   const isCampaignAd = useCallback((item: any): boolean => {
    return (
      item?.item_type === "superior_ad" ||
      item?.type === "superior_ad" ||
      item?.feed_type === "superior_ad"
    );
  }, []);

  const normalizeFeedItem = useCallback(
    (item: any) => {
      // Ordinary Superior Ads are campaign objects,
      // not Tribe posts.
      if (isCampaignAd(item)) {
        const campaignId = Number(item.campaign_id);

        if (!Number.isInteger(campaignId) || campaignId <= 0) {
          return null;
        }

        return {
          ...item,
          campaign_id: campaignId,
          item_type: "superior_ad",
          feed_type: "superior_ad",
          reactKey: `ad-${campaignId}`,
        };
      }

      const itemData = item?.data ?? item;
      const type = item?.type ?? item?.feed_type ?? "post";

      // Preserve promotion metadata attached to a boosted-post
      // wrapper when the actual post is nested inside data.
      const promotionFields =
        item?.promotion !== undefined
          ? {
              is_promoted: item.is_promoted,
              promotion: item.promotion,
            }
          : {};

      const postId = Number(itemData?.id);

      if (!Number.isInteger(postId) || postId <= 0) {
        return null;
      }

      let reactKey = `post-${postId}`;

      if (type === "repost") {
        reactKey = `repost-${postId}`;
      } else if (type === "share") {
        reactKey = `share-${postId}`;
      }

      return {
        ...itemData,
        ...promotionFields,
        reactKey,
        feed_type: type,
        is_starred_by_user: starredUsers.has(
          Number(itemData?.user?.id)
        ),
      };
    },
    [isCampaignAd, starredUsers]
  );

  const resetFeedState = useCallback(() => {
    /*
     * Invalidate any request belonging to the
     * previous feed identity.
     */
    ++postsRequestIdRef.current;
    ++reelsRequestIdRef.current;
  
    if (slowNetworkTimerRef.current) {
      clearTimeout(
        slowNetworkTimerRef.current
      );
  
      slowNetworkTimerRef.current = null;
    }
  
    pagesCache.current = {};
    reelsCache.current = [];
  
    lastPageRef.current = 1;
  
    loadingRef.current = false;
    loadingMoreRef.current = false;
    hasMoreRef.current = true;
  
    hasCacheRef.current = false;
  
    setPage(1);
    setHasMore(true);
    setReachedLimit(false);
  
    setLoadingMore(false);
  }, []);

  const removePostEverywhere = useCallback(
    async (postId: number) => {
      const id = Number(postId);

      if (!id) return;

      postsRequestIdRef.current++;

      setPosts(prev =>
        removePostFromState(prev, id)
      );

      await removePostFromAllFeedCaches(id);

      emitPostDeleted(id);
    },
    []
  );

  const fetchPosts = useCallback(
    async (
      pageNumber = 1,
      replace = false,
      showSkeleton = true,
      currentFilter = filter,
      currentTribe = selectedTribe,
      isRefreshRequest = false
    ) => {
  
      if (
        refreshingRef.current &&
        !isRefreshRequest
      ) {
        return;
      }
  
      if (
        pageNumber > 1 &&
        loadingMoreRef.current
      ) {
        return;
      }
  
      if (
        pageNumber > 1 &&
        !hasMoreRef.current
      ) {
        return;
      }
  
      const requestId =
        ++postsRequestIdRef.current;
  
      try {
  
        if (pageNumber === 1) {
  
          if (
            showSkeleton &&
            !hasCacheRef.current
          ) {
            setLoading(true);
          }
  
        } else {
  
          setLoadingMore(true);
          loadingMoreRef.current = true;
  
        }
  
        let url =
          `api/feed/?page=${pageNumber}`;
  
        if (
          currentFilter === "tribes" &&
          currentTribe
        ) {
          url += `&tribe=${currentTribe}`;
        }
  
        if (
          pageNumber === 1 &&
          !hasCacheRef.current
        ) {
          setShowConnectionProblem(false);
  
          if (
            slowNetworkTimerRef.current
          ) {
            clearTimeout(
              slowNetworkTimerRef.current
            );
          }
  
          slowNetworkTimerRef.current =
            setTimeout(() => {
              setShowConnectionProblem(true);
            }, FEED_SLOW_TIMEOUT);
        }
  
        const data =
          await apiRequest(url);
  
        const responseFeedKey =
          getFeedKey(
            currentFilter,
            currentTribe
          );
        
        if (
          activeFeedKeyRef.current !==
          responseFeedKey
        ) {
          console.log(
            "🚫 [FEED] Ignoring stale response",
            {
              responseFeedKey,
              activeFeedKey:
                activeFeedKeyRef.current,
            }
          );
        
          return;
        }
  
        if (
          slowNetworkTimerRef.current
        ) {
          clearTimeout(
            slowNetworkTimerRef.current
          );
  
          slowNetworkTimerRef.current =
            null;
        }
  
        setShowConnectionProblem(false);
  
        console.log(
          "🔥 FEED RESPONSE",
          {
            pageNumber,
            filter: currentFilter,
            tribe: currentTribe,
            count: data.count,
            next: data.next,
            previous: data.previous,
            resultsLength:
              data.results?.length,
          }
        );
  
        if (
          refreshingRef.current &&
          !isRefreshRequest
        ) {
          return;
        }
  
        if (
          requestId !==
          postsRequestIdRef.current
        ) {
          return;
        }
  
        if (
          !isOnline
        ) {
          return;
        }
  
        const results =
          data.results ?? [];

        const newItems = results
          .map((item: any) => normalizeFeedItem(item))
          .filter((item: any) => item !== null);
  
        let itemsToSave =
          newItems;
  
        if (
          pageNumber === 1
        ) {
  
          const cached =
            await getFeed(
              currentFilter,
              currentTribe,
              1
            );
  
          const protectedLocalPosts =
            cached.filter(
              (post: any) =>
                post?._local_created === true &&
                protectedPostIdsRef.current.has(
                  Number(post.id)
                )
            );

          const serverItems = newItems.filter((item: any) => {
            if (isCampaignAd(item)) {
              return true;
            }

            return !protectedPostIdsRef.current.has(
              Number(item.id)
            );
          });
  
          itemsToSave = [
            ...protectedLocalPosts,
            ...serverItems,
          ];
        }
  
        pagesCache.current[
          pageNumber
        ] = newItems;
  
        hasCacheRef.current =
          true;
  
        setFeedResponse(data);
  
        const nextExists =
          Boolean(data.next);
  
        hasMoreRef.current =
          nextExists;
  
        setHasMore(
          nextExists
        );
  
        if (
          pageNumber === 1 &&
          replace
        ) {
  
          setPosts(
            newItems
          );
  
        } else {
  
          setPosts(
            (prev: any[]) => {
  
              const map =
                new Map<string, any>();
  
              prev.forEach(
                (post: any) => {
  
                  if (
                    post?.reactKey
                  ) {
                    map.set(
                      post.reactKey,
                      post
                    );
                  }
  
                }
              );
  
              newItems.forEach(
                (post: any) => {
  
                  if (
                    !post?.reactKey
                  ) {
                    return;
                  }

                  if (
                    !isCampaignAd(post) &&
                    Number(post.id) > 0 &&
                    protectedPostIdsRef.current.has(Number(post.id))
                  ) {
                    return;
                  }

                  const postId =
                    Number(post.id);
  
                  if (
                    postId &&
                    protectedPostIdsRef.current.has(
                      postId
                    )
                  ) {
                    return;
                  }
  
                  map.set(
                    post.reactKey,
                    post
                  );
  
                }
              );
  
              return [
                ...map.values(),
              ];
            }
          );
        }
  
        if (
          activeFeedKeyRef.current ===
          responseFeedKey
        ) {
          void saveFeed(
            currentFilter,
            currentTribe,
            pageNumber,
            itemsToSave
          ).catch(err => {
            console.error(
              "❌ Failed to save feed cache",
              err
            );
          });
        }
  
        lastPageRef.current =
          pageNumber;
  
        setPage(
          pageNumber
        );
  
      } catch (err) {
  
        const responseFeedKey =
          getFeedKey(
            currentFilter,
            currentTribe
          );
      
        if (
          activeFeedKeyRef.current !==
          responseFeedKey
        ) {
          console.log(
            "🚫 [FEED] Ignoring stale error/cache",
            {
              responseFeedKey,
              activeFeedKey:
                activeFeedKeyRef.current,
            }
          );
      
          return;
        }

        console.error(
          "❌ Failed to fetch feed",
          err
        );
  
        try {
  
          const cached =
            await getFeed(
              currentFilter,
              currentTribe,
              pageNumber
            );
  
          if (
            cached.length
          ) {
  
            hasCacheRef.current =
              true;
  
            setShowConnectionProblem(
              false
            );
  
            setPosts(
              (prev: any[]) => {
  
                const map =
                  new Map<string, any>();
  
                prev.forEach(
                  (post: any) => {
  
                    if (
                      post?.reactKey
                    ) {
                      map.set(
                        post.reactKey,
                        post
                      );
                    }
  
                  }
                );
  
                cached.forEach(
                  (post: any) => {
  
                    if (
                      !post?.reactKey
                    ) {
                      return;
                    }
  
                    const postId =
                      Number(post.id);
  
                    if (
                      postId &&
                      protectedPostIdsRef.current.has(
                        postId
                      )
                    ) {
                      return;
                    }
  
                    map.set(
                      post.reactKey,
                      post
                    );
  
                  }
                );
  
                return [
                  ...map.values(),
                ];
              }
            );
          }
  
        } catch (cacheError) {
  
          console.error(
            "❌ Failed to load feed cache",
            cacheError
          );
        }
  
        if (
          !hasCacheRef.current
        ) {
          window.dispatchEvent(
            new CustomEvent(
              "network-error"
            )
          );
        }
  
      } finally {
  
        if (
          slowNetworkTimerRef.current
        ) {
  
          clearTimeout(
            slowNetworkTimerRef.current
          );
  
          slowNetworkTimerRef.current =
            null;
        }
  
        if (
          pageNumber > 1
        ) {
  
          loadingMoreRef.current =
            false;
  
          setLoadingMore(
            false
          );
        }
  
        loadingRef.current =
          false;
  
        setLoading(
          false
        );
  
        setInitialLoad(
          false
        );
      }
  
    },
    [
      filter,
      selectedTribe,
      starredUsers,
      normalizeFeedItem,
    ]
  );

  const addFeedPost = useCallback(
    async (post: any) => {
      console.log("🔥 [HOME][ADD FEED][1] ENTERED", {
        postId: post?.id,
        post,
        filter,
        selectedTribe,
      });
  
      const normalizedPost = {
        ...post,
  
        reactKey:
          post.reactKey ??
          `post-${post.id}`,
  
        feed_type:
          post.feed_type ?? "post",
  
        is_starred_by_user:
          starredUsers.has(post.user?.id),
  
        _local_created: true,
      };
  
      const postId = Number(normalizedPost.id);
  
      console.log("🔥 [HOME][ADD FEED][2] NORMALIZED", {
        postId,
        reactKey: normalizedPost.reactKey,
        feed_type: normalizedPost.feed_type,
      });
  
      if (postId) {
        protectedPostIdsRef.current.add(postId);
  
        console.log(
          "🔥 [HOME][ADD FEED][3] PROTECTED",
          {
            postId,
            protectedIds: [
              ...protectedPostIdsRef.current,
            ],
          }
        );
      }
  
      console.log(
        "🔥 [HOME][ADD FEED][4] CACHE INSERTED",
        {
          postId,
        }
      );
  
      setPosts(prev => {
        const exists = prev.some(
          item =>
            Number(item.id) === postId
        );
  
        console.log(
          "🔥 [HOME][ADD FEED][5] SETTING POSTS",
          {
            postId,
            previousCount: prev.length,
            exists,
            firstBefore: prev[0]?.id,
          }
        );
  
        if (exists) {
          return prev;
        }
  
        const next = [
          normalizedPost,
          ...prev,
        ];
  
        console.log(
          "🔥 [HOME][ADD FEED][6] NEW STATE",
          {
            postId,
            nextCount: next.length,
            firstAfter: next[0]?.id,
          }
        );
  
        return next;
      });
  
      await insertFeedPost(
        filter,
        selectedTribe,
        normalizedPost
      );
    },
    [
      filter,
      selectedTribe,
      starredUsers,
    ]
  );

  const fetchReels = useCallback(
    async () => {
      if (!isOnline) {
        return;
      }

      const requestId =
        ++reelsRequestIdRef.current;
  
      const requestFeedKey =
        getFeedKey(
          filter,
          selectedTribe
        );

      try {
        let url =
          "api/post/reels/?";

        if (
          filter === "tribes" &&
          selectedTribe
        ) {
          url +=
            `&tribe=${selectedTribe}`;
        }

        const data =
          await apiRequest(url);
  
        if (
          activeFeedKeyRef.current !==
          requestFeedKey
        ) {
          console.log(
            "🚫 [REELS] Ignoring stale response",
            {
              requestFeedKey,
              activeFeedKey:
                activeFeedKeyRef.current,
            }
          );
        
          return;
        }

        if (
          typeof navigator !==
            "undefined" &&
          !navigator.onLine
        ) {
          return;
        }

        if (
          requestId !==
          reelsRequestIdRef.current
        ) {
          return;
        }

        const results =
          data.results ?? data;

        const validReels =
          results.filter(
            (reel: any) =>
              reel?.media_files?.some(
                (media: any) =>
                  media?.file_url
              )
          );

        const shuffled =
          [...validReels].sort(
            () =>
              Math.random() -
              0.5
          );

        reelsCache.current =
          shuffled;

        setReels(shuffled);

        if (
          activeFeedKeyRef.current !==
          requestFeedKey
        ) {
          return;
        }

        await saveReels(
          filter,
          selectedTribe,
          shuffled
        );
      } catch (err) {
        console.error(
          "Failed to fetch reels",
          err
        );
      }
    },
    [
      filter,
      selectedTribe,
      isOnline,
    ]
  );

  const refreshFeed = useCallback(async () => {
    if (refreshingRef.current) {
      return;
    }
  
    if (!isOnline) {
      return;
    }
  
    refreshingRef.current = true;
  
    ++postsRequestIdRef.current;
    ++reelsRequestIdRef.current;
  
    try {
      const timeoutPromise =
        new Promise((_, reject) => {
          setTimeout(() => {
            reject(
              new Error(
                "FEED_REFRESH_TIMEOUT"
              )
            );
          }, REFRESH_TIMEOUT);
        });
  
      await Promise.race([
        apiRequest(
          "api/feed/refresh/",
          {
            method: "POST",
          }
        ),
        timeoutPromise,
      ]);
  
      const requestId =
        ++postsRequestIdRef.current;
  
      let url =
        "api/feed/?page=1";
  
      if (
        filter === "tribes" &&
        selectedTribe
      ) {
        url += `&tribe=${selectedTribe}`;
      }
  
      const data =
        await apiRequest(url);
  
      if (
        requestId !==
        postsRequestIdRef.current
      ) {
        return;
      }
  
      if (
        typeof navigator !== "undefined" &&
        !navigator.onLine
      ) {
        return;
      }
  
      const results =
        data.results ?? [];

      const newItems = results
        .map((item: any) => normalizeFeedItem(item))
        .filter((item: any) => item !== null);
  
      setPosts(newItems);
  
      pagesCache.current = {
        1: newItems,
      };
  
      lastPageRef.current = 1;
  
      setPage(1);
  
      const nextExists =
        Boolean(data.next);
  
      hasMoreRef.current =
        nextExists;
  
      setHasMore(
        nextExists
      );
  
      setReachedLimit(false);
  
      setFeedResponse(data);
  
      hasCacheRef.current = true;
  
      await replaceFeed(
        filter,
        selectedTribe,
        newItems
      );
  
      if (filter === "all") {
        await fetchReels();
      }
  
      setShowConnectionProblem(false);
  
    } catch (err: any) {
      console.error(
        "❌ Feed refresh failed:",
        err
      );
  
      if (
        err?.message ===
        "FEED_REFRESH_TIMEOUT"
      ) {
        setShowConnectionProblem(
          posts.length === 0
        );
      }
  
    } finally {
      refreshingRef.current = false;
  
      setLoading(false);
      setLoadingMore(false);
      setInitialLoad(false);
  
      loadingRef.current = false;
      loadingMoreRef.current = false;
    }
  
  }, [
    isOnline,
    filter,
    selectedTribe,
    starredUsers,
    fetchReels,
    posts.length,
    normalizeFeedItem,
  ]);

  const loadMore =
    useCallback(async () => {
      if (
        loadingRef.current ||
        loadingMoreRef.current ||
        !hasMoreRef.current ||
        reachedLimit
      ) {
        return;
      }

      if (
        page >= MAX_PAGES
      ) {
        setReachedLimit(true);
        return;
      }

      const nextPage =
        page + 1;

      const cached =
        await getFeed(
          filter,
          selectedTribe,
          nextPage
        );

      if (cached.length) {
        pagesCache.current[
          nextPage
        ] = cached;

        hasCacheRef.current =
          true;
        setShowConnectionProblem(false);

        setPosts(prev => {
          const map =
            new Map<string, any>();

          prev.forEach(post => {
            map.set(
              post.reactKey,
              post
            );
          });

          cached.forEach((post: any) => {
            map.set(
              post.reactKey,
              post
            );
          });

          return [...map.values()];
        });

        setPage(nextPage);
      }

      await fetchPosts(
        nextPage,
        false,
        false,
        filter,
        selectedTribe
      );
    }, [
      page,
      filter,
      selectedTribe,
      reachedLimit,
      fetchPosts,
    ]);

  useEffect(() => {
    const target =
      loadMoreRef.current;

    if (!target) return;

    if (!hasMore) return;

    const observer =
      new IntersectionObserver(
        ([entry]) => {
          if (
            entry.isIntersecting &&
            !loading &&
            !loadingMore &&
            hasMore &&
            page < MAX_PAGES
          ) {
            loadMore();
          }
        },
        {
          rootMargin:
            "400px",
          threshold: 0,
        }
      );

    observer.observe(target);

    return () =>
      observer.disconnect();
  }, [
    page,
    hasMore,
    loading,
    loadingMore,
    loadMore,
  ]);

  const incrementPostView =
    useCallback(
      async (postId: number) => {
        const id = Number(postId);
  
        if (!id) return;
  
        let currentCount: number | null =
          null;
  
        setPosts(prev =>
          prev.map(post => {
            if (
              Number(post.id) !== id
            ) {
              return post;
            }
  
            currentCount =
              Number(
                post.views_count ?? 0
              ) + 1;
  
            return {
              ...post,
              views_count:
                currentCount,
            };
          })
        );
  
        if (
          currentCount === null
        ) {
          return;
        }
  
        await updateFeedPost(
          id,
          {
            views_count:
              currentCount,
          }
        );
      },
      []
    );

  useEffect(() => {
    const refresh =
      () => {
        refreshFeed();
      };

    window.addEventListener(
      REFRESH_HOME_EVENT,
      refresh
    );

    return () => {
      window.removeEventListener(
        REFRESH_HOME_EVENT,
        refresh
      );
    };
  }, [refreshFeed]);

  useEffect(() => {
    return () => {
      postsRequestIdRef.current++;
      reelsRequestIdRef.current++;
    };
  }, []);

  return {
    posts,
    setPosts,
    reels,
    setReels,
    setLoading,
    setInitialLoad,
    hasCacheRef,
    loading,
    loadingMore,
    initialLoad,
    page,
    hasMore,
    reachedLimit,
    feedResponse,
    loadMoreRef,
    setStarredUsers,
    starredUsers,
    fetchPosts,
    fetchReels,
    refreshFeed,
    protectedPostIdsRef,
    loadMore,
    incrementPostView,
    resetFeedState,
    updateFeedPost,
    insertFeedPost,
    addFeedPost,
    removePostEverywhere,
    removeFeedPost,
    updateReel,
    showConnectionProblem,
  };
}