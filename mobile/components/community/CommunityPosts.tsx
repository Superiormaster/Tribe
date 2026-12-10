import React, { useMemo } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { Users } from "lucide-react-native";

import PostCard from "@/components/PostCard";
import ReelCard from "@/components/ReelCard";
import Skeleton from "@/components/Skeleton";
import RepostCard from "@/components/repost/RepostCard";
import ShareCard from "@/components/share/SharePostCard";
import AppLink from "@/components/AppLink";

type Props = {
  posts: any[];
  loading: boolean;
  currentUser: any;

  canDelete: boolean;
  canRepost: boolean;
  canManage: boolean;
  visiblePostIds: Set<number>;
  onPostLayout: (
    postId: number,
    y: number,
    height: number
  ) => void;
  onContainerLayout: (y: number) => void;

  onToggleCommunityPin: (postId: number) => void | Promise<void>;
  handleJoinCommunity: (id: number) => void | Promise<void>;
  handlePostAction: (
    action: string,
    postId: number
  ) => void | Promise<void>;

  showRefresh: boolean;
  hasMore: boolean;
  starredUserIds: Set<number>;
  setStarredUsers: React.Dispatch<
    React.SetStateAction<Set<number>>
  >;
  loadMore: () => void;
  refreshFeed: () => void;
  suggestedCommunities: any[];
  showSuggestions: boolean;
};

