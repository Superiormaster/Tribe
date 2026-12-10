import {
  useEffect,
  useCallback,
  useState,
} from "react";

import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  ArrowRight,
  Eye,
  Check,
  Megaphone,
  X,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import PostCard, {
  type PostCardData,
} from "@/components/PostCard";

import ReelCard from "@/components/ReelCard";

import {
  getCurrentUserProfile,
  getMyPosts,
} from "@/lib/premium/api";

import { apiRequest } from "@/utils/api";

type ProfilePost = PostCardData;

interface ProfilePostsResponse {
  results: Array<{
    type: string;
    data: ProfilePost;
  }>;
  next?: string | null;
  previous?: number | null;
}

interface BoostContentPageProps {
  reconnect?: boolean;
  postId?: string | number;
  campaignId?: string;
  mode?: string;
}

export default function BoostContentPage({
  reconnect = false,
  postId,
  campaignId,
  mode,
}: BoostContentPageProps) {
  const [creatorPosts, setCreatorPosts] =
    useState<ProfilePost[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [selectedPostId, setSelectedPostId] =
    useState<number | null>(null);

  const [continuing, setContinuing] =
    useState(false);

  const { push, back } = useNavigation();

  const reconnectPostId = Number(postId);

  const superiorBaseUrl =
    process.env.EXPO_PUBLIC_SUPERIOR_MASTER_URL;

  const getErrorMessage = (
    err: unknown,
    fallback: string
  ) => {
    if (
      err &&
      typeof err === "object" &&
      "message" in err &&
      typeof err.message === "string"
    ) {
      return err.message;
    }

    return fallback;
  };

  const loadCreatorPosts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      /*
       * Get the current user's username.
       */
      const profile =
        await getCurrentUserProfile();

      const username =
        profile?.username;

      if (!username) {
        throw new Error(
          "Unable to determine your username."
        );
      }

      /*
       * Load the creator's own posts.
       */
      const response =
        await getMyPosts(username);

      const data =
        response as ProfilePostsResponse;

      const ownPosts = (
        data?.results || []
      )
        .filter(
          (item) =>
            item?.type === "post" &&
            item?.data?.id
        )
        .map(
          (item) => item.data
        );

      setCreatorPosts(ownPosts);
    } catch (err: unknown) {
      console.error(
        "Failed to load posts for boost:",
        err
      );

      setError(
        getErrorMessage(
          err,
          "Unable to load your posts."
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCreatorPosts();
  }, [loadCreatorPosts]);

  function handleSelectPost(postId: number) {
    if (continuing) return;

    setSelectedPostId((current) =>
      current === postId
        ? null
        : postId
    );
  }

  const reconnectToSuperior = useCallback(async () => {
    if (
      !reconnectPostId ||
      Number.isNaN(reconnectPostId)
    ) {
      setError(
        "Unable to reconnect this Boost request."
      );
      return;
    }

    if (!superiorBaseUrl) {
      setError(
        "Superior website URL is not configured."
      );
      return;
    }

    try {
      setContinuing(true);
      setError(null);

      console.log(
        "[Boost] Refreshing expired Boost handoff",
        {
          postId: reconnectPostId,
        }
      );

      const response = await apiRequest(
        "api/users/boost-handoff/refresh/",
        {
          method: "POST",
          data: {
            post_id: reconnectPostId,
          },
        }
      );

      console.log(
        "[Boost] Refresh handoff response:",
        response
      );

      const handoffCode =
        response?.handoff_code;

      if (!handoffCode) {
        throw new Error(
          response?.message ||
            "Unable to reconnect your Boost session."
        );
      }

      const queryParams = [
        `handoff=${encodeURIComponent(handoffCode)}`,
        "source=tribe",
        `post_id=${encodeURIComponent(
          String(reconnectPostId)
        )}`,
      ];

      if (campaignId) {
        queryParams.push(
          `campaign_id=${encodeURIComponent(campaignId)}`
        );
      }

      if (mode === "edit") {
        queryParams.push("mode=edit");
      }

      const superiorUrl =
        `${superiorBaseUrl.replace(/\/$/, "")}` +
        `/advertising/boost?${queryParams.join("&")}`;

      console.log(
        "[Boost] Opening refreshed Superior handoff"
      );

      await Linking.openURL(superiorUrl);
    } catch (err: unknown) {
      console.error(
        "[Boost] Reconnection failed:",
        err
      );

      setError(
        getErrorMessage(
          err,
          "Unable to reconnect to Superior."
        )
      );

      setContinuing(false);
    }
  }, [
    reconnectPostId,
    campaignId,
    mode,
    superiorBaseUrl,
  ]);

  async function handleContinue() {
    if (!selectedPostId || continuing) {
      return;
    }

    if (!superiorBaseUrl) {
      setError(
        "Superior website URL is not configured."
      );
      return;
    }

    try {
      setContinuing(true);
      setError(null);

      console.log(
        "[Boost] Creating secure handoff",
        {
          postId: selectedPostId,
        }
      );

      const response = await apiRequest(
        "api/users/boost-handoff/",
        {
          method: "POST",
          data: {
            post_id: selectedPostId,
          },
        }
      );

      console.log(
        "[Boost] Handoff response:",
        response
      );

      const handoffCode =
        response?.handoff_code;

      if (!handoffCode) {
        throw new Error(
          "Unable to create secure Boost handoff."
        );
      }

      const queryParams = [
        `handoff=${encodeURIComponent(handoffCode)}`,
        "source=tribe",
        `post_id=${encodeURIComponent(
          String(selectedPostId)
        )}`,
      ];

      const superiorUrl =
        `${superiorBaseUrl.replace(/\/$/, "")}` +
        `/advertising/boost?${queryParams.join("&")}`;

      console.log(
        "[Boost] Opening Superior"
      );

      await Linking.openURL(superiorUrl);
    } catch (err: unknown) {
      console.error(
        "[Boost] Handoff failed:",
        err
      );

      setError(
        getErrorMessage(
          err,
          "Unable to securely continue to Superior."
        )
      );

      setContinuing(false);
    }
  }

  function handleCancel() {
    if (continuing) return;

    back();
  }

  useEffect(() => {
    if (
      reconnect &&
      reconnectPostId &&
      !Number.isNaN(reconnectPostId)
    ) {
      reconnectToSuperior();
    }
  }, [
    reconnect,
    reconnectPostId,
    reconnectToSuperior,
  ]);

  return (
    <View className="flex-1 bg-gray-100 dark:bg-[#090909]">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: 32,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View className="flex-row items-start justify-between gap-4">
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10">
                <Megaphone
                  size={18}
                  color="#6366f1"
                />
              </View>

              <View className="flex-1">
                <Text className="text-[10px] font-semibold uppercase tracking-[2px] text-indigo-500">
                  Tribe Boost
                </Text>

                <Text className="mt-1 text-xl font-semibold text-gray-800 dark:text-white">
                  Select content to boost
                </Text>
              </View>
            </View>

            <Text className="mt-3 max-w-2xl text-sm leading-6 text-gray-600 dark:text-white/40">
              Choose one of your posts to promote on Tribe.
              You will review the boost details before any
              TRBC is spent.
            </Text>
          </View>

          <Pressable
            onPress={handleCancel}
            disabled={continuing}
            accessibilityRole="button"
            accessibilityLabel="Close"
            className="h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-white/[0.08] dark:bg-[#111111]"
          >
            <X
              size={17}
              color="#9ca3af"
            />
          </Pressable>
        </View>

        {/* Selection status */}
        <View className="mt-6 rounded-2xl border border-indigo-500/10 bg-indigo-500/[0.04] px-4 py-3 dark:bg-indigo-500/[0.05]">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-xs font-semibold text-gray-700 dark:text-white/75">
                {selectedPostId
                  ? "Post selected"
                  : "Select one post"}
              </Text>

              <Text className="mt-1 text-[11px] text-gray-500 dark:text-white/30">
                {selectedPostId
                  ? "Continue to configure your boost."
                  : "Only one post can be boosted at a time."}
              </Text>
            </View>

            {selectedPostId && (
              <View className="h-7 w-7 items-center justify-center rounded-full bg-indigo-500">
                <Check
                  size={15}
                  color="#ffffff"
                />
              </View>
            )}
          </View>

          <Pressable
            onPress={() =>
              push("/main/monetization/boost/campaigns")
            }
            disabled={continuing}
            className="mt-4 flex-row items-center justify-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 dark:border-white/[0.08] dark:bg-[#111111]"
          >
            <Eye
              size={15}
              color="#6b7280"
            />

            <Text className="text-xs font-semibold text-gray-700 dark:text-white/75">
              View Campaigns
            </Text>

            <ArrowRight
              size={14}
              color="#6b7280"
            />
          </Pressable>
        </View>

        {/* Loading */}
        {loading && (
          <View className="mt-6 items-center py-12">
            <ActivityIndicator
              size="large"
              color="#6366f1"
            />

            <Text className="mt-3 text-sm text-gray-500 dark:text-white/40">
              Loading your posts...
            </Text>
          </View>
        )}

        {/* Error */}
        {!loading && error && (
          <View className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
            <Text className="text-sm text-red-600 dark:text-red-400">
              {error}
            </Text>

            <Pressable
              onPress={loadCreatorPosts}
              className="mt-4 self-start rounded-xl bg-red-600 px-4 py-2.5"
            >
              <Text className="text-xs font-semibold text-white">
                Try again
              </Text>
            </Pressable>
          </View>
        )}

        {/* Empty */}
        {!loading &&
          !error &&
          creatorPosts.length === 0 && (
            <View className="mt-6 items-center rounded-2xl border border-dashed border-gray-300 bg-white p-10 dark:border-white/[0.08] dark:bg-[#111111]">
              <View className="h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10">
                <Megaphone
                  size={21}
                  color="#818cf8"
                />
              </View>

              <Text className="mt-4 text-sm font-semibold text-gray-800 dark:text-white">
                No posts available
              </Text>

              <Text className="mt-2 max-w-sm text-center text-xs leading-5 text-gray-500 dark:text-white/30">
                Create a post first before trying to
                boost your content.
              </Text>

              <Pressable
                onPress={() =>
                  push("/main/create")
                }
                className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5"
              >
                <Text className="text-xs font-semibold text-white">
                  Create a post
                </Text>
              </Pressable>
            </View>
          )}

        {/* Posts */}
        {!loading &&
          !error &&
          creatorPosts.length > 0 && (
            <View className="mt-6 gap-5">
              {creatorPosts.map((post) => {
                const selected =
                  selectedPostId === post.id;

                const isReel =
                  post.content_type === "short_video";

                return (
                  <Pressable
                    key={post.id}
                    onPress={() =>
                      handleSelectPost(post.id)
                    }
                    disabled={continuing}
                    className={[
                      "relative overflow-hidden rounded-2xl border",
                      selected
                        ? "border-2 border-indigo-500"
                        : "border-gray-200 dark:border-white/[0.07]",
                    ].join(" ")}
                  >
                    {/* Selection indicator */}
                    <View
                      pointerEvents="none"
                      className={[
                        "absolute right-3 top-3 z-20 h-8 w-8 items-center justify-center rounded-full border-2",
                        selected
                          ? "border-indigo-500 bg-indigo-500"
                          : "border-white bg-white dark:border-gray-700 dark:bg-gray-900",
                      ].join(" ")}
                    >
                      {selected && (
                        <Check
                          size={16}
                          color="#ffffff"
                        />
                      )}
                    </View>

                    {/* Post preview */}
                    <View pointerEvents="none">
                      {isReel ? (
                        <ReelCard
                          post={post}
                          hideCommunityName
                          hideStarButton
                          canEdit={false}
                          canDelete={false}
                          canRepost={false}
                        />
                      ) : (
                        <PostCard
                          post={post}
                          hideCommunityName
                          hideStarButton
                          canEdit={false}
                          showPinnedLabel={false}
                          canDelete={false}
                          canRepost={false}
                        />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

        {/* Bottom action */}
        {!loading &&
          !error &&
          creatorPosts.length > 0 && (
            <View className="mt-6 border-t border-gray-200 bg-gray-100 py-4 dark:border-white/[0.07] dark:bg-[#090909]">
              <View className="flex-row items-center justify-between gap-4">
                <View className="min-w-0 flex-1">
                  <Text className="text-xs font-semibold text-gray-700 dark:text-white/70">
                    {selectedPostId
                      ? "Ready to continue"
                      : "Choose a post"}
                  </Text>

                  <Text className="mt-1 text-[10px] text-gray-500 dark:text-white/30">
                    TRBC will not be deducted at this stage.
                  </Text>
                </View>

                <Pressable
                  onPress={handleContinue}
                  disabled={
                    !selectedPostId ||
                    continuing
                  }
                  className="flex-row items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3"
                  style={{
                    opacity:
                      !selectedPostId || continuing
                        ? 0.4
                        : 1,
                  }}
                >
                  <Text className="text-xs font-semibold text-white">
                    {continuing
                      ? "Opening..."
                      : "Continue"}
                  </Text>

                  {!continuing && (
                    <ArrowRight
                      size={15}
                      color="#ffffff"
                    />
                  )}
                </Pressable>
              </View>
            </View>
          )}
      </ScrollView>
    </View>
  );
}