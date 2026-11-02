import {
  useState,
  useRef,
  useCallback,
  useEffect,
} from 'react';

import {
  DeviceEventEmitter,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';

import { apiRequest } from '@/utils/api';

import {
  useNetwork,
} from '@/components/networkConnection/NetworkContext';

import {
  REFRESH_HOME_EVENT,
} from '@/lib/authEvents';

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
  removePostFromAllFeedCaches,
} from '@/lib/feedDb';

import {
  emitPostDeleted,
} from '@/lib/postEvents';

import {
  removePostFromState,
} from '@/lib/removePostFromState';

interface UseHomeFeedProps {
  filter: 'all' | 'tribes';
  selectedTribe: number | null;
}

const REFRESH_TIMEOUT = 10000;
const FEED_SLOW_TIMEOUT = 10000;

export function useHomeFeed({
  filter,
  selectedTribe,
}: UseHomeFeedProps) {
  const { isOnline } = useNetwork();

  const [posts, setPosts] =
    useState<any[]>([]);

  const [reels, setReels] =
    useState<any[]>([]);

  const [feedResponse, setFeedResponse] =
    useState<any>(null);

  const protectedPostIdsRef =
    useRef<Set<number>>(new Set());

  const [starredUsers, setStarredUsers] =
    useState<Set<number>>(new Set());

  const [loading, setLoading] =
    useState(true);

  const [loadingMore, setLoadingMore] =
    useState(false);

  const [initialLoad, setInitialLoad] =
    useState(true);

  const [page, setPage] =
    useState(1);

  const [hasMore, setHasMore] =
    useState(true);

  const [reachedLimit, setReachedLimit] =
    useState(false);

  const [showConnectionProblem, setShowConnectionProblem] =
    useState(false);

  const MAX_PAGES = 10;

  const pagesCache =
    useRef<Record<number, any[]>>({});

  const reelsCache =
    useRef<any[]>([]);

  const lastPageRef =
    useRef(1);

  const hasCacheRef =
    useRef(false);

  const loadingRef =
    useRef(false);

  const loadingMoreRef =
    useRef(false);

  const hasMoreRef =
    useRef(true);

  const postsRequestIdRef =
    useRef(0);

  const reelsRequestIdRef =
    useRef(0);

  const refreshingRef =
    useRef(false);

  const slowNetworkTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(
      null
    );

  const loadMoreTriggerRef =
    useRef(false);

  /*
   * Kept for compatibility with code that may
   * still expect loadMoreRef to exist.
   *
   * Unlike the web version, this is not a DOM ref.
   */
  const loadMoreRef =
    useRef<any>(null);

  const activeFeedKeyRef =
    useRef(
      `${filter}:${selectedTribe ?? 'all'}`
    );

  const getFeedKey =
    useCallback(
      (
        feedFilter: 'all' | 'tribes',
        tribe: number | null
      ) =>
        `${feedFilter}:${tribe ?? 'all'}`,
      []
    );

  /*
   * Keep refs synchronized with state.
   */
  useEffect(() => {
    loadingRef.current =
      loading;
  }, [loading]);

  useEffect(() => {
    loadingMoreRef.current =
      loadingMore;
  }, [loadingMore]);

  useEffect(() => {
    hasMoreRef.current =
      hasMore;
  }, [hasMore]);

  useEffect(() => {
    activeFeedKeyRef.current =
      getFeedKey(
        filter,
        selectedTribe
      );
  }, [
    filter,
    selectedTribe,
    getFeedKey,
  ]);

  /*
   * Fetch starred users.
   */
  useEffect(() => {
    let mounted = true;

    const fetchStarredUsers =
      async () => {
        try {
          const res =
            await apiRequest(
              'api/users/starred/'
            );

          if (!mounted) {
            return;
          }

          setStarredUsers(
            new Set(
              res.starred_users ?? []
            )
          );
        } catch (err) {
          console.error(
            'Failed to fetch starred users',
            err
          );
        }
      };

    void fetchStarredUsers();

    return () => {
      mounted = false;
    };
  }, []);

  /*
   * Sync starred state into posts and cache.
   */
  useEffect(() => {
    if (!starredUsers.size) {
      return;
    }

    setPosts(prev =>
      prev.map(post => ({
        ...post,
        is_starred_by_user:
          starredUsers.has(
            post.user?.id
          ),
      }))
    );

    const syncStarred =
      async () => {
        const currentPosts =
          posts;

        await Promise.all(
          currentPosts.map(post =>
            updateFeedPost(
              post.id,
              {
                is_starred_by_user:
                  starredUsers.has(
                    post.user?.id
                  ),
              }
            )
          )
        );
      };

    syncStarred().catch(err =>
      console.error(
        'Failed to sync starred state',
        err
      )
    );
  }, [starredUsers]);

  /*
   * Reset feed state.
   */
  const resetFeedState =
    useCallback(() => {
      /*
       * Invalidate all requests belonging
       * to the previous feed.
       */
      ++postsRequestIdRef.current;
      ++reelsRequestIdRef.current;

      if (
        slowNetworkTimerRef.current
      ) {
        clearTimeout(
          slowNetworkTimerRef.current
        );

        slowNetworkTimerRef.current =
          null;
      }

      pagesCache.current = {};
      reelsCache.current = [];

      lastPageRef.current = 1;

      loadingRef.current = false;
      loadingMoreRef.current = false;
      hasMoreRef.current = true;

      hasCacheRef.current = false;

      loadMoreTriggerRef.current =
        false;

      setPage(1);
      setHasMore(true);
      setReachedLimit(false);

      setLoadingMore(false);
    }, []);

  /*
   * Remove a post everywhere.
   */
  const removePostEverywhere =
    useCallback(
      async (
        postId: number
      ) => {
        const id =
          Number(postId);

        if (!id) {
          return;
        }

        ++postsRequestIdRef.current;

        setPosts(prev =>
          removePostFromState(
            prev,
            id
          )
        );

        await removePostFromAllFeedCaches(
          id
        );

        emitPostDeleted(id);
      },
      []
    );

  /*
   * Fetch posts.
   */
  const fetchPosts =
    useCallback(
      async (
        pageNumber = 1,
        replace = false,
        showSkeleton = true,
        currentFilter = filter,
        currentTribe = selectedTribe,
        isRefreshRequest = false
      ) => {
        /*
         * Do not interrupt an explicit refresh request.
         */
        if (
          refreshingRef.current &&
          !isRefreshRequest
        ) {
          return;
        }

        /*
         * Prevent duplicate pagination.
         */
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
          if (
            pageNumber === 1
          ) {
            if (
              showSkeleton &&
              !hasCacheRef.current
            ) {
              setLoading(true);
            }
          } else {
            setLoadingMore(true);

            loadingMoreRef.current =
              true;
          }

          let url =
            `api/feed/?page=${pageNumber}`;

          if (
            currentFilter ===
              'tribes' &&
            currentTribe
          ) {
            url +=
              `&tribe=${currentTribe}`;
          }

          /*
           * Slow-network indicator.
           */
          if (
            pageNumber === 1 &&
            !hasCacheRef.current
          ) {
            setShowConnectionProblem(
              false
            );

            if (
              slowNetworkTimerRef.current
            ) {
              clearTimeout(
                slowNetworkTimerRef.current
              );
            }

            slowNetworkTimerRef.current =
              setTimeout(() => {
                setShowConnectionProblem(
                  true
                );
              }, FEED_SLOW_TIMEOUT);
          }

          const data =
            await apiRequest(url);

          const responseFeedKey =
            getFeedKey(
              currentFilter,
              currentTribe
            );

          /*
           * Ignore a response for another
           * filter/tribe.
           */
          if (
            activeFeedKeyRef.current !==
            responseFeedKey
          ) {
            console.log(
              '🚫 [FEED] Ignoring stale response',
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

          setShowConnectionProblem(
            false
          );

          console.log(
            '🔥 FEED RESPONSE',
            {
              pageNumber,
              filter:
                currentFilter,
              tribe:
                currentTribe,
              count:
                data.count,
              next:
                data.next,
              previous:
                data.previous,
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

          if (!isOnline) {
            return;
          }

          const results =
            data.results ?? [];

          const newItems =
            results.map(
              (item: any) => {
                const itemData =
                  item?.data ??
                  item;

                const type =
                  item?.type ??
                  'post';

                let reactKey =
                  `post-${itemData.id}`;

                if (
                  type ===
                  'repost'
                ) {
                  reactKey =
                    `repost-${itemData.id}`;
                }

                if (
                  type ===
                  'share'
                ) {
                  reactKey =
                    `share-${itemData.id}`;
                }

                return {
                  ...itemData,
                  reactKey,
                  feed_type:
                    type,
                  is_starred_by_user:
                    starredUsers.has(
                      itemData.user?.id
                    ),
                };
              }
            );

          let itemsToSave =
            newItems;

          /*
           * Preserve protected local posts
           * when replacing page 1.
           */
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
                  post?._local_created ===
                    true &&
                  protectedPostIdsRef.current.has(
                    Number(post.id)
                  )
              );

            const serverItems =
              newItems.filter(
                (post: any) =>
                  !protectedPostIdsRef.current.has(
                    Number(post.id)
                  )
              );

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

          /*
           * Update posts.
           */
          if (
            pageNumber === 1 &&
            replace
          ) {
            setPosts(
              newItems
            );
          } else {
            setPosts(prev => {
              const map =
                new Map<
                  string,
                  any
                >();

              prev.forEach(
                post => {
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
                post => {
                  if (
                    !post?.reactKey
                  ) {
                    return;
                  }

                  const postId =
                    Number(
                      post.id
                    );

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
            });
          }

          /*
           * Save feed cache.
           */
          if (
            activeFeedKeyRef.current ===
            responseFeedKey
          ) {
            void saveFeed(
              currentFilter,
              currentTribe,
              pageNumber,
              itemsToSave
            ).catch(err =>
              console.error(
                '❌ Failed to save feed cache',
                err
              )
            );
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
              '🚫 [FEED] Ignoring stale error/cache',
              {
                responseFeedKey,
                activeFeedKey:
                  activeFeedKeyRef.current,
              }
            );

            return;
          }

          console.error(
            '❌ Failed to fetch feed',
            err
          );

          /*
           * Try local cache if network request fails.
           */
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

              setPosts(prev => {
                const map =
                  new Map<
                    string,
                    any
                  >();

                prev.forEach(
                  post => {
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
                      Number(
                        post.id
                      );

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
              });
            }
          } catch (
            cacheError
          ) {
            console.error(
              '❌ Failed to load feed cache',
              cacheError
            );
          }

          if (
            !hasCacheRef.current
          ) {
            DeviceEventEmitter.emit(
              'network-error'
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
        isOnline,
        getFeedKey,
      ]
    );

  /*
   * Add a locally-created post.
   */
  const addFeedPost =
    useCallback(
      async (
        post: any
      ) => {
        const normalizedPost = {
          ...post,

          reactKey:
            post.reactKey ??
            `post-${post.id}`,

          feed_type:
            post.feed_type ??
            'post',

          is_starred_by_user:
            starredUsers.has(
              post.user?.id
            ),

          _local_created:
            true,
        };

        const postId =
          Number(
            normalizedPost.id
          );

        if (postId) {
          protectedPostIdsRef.current.add(
            postId
          );
        }

        setPosts(prev => {
          const exists =
            prev.some(
              item =>
                Number(
                  item.id
                ) === postId
            );

          if (exists) {
            return prev;
          }

          return [
            normalizedPost,
            ...prev,
          ];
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

  /*
   * Fetch reels.
   */
  const fetchReels =
    useCallback(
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
            'api/post/reels/?';

          if (
            filter ===
              'tribes' &&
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
              '🚫 [REELS] Ignoring stale response',
              {
                requestFeedKey,
                activeFeedKey:
                  activeFeedKeyRef.current,
              }
            );

            return;
          }

          if (
            requestId !==
            reelsRequestIdRef.current
          ) {
            return;
          }

          if (!isOnline) {
            return;
          }

          const results =
            data.results ??
            data;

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

          setReels(
            shuffled
          );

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
            'Failed to fetch reels',
            err
          );
        }
      },
      [
        filter,
        selectedTribe,
        isOnline,
        getFeedKey,
      ]
    );

  /*
   * Refresh feed.
   */
  const refreshFeed =
    useCallback(
      async () => {
        if (
          refreshingRef.current
        ) {
          return;
        }

        if (!isOnline) {
          return;
        }

        refreshingRef.current =
          true;

        ++postsRequestIdRef.current;
        ++reelsRequestIdRef.current;

        try {
          const timeoutPromise =
            new Promise(
              (_, reject) => {
                setTimeout(() => {
                  reject(
                    new Error(
                      'FEED_REFRESH_TIMEOUT'
                    )
                  );
                }, REFRESH_TIMEOUT);
              }
            );

          await Promise.race([
            apiRequest(
              'api/feed/refresh/',
              {
                method: 'POST',
              }
            ),
            timeoutPromise,
          ]);

          const requestId =
            ++postsRequestIdRef.current;

          let url =
            'api/feed/?page=1';

          if (
            filter ===
              'tribes' &&
            selectedTribe
          ) {
            url +=
              `&tribe=${selectedTribe}`;
          }

          const data =
            await apiRequest(url);

          if (
            requestId !==
            postsRequestIdRef.current
          ) {
            return;
          }

          if (!isOnline) {
            return;
          }

          const results =
            data.results ?? [];

          const newItems =
            results.map(
              (item: any) => {
                const itemData =
                  item?.data ??
                  item;

                const type =
                  item?.type ??
                  'post';

                let reactKey =
                  `post-${itemData.id}`;

                if (
                  type ===
                  'repost'
                ) {
                  reactKey =
                    `repost-${itemData.id}`;
                }

                if (
                  type ===
                  'share'
                ) {
                  reactKey =
                    `share-${itemData.id}`;
                }

                return {
                  ...itemData,

                  reactKey,

                  feed_type:
                    type,

                  is_starred_by_user:
                    starredUsers.has(
                      itemData.user?.id
                    ),
                };
              }
            );

          setPosts(
            newItems
          );

          pagesCache.current = {
            1: newItems,
          };

          lastPageRef.current =
            1;

          setPage(1);

          const nextExists =
            Boolean(data.next);

          hasMoreRef.current =
            nextExists;

          setHasMore(
            nextExists
          );

          setReachedLimit(
            false
          );

          setFeedResponse(
            data
          );

          hasCacheRef.current =
            true;

          await replaceFeed(
            filter,
            selectedTribe,
            newItems
          );

          if (
            filter === 'all'
          ) {
            await fetchReels();
          }

          setShowConnectionProblem(
            false
          );
        } catch (err: any) {
          console.error(
            '❌ Feed refresh failed:',
            err
          );

          if (
            err?.message ===
            'FEED_REFRESH_TIMEOUT'
          ) {
            setShowConnectionProblem(
              posts.length === 0
            );
          }

          DeviceEventEmitter.emit(
            'network-error'
          );
        } finally {
          refreshingRef.current =
            false;

          setLoading(false);
          setLoadingMore(false);
          setInitialLoad(false);

          loadingRef.current =
            false;

          loadingMoreRef.current =
            false;
        }
      },
      [
        isOnline,
        filter,
        selectedTribe,
        starredUsers,
        fetchReels,
        posts.length,
      ]
    );

  /*
   * Keep loadMore as the primary pagination function.
   *
   * This can be passed directly to:
   *
   * onEndReached={loadMore}
   */
  const loadMore =
    useCallback(
      async () => {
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
          setReachedLimit(
            true
          );

          return;
        }

        const nextPage =
          page + 1;

        /*
         * First restore cached next page.
         */
        const cached =
          await getFeed(
            filter,
            selectedTribe,
            nextPage
          );

        if (
          cached.length
        ) {
          pagesCache.current[
            nextPage
          ] = cached;

          hasCacheRef.current =
            true;

          setShowConnectionProblem(
            false
          );

          setPosts(prev => {
            const map =
              new Map<
                string,
                any
              >();

            prev.forEach(
              post => {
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
                  post?.reactKey
                ) {
                  map.set(
                    post.reactKey,
                    post
                  );
                }
              }
            );

            return [
              ...map.values(),
            ];
          });

          setPage(
            nextPage
          );
        }

        await fetchPosts(
          nextPage,
          false,
          false,
          filter,
          selectedTribe
        );
      },
      [
        page,
        filter,
        selectedTribe,
        reachedLimit,
        fetchPosts,
      ]
    );

  /*
   * Native infinite-scroll handler.
   *
   * Use with FlatList or ScrollView:
   *
   * onScroll={handleLoadMoreScroll}
   * scrollEventThrottle={16}
   *
   * It starts loading approximately 400px
   * before the bottom.
   */
  const handleLoadMoreScroll =
    useCallback(
      (
        event: NativeSyntheticEvent<NativeScrollEvent>
      ) => {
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
          setReachedLimit(
            true
          );

          return;
        }

        const {
          contentOffset,
          layoutMeasurement,
          contentSize,
        } =
          event.nativeEvent;

        const distanceFromBottom =
          contentSize.height -
          (
            contentOffset.y +
            layoutMeasurement.height
          );

        if (
          distanceFromBottom > 400
        ) {
          return;
        }

        /*
         * Prevent multiple onScroll events
         * from triggering loadMore simultaneously.
         */
        if (
          loadMoreTriggerRef.current
        ) {
          return;
        }

        loadMoreTriggerRef.current =
          true;

        void loadMore()
          .finally(() => {
            loadMoreTriggerRef.current =
              false;
          });
      },
      [
        page,
        reachedLimit,
        loadMore,
      ]
    );

  /*
   * Increment post view count.
   */
  const incrementPostView =
    useCallback(
      async (
        postId: number
      ) => {
        const id =
          Number(postId);

        if (!id) {
          return;
        }

        let currentCount:
          number | null = null;

        setPosts(prev =>
          prev.map(post => {
            if (
              Number(post.id) !==
              id
            ) {
              return post;
            }

            currentCount =
              Number(
                post.views_count ??
                  0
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

  /*
   * Refresh event.
   *
   * Native replacement for:
   * window.addEventListener(...)
   */
  useEffect(() => {
    const refresh =
      () => {
        void refreshFeed();
      };

    const subscription =
      DeviceEventEmitter.addListener(
        REFRESH_HOME_EVENT,
        refresh
      );

    return () => {
      subscription.remove();
    };
  }, [refreshFeed]);

  /*
   * Invalidate requests on unmount.
   */
  useEffect(() => {
    return () => {
      ++postsRequestIdRef.current;
      ++reelsRequestIdRef.current;

      if (
        slowNetworkTimerRef.current
      ) {
        clearTimeout(
          slowNetworkTimerRef.current
        );

        slowNetworkTimerRef.current =
          null;
      }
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

    /*
     * Kept for compatibility.
     * This is no longer a DOM element ref.
     */
    loadMoreRef,

    setStarredUsers,
    starredUsers,

    fetchPosts,
    fetchReels,
    refreshFeed,

    protectedPostIdsRef,

    /*
     * Keep the original loadMore API.
     */
    loadMore,

    /*
     * Native replacement for the old
     * IntersectionObserver trigger.
     */
    handleLoadMoreScroll,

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