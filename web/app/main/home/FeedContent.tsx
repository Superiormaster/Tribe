'use client';
import { useState, useRef, useEffect, useContext } from 'react';
import { useNavigation } from "@/utils/useNavigation"
import PostCard from '@/components/PostCard';
import ShareCard from '@/components/share/SharePostCard';
import FeedAdCard, {
  type CampaignAd,
} from "@/components/advertising/FeedAdCard";
import ExploreCommunities from '@/components/ExploreCommunities';
import { Plus } from 'lucide-react'
import ReelCard from '@/components/ReelCard';
import RepostCard from '@/components/repost/RepostCard';
import LoadingScreen from '@/components/LoadingScreen';
import { useFeedSocket } from '@/lib/useFeedSocket';
import Skeleton from '@/components/Skeleton';
import {
  useHomeFeedContext,
} from "@/components/homePage/HomeFeedProvider";
import {
  POST_DELETED_EVENT,
  REPOST_DELETED_EVENT,
  SHARE_DELETED_EVENT,
  emitRepostDeleted,
  POST_CREATED_EVENT,
} from "@/lib/postEvents";
import {
  removePostFromState,
} from "@/lib/removePostFromState";
import useImagePreloader from "@/hooks/homePage/useImagePreloader";
import { useSuggestedCommunities } from "@/hooks/homePage/useSuggestedCommunities";
import { useTribes } from "@/hooks/homePage/useTribes";
import { useHomeFeed } from "@/hooks/homePage/useHomeFeed";
import { useReconnect } from "@/hooks/homePage/useReconnect";
import { useHomeInitialization } from "@/hooks/homePage/useHomeInitialization";
import { RefreshCw } from 'lucide-react';
import { UserContext } from "@/components/UserContext";
import { useNetwork } from "@/components/networkConnection/NetworkContext";
import { apiRequest } from '@/utils/api';
import { deletePostEverywhere } from '@/utils/deletePost';
import { useIsInstalled } from "@/hooks/useIsInstalled";
import toast from 'react-hot-toast';
import AppLink from '@/components/AppLink';
import { REFRESH_HOME_EVENT } from "@/lib/authEvents";
import { saveReels, saveFeed, getFeed, getReels, clearFeed, clearReels } from "@/lib/feedDb";

interface MediaFile {
  thumbnail_url?: string;
  file_url?: string;
  thumbnail?: string;
}

