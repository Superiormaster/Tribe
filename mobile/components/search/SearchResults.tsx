import React from "react";
import { Image, Pressable, Text, View } from "react-native";

import AppLink from "@/components/AppLink";
import SearchSkeleton from "./SearchSkeleton";
import ReelCard from "@/components/ReelCard";
import PostCard from "@/components/PostCard";
import RepostCard from "@/components/repost/RepostCard";
import ShareCard from "@/components/share/SharePostCard";

type Props = {
  query: string;
  results: any;
  currentUser: any;
  loading: boolean;
  activeTab: string;
  setActiveTab: (v: string) => void;
};

export default function SearchResults({
  query,
  results,
  loading,
  activeTab,
  setActiveTab,
  currentUser,
}: Props) {
  if (!query) return null;

  if (loading) {
    return <SearchSkeleton />;
  }

  const visibleUsers =
    (results.users || []).slice(
      activeTab === "all" ? 0 : undefined,
      activeTab === "all" ? 5 : undefined
    );

  const visiblePosts =
    (results.posts || []).slice(
      activeTab === "all" ? 0 : undefined,
      activeTab === "all" ? 5 : undefined
    );

  const visibleCommunities =
    (results.communities || []).slice(
      activeTab === "all" ? 0 : undefined,
      activeTab === "all" ? 5 : undefined
    );

  const visibleTribes =
    (results.tribes || []).slice(
      activeTab === "all" ? 0 : undefined,
      activeTab === "all" ? 5 : undefined
    );

  const noResults =
    results.users?.length === 0 &&
    results.tribes?.length === 0 &&
    results.communities?.length === 0 &&
    results.posts?.length === 0;

  if (noResults) {
    return (
      <Text className="text-sm text-gray-500">
        No results found for "{query}"
      </Text>
    );
  }

  return (
    <View className="mx-2 gap-6">
      {/* USERS */}
      {(activeTab === "all" || activeTab === "people") &&
        results.users?.length > 0 && (
          <View className="gap-3">
            <Text className="mb-2 text-sm font-bold text-gray-700 dark:text-gray-200">
              👤 Users
            </Text>

            {visibleUsers.map((u: any) => (
              <AppLink
                key={u.id}
                href={`/main/profile/${u.username}`}
                className="flex-row items-center gap-3 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900"
              >
                {u.avatar ? (
                  <Image
                    source={{ uri: u.avatar }}
                    accessibilityLabel={u.username}
                    className="h-10 w-10 rounded-full border-2 border-gray-400 dark:border-white"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-400">
                    <Text className="font-bold text-white">
                      {u.username?.slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                )}

                <Text className="text-sm text-gray-600 dark:text-gray-300">
                  {u.username}
                </Text>
              </AppLink>
            ))}

            {activeTab === "all" && results.users?.length > 5 && (
              <Pressable onPress={() => setActiveTab("people")}>
                <Text className="text-xs text-indigo-500">
                  See all
                </Text>
              </Pressable>
            )}
          </View>
        )}

      {/* COMMUNITIES */}
      {(activeTab === "all" || activeTab === "communities") &&
        results.communities?.length > 0 && (
          <View className="gap-3">
            <Text className="mb-2 text-sm font-bold text-gray-700 dark:text-gray-200">
              💬 Communities
            </Text>

            {visibleCommunities.map((c: any) => (
              <AppLink
                key={c.id}
                href={`/main/community/${c.id}`}
                className="flex-row items-center gap-3 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900"
              >
                {c.cover_image ? (
                  <Image
                    source={{ uri: c.cover_image }}
                    accessibilityLabel={c.name}
                    className="h-10 w-10 rounded-full border-2 border-gray-400 dark:border-white"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-400">
                    <Text className="font-bold text-white">
                      {c.name?.slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                )}

                <Text className="text-sm text-gray-600 dark:text-gray-300">
                  {c.name}
                </Text>
              </AppLink>
            ))}

            {activeTab === "all" &&
              results.communities?.length > 5 && (
                <Pressable
                  onPress={() => setActiveTab("communities")}
                >
                  <Text className="text-xs text-indigo-500">
                    See all
                  </Text>
                </Pressable>
              )}
          </View>
        )}

      {/* TRIBES */}
      {(activeTab === "all" || activeTab === "tribes") &&
        results.tribes?.length > 0 && (
          <View className="gap-3">
            <Text className="mb-2 text-sm font-bold text-gray-700 dark:text-gray-200">
              🎯 Explore Tribes
            </Text>

            {visibleTribes.map((t: any) => (
              <AppLink
                key={t.id}
                href={`/main/tribe/${t.id}`}
                className="flex-row items-center rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900"
              >
                <Text className="text-sm text-gray-600 dark:text-gray-300">
                  {t.name}
                </Text>
              </AppLink>
            ))}

            {activeTab === "all" && results.tribes?.length > 5 && (
              <Pressable
                onPress={() => setActiveTab("tribes")}
              >
                <Text className="text-sm text-indigo-500">
                  See all
                </Text>
              </Pressable>
            )}
          </View>
        )}

      {/* POSTS */}
      {(activeTab === "all" || activeTab === "posts") &&
        results.posts?.length > 0 && (
          <View className="gap-4">
            <Text className="text-sm font-bold text-gray-700 dark:text-gray-200">
              📝 Posts
            </Text>

            {visiblePosts.map((p: any) => (
              <View
                key={`${p.feed_type || p.type || "post"}-${p.id}`}
              >
                {/* SHARE */}
                {p.feed_type === "share" ||
                p.type === "share" ? (
                  <ShareCard
                    share={p}
                    currentUser={currentUser}
                    context="search"
                  />
                ) : p.feed_type === "repost" ||
                  p.type === "repost" ? (
                  /* REPOST */
                  <RepostCard
                    repost={p}
                    context="search"
                    currentUser={currentUser}
                    handlePostAction={() => {}}
                    hideStarButton
                  />
                ) : p.content_type === "short_video" ? (
                  /* REEL */
                  <ReelCard
                    post={p}
                    context="search"
                    showEntertainment
                  />
                ) : (
                  /* NORMAL POST */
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

            {activeTab === "all" && results.posts?.length > 5 && (
              <Pressable
                onPress={() => setActiveTab("posts")}
              >
                <Text className="text-sm text-indigo-500">
                  See all
                </Text>
              </Pressable>
            )}
          </View>
        )}
    </View>
  );
}