export default function CommunityPosts({
  posts,
  loading,
  currentUser,
  onToggleCommunityPin,
  handleJoinCommunity,
  canManage = false,
  handlePostAction,
  starredUserIds,
  setStarredUsers,
  showRefresh = false,
  loadMore,
  hasMore,
  refreshFeed,
  showSuggestions,
  suggestedCommunities,
  visiblePostIds,
  onPostLayout,
  onContainerLayout,
}: Props) {
  const suggestionsPerBlock = 3;

  const orderedPosts = useMemo(() => {
    const validPosts = (posts ?? []).filter(
      (post: any) =>
        post &&
        post.id != null &&
        typeof post === "object"
    );
  
    // Remove duplicate records while preserving
    // the first occurrence of each post.
    const uniquePosts = Array.from(
      new Map(
        validPosts.map((post: any) => [
          `${post.type || "post"}-${post.id}`,
          post,
        ])
      ).values()
    );
  
    return uniquePosts.sort((a: any, b: any) => {
      const aPinned = a.community_pinned === true;
      const bPinned = b.community_pinned === true;
  
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
  
      if (aPinned && bPinned) {
        return (
          (a.community_pin_order || 0) -
          (b.community_pin_order || 0)
        );
      }
  
      const aTime = a.created_at
        ? new Date(a.created_at).getTime()
        : 0;
  
      const bTime = b.created_at
        ? new Date(b.created_at).getTime()
        : 0;
  
      return bTime - aTime;
    });
  }, [posts]);

  return (
    <View
      onLayout={(event) =>
        onContainerLayout(event.nativeEvent.layout.y)
      }
    >
      {orderedPosts.map((item: any, index: number) => (
        <View
          key={`${item.type || "post"}-${item.id}`}
          onLayout={(event) => {
            // Only normal posts participate in this tracker.
            if (
              item.type !== "post" ||
              item.content_type === "short_video"
            ) {
              return;
            }
        
            const { y, height } = event.nativeEvent.layout;
        
            onPostLayout(Number(item.id), y, height);
          }}
        >
          {item.type === "repost" ? (
            <RepostCard
              repost={item}
              handlePostAction={handlePostAction}
              starredUserIds={starredUserIds}
              canModerateReposts={canManage}
              currentUser={currentUser}
            />
          ) : item.type === "share" ? (
            <ShareCard
              share={item}
              currentUser={currentUser}
              handlePostAction={handlePostAction}
              starredUserIds={starredUserIds}
            />
          ) : item.content_type === "short_video" ? (
            <ReelCard post={item} />
          ) : item.user?.id != null ? (
            <PostCard
              post={item}
              isVisible={visiblePostIds.has(Number(item.id))}
              hideCommunityName
              canPin={canManage}
              onToggleCommunityPin={onToggleCommunityPin}
              showManageButtons={true}
              canDelete={canManage}
              canEdit={
                canManage || item.user.id === currentUser?.id
              }
              starredUserIds={starredUserIds}
              setStarredUsers={setStarredUsers}
              canRepost={!item.community_pinned}
              handlePostAction={handlePostAction}
            />
          ) : null}

          {index % 4 === 3 &&
            showSuggestions &&
            (() => {
              const blockIndex = Math.floor(index / 4);

              const communitiesToShow =
                suggestedCommunities?.slice(
                  blockIndex * suggestionsPerBlock,
                  (blockIndex + 1) * suggestionsPerBlock
                );

              if (!communitiesToShow?.length) return null;

              return (
                <View className="mt-5 w-full overflow-hidden rounded-xl border border-indigo-600 bg-gray-200 p-3 dark:border-white dark:bg-gray-700">
                  <Text className="font-semibold text-gray-700 dark:text-gray-200">
                    🔥 Suggested Communities
                  </Text>

                  <View className="mt-3 gap-3">
                    {communitiesToShow.map((community) => (
                      <View
                        key={community.id}
                        className="flex-row items-center gap-3 p-3"
                      >
                        {/* COMMUNITY AVATAR */}
                        <Image
                          source={{
                            uri:
                              community.cover_image ||
                              "https://tribe-app.app/default-cover.jpg",
                          }}
                          className="h-16 w-16 shrink-0 rounded-full border border-indigo-700 dark:border-gray-100"
                        />

                        {/* RIGHT SIDE */}
                        <View className="min-w-0 flex-1">
                          <AppLink
                            href={`/main/community/${community.id}`}
                            prefetch={false}
                          >
                            <Text
                              numberOfLines={1}
                              className="font-semibold text-gray-700 dark:text-white"
                            >
                              {community.name}
                            </Text>
                          </AppLink>

                          <View className="mt-1 flex-row items-center gap-1">
                            <Users
                              size={12}
                              color="#6b7280"
                            />

                            <Text className="text-xs text-gray-500 dark:text-gray-300">
                              {community.members_count ?? 0} members
                            </Text>
                          </View>

                          <Pressable
                            onPress={() =>
                              handleJoinCommunity?.(community.id)
                            }
                            disabled={
                              community.joined ||
                              community.requested ||
                              community.invited
                            }
                            className={`mt-2 self-start rounded-full px-3 py-1 ${
                              community.joined
                                ? "bg-green-300 dark:bg-green-700"
                                : community.requested
                                ? "bg-yellow-300 dark:bg-yellow-700"
                                : community.invited
                                ? "bg-purple-300 dark:bg-purple-700"
                                : "bg-blue-100 dark:bg-blue-700"
                            }`}
                          >
                            <Text
                              className={`text-xs font-medium ${
                                community.joined ||
                                community.requested ||
                                community.invited
                                  ? "text-black dark:text-white"
                                  : "text-black dark:text-white"
                              }`}
                            >
                              {community.joined
                                ? "Joined"
                                : community.requested
                                ? "Requested"
                                : community.invited
                                ? "Already Invited"
                                : community.join_approval_required
                                ? "Request to Join"
                                : "Join"}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              );
            })()}
        </View>
      ))}

      {loading && <Skeleton />}

      {!showRefresh && hasMore ? (
        <Pressable
          onPress={loadMore}
          className="mt-5 w-full rounded-xl bg-gray-200 p-3 dark:bg-gray-800"
        >
          <Text className="text-center font-medium text-gray-800 dark:text-white">
            Load More
          </Text>
        </Pressable>
      ) : (
        <Pressable
          onPress={refreshFeed}
          className="mt-5 w-full rounded-xl bg-indigo-400 p-3 dark:bg-indigo-600"
        >
          <Text className="text-center font-medium text-gray-100 dark:text-white">
            Refresh Feed
          </Text>

          <Text className="mt-1 text-center text-sm text-gray-100 dark:text-white">
            See more Community Posts.
          </Text>
        </Pressable>
      )}

      {!hasMore && !showRefresh && (
        <View className="py-4">
          <Text className="text-center text-gray-500">
            No more posts
          </Text>
        </View>
      )}
    </View>
  );
}