export default function HomePage() {
  const {
    user,
    loadingUser,
    mutedUserIds,
    blockedUserIds,
  } = useContext(UserContext)!;
  const { replace, push } = useNavigation();
  const installed = useIsInstalled();
  const {
    isOnline,
    reconnecting,
    finishReconnect,
  } = useNetwork();
  const [refreshingFeed, setRefreshingFeed] =
    useState(false);
  const refreshClickRef = useRef(false);
  
  const {
    filter,
    setFilter,
  
    tribes,
    selectedTribe,
    setSelectedTribe,
  
    showAllTribes,
    setShowAllTribes,
    visibleTribes,
    currentTribe,
    loadingTribes,
  
    feed,
    cacheReady,
  } = useHomeFeedContext();
  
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
  
  const handleRemoveCampaignAd = (campaignId: number) => {
    setPosts((previous: any[]) =>
      previous.filter(
        (item: any) =>
          !(
            isCampaignAd(item) &&
            Number(item.campaign_id) === Number(campaignId)
          )
      )
    );
  };
  
  const {
    suggestedCommunities,
    loadingSuggested,
    fetchSuggested,
  } = useSuggestedCommunities(filter);
  
  const {
    posts,
    setPosts,
    reels,
    loading,
    loadingMore,
    initialLoad,
    hasMore,
    page,
    setReels,
    setLoading,
    setInitialLoad,
    hasCacheRef,
    fetchPosts,
    fetchReels,
    resetFeedState,
    reachedLimit,
    feedResponse,
    loadMoreRef,
    showConnectionProblem,
  
    setStarredUsers,
    starredUsers,
    protectedPostIdsRef,
  
    refreshFeed,
    loadMore,
    removePostEverywhere,
    incrementPostView,
    updateFeedPost,
    insertFeedPost,
    addFeedPost,
    removeFeedPost,
    updateReel,
  } = feed;
  
  const handleFeedPostStats = (
    postId: number,
    data: any
  ) => {
    const id = Number(postId);
  
    if (!id) return;
  
    setPosts(prev =>
      prev.map((item: any) => {
    
        if (
          Number(item.id) === id
        ) {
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
  
        // ==========================
        // REPOST / SHARE
        // ==========================
  
        if (
          item.type === "repost" ||
          item.feed_type === "repost" ||
          item.type === "share" ||
          item.feed_type === "share"
        ) {
          const originalPostId =
            Number(
              item?.post?.id ??
              item?.data?.post?.id ??
              item?.post_id ??
              item?.original_post_id
            );
  
          if (
            originalPostId === id
          ) {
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
          likes_count:
            data.likes_count,
        }),
  
        ...(data.comments_count !== undefined && {
          comments_count:
            data.comments_count,
        }),
  
        ...(data.shares_count !== undefined && {
          shares_count:
            data.shares_count,
        }),
  
        ...(data.views_count !== undefined && {
          views_count:
            data.views_count,
        }),
      }
    ).catch(err => {
      console.error(
        "❌ Failed to persist feed stats",
        {
          postId: id,
          error: err,
        }
      );
    });
  };

  useFeedSocket({
    type: 'global',
  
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
          comments_count:
            data.comments_count,
        }
      );
    },
  
    onCommentDeleted: (data) => {
      handleFeedPostStats(
        data.post_id,
        {
          comments_count:
            data.comments_count,
        }
      );
    },
  
    onCommentUpdated: () => {},
  });
  
  const visiblePosts = posts.filter((post: any) => {
    // Ordinary Superior Ads are not user posts.
    // Keep them out of normal post-author filtering.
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
  
    if (!userId) return true;
  
    if (mutedUserIds.has(userId)) {
      return false;
    }
  
    if (blockedUserIds.has(userId)) {
      return false;
    }
  
    return true;
  });
  
  useImagePreloader({
    posts,
    reels,
  });
  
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
      } catch (err) {
        console.error(err);
      }
    };
  
    check();
  }, [loadingUser, user]);
  
  useEffect(() => {

    const handlePostDeleted = (event: Event) => {
      const customEvent =
        event as CustomEvent<{
          postId: number;
        }>;
  
      const deletedPostId =
        Number(customEvent.detail?.postId);
  
      if (!deletedPostId) return;
  
      setPosts(prev =>
        removePostFromState(
          prev,
          deletedPostId
        )
      );
  
      setReels(prev =>
        prev.filter(
          (reel: any) =>
            Number(reel?.id) !== deletedPostId
        )
      );
    };
  
  
    const handleRepostDeleted = (event: Event) => {
      const customEvent =
        event as CustomEvent<{
          repostId: number;
        }>;
  
      const repostId =
        Number(
          customEvent.detail?.repostId
        );
  
      if (!repostId) return;
  
      setPosts(prev =>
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
    };
  
  
    const handleShareDeleted = (event: Event) => {
      const customEvent =
        event as CustomEvent<{
          shareId: number;
        }>;
  
      const shareId =
        Number(
          customEvent.detail?.shareId
        );
  
      if (!shareId) return;
  
      setPosts(prev =>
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
    };
  
  
    window.addEventListener(
      POST_DELETED_EVENT,
      handlePostDeleted
    );
  
    window.addEventListener(
      REPOST_DELETED_EVENT,
      handleRepostDeleted
    );
  
    window.addEventListener(
      SHARE_DELETED_EVENT,
      handleShareDeleted
    );
  
  
    return () => {
  
      window.removeEventListener(
        POST_DELETED_EVENT,
        handlePostDeleted
      );
  
      window.removeEventListener(
        REPOST_DELETED_EVENT,
        handleRepostDeleted
      );
  
      window.removeEventListener(
        SHARE_DELETED_EVENT,
        handleShareDeleted
      );
  
    };
  
  }, [setPosts, setReels]);
  
  useEffect(() => {
    const handlePostCreated = (
      event: Event
    ) => {
      const customEvent =
        event as CustomEvent<{
          post: any;
        }>;
  
      const post =
        customEvent.detail?.post;
  
      if (!post?.id) return;
  
      console.log(
        "🔥 [HOME][POST CREATED EVENT]",
        {
          postId: post.id,
          communityId:
            post.community_id,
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
    };
  
    window.addEventListener(
      POST_CREATED_EVENT,
      handlePostCreated
    );
  
    return () => {
      window.removeEventListener(
        POST_CREATED_EVENT,
        handlePostCreated
      );
    };
  }, [
    addFeedPost,
    filter,
    selectedTribe,
  ]);

  const handlePostAction = async (
    action: string,
    postId: number
  ) => {
  
    switch (action) {
  
      // EDIT POST
      case 'edit':
        replace(
          `/main/create-post?edit=true&postId=${postId}`
        );
        break;
  
      // DELETE POST
      case "delete":

        try {
      
          await deletePostEverywhere(
            postId,
            "post"
          );
    
          await removePostEverywhere(postId);
      
          setPosts(prev =>
            prev.filter((post: any) => {
      
              if (
                Number(post.id) === Number(postId)
              ) {
                return false;
              }
      
              if (
                post.type === "repost" ||
                post.feed_type === "repost"
              ) {
                const originalId =
                  Number(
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
      
          toast.success("Post deleted");
      
        } catch (err) {
      
          console.error(err);
          toast.error("Failed to delete post");
      
        }
      
        break;
  
      case "delete_repost":
        try {
          await deletePostEverywhere(
            postId,
            "repost"
          );
      
          setPosts(prev =>
            prev.filter(
              (post: any) =>
                Number(post.id) !== Number(postId)
            )
          );
      
          toast.success("Repost deleted");
      
        } catch (err) {
          console.error(err);
          toast.error("Failed to delete repost");
        }
      
        break;
  
      case "delete_share":
        try {
          await deletePostEverywhere(
            postId,
            "share"
          );
      
          setPosts(prev =>
            prev.filter(
              (post: any) => {
                const isShare =
                  post.type === "share" ||
                  post.feed_type === "share";
      
                if (!isShare) {
                  return true;
                }
      
                return Number(post.id) !== Number(postId);
              }
            )
          );
      
          toast.success("Share deleted");
      
        } catch (err) {
          console.error(err);
          toast.error("Failed to delete share");
        }
      
        break;
  
      // NORMAL REPOST
      case 'repost_normal':
  
        try {
  
          const repost = await apiRequest(
            `api/post/${postId}/repost/`,
            {
              method: 'POST',
              data: {
                type: 'normal',
              },
            }
          );
          toast.success("reposted");
          await updateFeedPost?.(postId, {
            has_reposted: true,
          });

          await addFeedPost(repost);
  
        } catch (err) {
  
          console.error(err);
        }
  
        break;
  
      // QUOTE REPOST
      case 'repost_quote':

        replace(`/main/repost/${postId}`);
  
        break;
  
      default:
        break;
    }
  };
  
  const hasVisibleFeed = visiblePosts.length > 0;

  const showLoading =
    cacheReady &&
    initialLoad &&
    loading &&
    isOnline &&
    !hasVisibleFeed &&
    !showConnectionProblem;

  return (
    <div className="mt-32 mb-14 overflow-x-hidden w-full space-y-4">

      {/* Fixed Feed Controls */}
      <div className="fixed top-[5.5rem] left-0 right-0 z-40 flex justify-center px-4">
        <div className="flex items-center gap-1 p-1 rounded-full bg-white/95 dark:bg-gray-900/95 shadow-md border border-gray-200 dark:border-gray-800 backdrop-blur-sm">
      
          {/* ALL POSTS */}
          <button
            onClick={() => setFilter("all")}
            className={`px-4 py-2 rounded-full font-medium text-sm transition ${
              filter === "all"
                ? "bg-indigo-600 text-white"
                : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
          >
            All Posts
          </button>
      
          {/* TRIBES */}
          <button
            onClick={() => setFilter("tribes")}
            className={`px-4 py-2 rounded-full font-medium text-sm transition ${
              filter === "tribes"
                ? "bg-indigo-600 text-white"
                : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
          >
            Tribes
          </button>
      
          {/* REFRESH */}
          <button
            onClick={() => {
              if (refreshClickRef.current) return;
          
              if (!isOnline) {
                toast.error("You're offline. Refresh is unavailable.");
                return;
              }
          
              refreshClickRef.current = true;
              setRefreshingFeed(true);
          
              void refreshFeed().finally(() => {
                refreshClickRef.current = false;
                setRefreshingFeed(false);
              });
            }}
            disabled={refreshingFeed}
            aria-label="Refresh feed"
            title={
              isOnline
                ? "Refresh feed"
                : "You're offline"
            }
            className={`w-9 h-9 flex items-center justify-center rounded-full transition ${
              refreshingFeed
                ? "text-gray-400 cursor-not-allowed"
                : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
          >
            <RefreshCw
              size={18}
              className={
                refreshingFeed
                  ? "animate-spin"
                  : ""
              }
            />
          </button>
      
        </div>
      </div>

      {/* Tribes Selector */}
      {filter === 'tribes' && tribes.length > 0 && (
        <div className="px-4 mb-4 space-y-3">
      
          {/* CHIPS */}
          <div className="flex gap-2 flex-wrap">
      
            {visibleTribes.map((tribe: any) => (
              <button
                key={tribe.id}
                onClick={() => setSelectedTribe(tribe.id)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                  selectedTribe === tribe.id
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-white"
                }`}
              >
                {tribe.name}
              </button>
            ))}
      
            {/* MORE / LESS BUTTON */}
            {tribes.length > 3 && (
              <button
                onClick={() => setShowAllTribes(prev => !prev)}
                className="px-3 py-1 rounded-full bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-white text-sm"
              >
                {showAllTribes ? "Less" : `+${tribes.length - 3} More`}
              </button>
            )}
      
          </div>
      
          {/* DISCOVER BUTTON (ALWAYS BELOW) */}
          <button
            onClick={() => {
              if (selectedTribe)
                push(`/main/tribe/${selectedTribe}`);
            }}
            className="w-full px-3 py-2 rounded-xl font-medium bg-green-500 text-white"
          >
            Discover Communities
          </button>
      
        </div>
      )}
  
      {filter === "all" && suggestedCommunities.length > 0 && (
          <ExploreCommunities
              communities={suggestedCommunities}
          />
      )}

      {/* Posts Feed */}
      {!cacheReady ? null : (
        <>
          {showLoading ? (
            <>
              <Skeleton />
              <Skeleton />
              <Skeleton />
            </>
          ) : showConnectionProblem && !hasVisibleFeed ? (
            <FeedConnectionCard
              onReload={() => {
                window.location.reload();
              }}
            />
          ) : (
            <>
              {!isOnline && hasVisibleFeed && (
                <div className="mx-3 mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 dark:border-amber-800 dark:bg-amber-950">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">📡</span>
          
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      You're offline. Showing saved posts from your last visit.
                    </p>
                  </div>
                </div>
              )}
          
              {hasVisibleFeed ? (
                <>
    
                  {visiblePosts.map((post: any, index: number) => {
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
  
                    if (post.content_type === "short_video") return null;
            
                    return (
                      <div key={getFeedItemKey(post)}>
                        {/* REPOST */}
                        {post.feed_type === "share" ||
                          post.type === "share" ? (
                          
                            <ShareCard
                              share={post}
                              currentUser={user}
                              starredUserIds={starredUsers}
                            />
          
                          ) : post.feed_type === "repost" ||
                            post.type === "repost" ? (
                          
                            <RepostCard
                              repost={post}
                              currentUser={user}
                              handlePostAction={handlePostAction}
                              starredUserIds={starredUsers}
                            />
          
                        ) : (
                        
                          <PostCard
                            post={post}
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
                            Number(post.user?.id) === Number(user?.id)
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
          
                        {/* 🔥 Inject reels after 3rd post */}
                        {filter === 'all' &&
                         reels.length > 0 &&
                         (index + 1) % 5 === 0 && (() => {
                        
                           const reelIndex =
                             Math.floor((index + 1) / 5) - 1;
                        
                           const reel =
                             reels[reelIndex % reels.length];
                        
                           if (!reel) return null;
                        
                           return (
                             <ReelCard
                               post={reel}
                               updateReel={updateReel}
                               showEntertainment
                             />
                           );
                        
                         })()}
                      </div>
                    )
                  })}
                </>
              ) : !isOnline ? (
                !initialLoad ? (
                  <NoInternetCard />
                ) : null
              ) : (
                <div className="text-center text-gray-500 dark:text-gray-400 mt-10">
                  No posts yet.
                </div>
              )}
            </>
          )}
        </>
      )}

      <div ref={loadMoreRef} className="h-1" />

      {isOnline &&
       !reconnecting &&
       !refreshingFeed &&
       hasMore &&
       !reachedLimit && 
       posts.length > 0 && (
        <div className="flex justify-center py-6">
          <button
            onClick={loadMore}
            disabled={loadingMore}
            className="px-6 py-3 rounded-xl bg-indigo-600 text-white"
          >
            {loadingMore ? "Loading..." : "Load More"}
          </button>
        </div>
      )}
  
      {isOnline &&
       !reconnecting &&
       !refreshingFeed &&
       (!hasMore || reachedLimit) && (
        <div className="flex flex-col items-center gap-3 py-8">
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            {reachedLimit
              ? "Refresh to discover more posts"
              : "You've reached the end of the feed"}
          </p>
      
          <button
            onClick={refreshFeed}
            className="px-6 py-3 rounded-xl bg-green-600 text-white"
          >
            Refresh Feed
          </button>
        </div>
      )}

      <AppLink
        href={"/main/create-post?mode=post"
        }
        prefetch={false}
        className={`fixed flex items-center justify-center right-6 w-10 h-10 bg-indigo-600 text-white rounded-full shadow-lg text-2xl ${
        installed
          ? "bottom-[calc(env(safe-area-inset-bottom)+7rem)]"
          : "bottom-32"}`}
      >
        <Plus />
      </AppLink>
    </div>
  );
}

function NoInternetCard() {
  return (
    <div className="mx-3 mt-4 rounded-2xl border border-red-300 bg-red-50 dark:bg-red-950 dark:border-red-800 p-6 text-center">
      <div className="text-4xl mb-3">
        📡
      </div>

      <h3 className="font-semibold text-gray-700 dark:text-gray-200 text-lg">
        No Internet Connection
      </h3>

      <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
        Please check your internet and
        try again.
      </p>
    </div>
  );
}

function FeedConnectionCard({
  onReload,
}: {
  onReload: () => void;
}) {
  return (
    <div className="mx-3 my-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center dark:border-amber-800 dark:bg-amber-950">
      <div className="text-3xl mb-2">
        📡
      </div>

      <h3 className="font-semibold text-gray-800 dark:text-gray-100">
        Connection is taking too long
      </h3>

      <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
        We couldn't load the latest posts.
        Your saved feed is still available.
      </p>

      <button
        onClick={onReload}
        className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white"
      >
        Reload App
      </button>
    </div>
  );
}