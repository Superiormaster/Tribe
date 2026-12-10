import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";
import { useLocalSearchParams } from "expo-router";

import PremiumHeader from "@/components/premium/PremiumHeader";
import PremiumContentList from "@/components/premium/PremiumContentList";
import PostCard from "@/components/PostCard";
import ReelCard from "@/components/ReelCard";

import {
  getPremium,
  getPremiumContent,
  getCurrentUserProfile,
  getMyPosts,
  addPremiumContent,
  removePremiumContent,
} from "@/lib/premium/api";

import type {
  CreatorPremium,
  PremiumContentItem,
} from "@/lib/premium/types";

import type { PostCardData } from "@/components/PostCard";

interface ProfilePostsResponse {
  results: Array<{
    type: string;
    data: PostCardData;
  }>;
  next?: string | null;
  previous?: number | null;
}

export default function CreatorPremiumContentPage() {
  const { push } = useNavigation();

  const { premiumId: premiumIdParam } =
    useLocalSearchParams<{
      premiumId: string;
    }>();

  const premiumId = Number(premiumIdParam);

  const [premium, setPremium] =
    useState<CreatorPremium | null>(null);

  const [posts, setPosts] =
    useState<PremiumContentItem[]>([]);

  const [loading, setLoading] = useState(true);

  const [removingItemId, setRemovingItemId] =
    useState<number | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const [showAddModal, setShowAddModal] =
    useState(false);

  const [creatorPosts, setCreatorPosts] =
    useState<PostCardData[]>([]);

  const [loadingPosts, setLoadingPosts] =
    useState(false);

  const [selectedPostId, setSelectedPostId] =
    useState<number | null>(null);

  const [adding, setAdding] = useState(false);

  const [addError, setAddError] =
    useState<string | null>(null);

  useEffect(() => {
    if (!premiumId || Number.isNaN(premiumId)) {
      setLoading(false);
      setError("Invalid premium product.");
      return;
    }

    loadPremium();
  }, [premiumId]);

  async function handleRemoveContent(
    item: PremiumContentItem
  ) {
    if (removingItemId !== null) return;

    Alert.alert(
      "Remove premium content",
      "Remove this post from the premium product?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            void confirmRemoveContent(item);
          },
        },
      ]
    );
  }

  async function confirmRemoveContent(
    item: PremiumContentItem
  ) {
    try {
      setRemovingItemId(item.id);
      setAddError(null);

      await removePremiumContent(
        premiumId,
        item.id
      );

      const updatedPosts =
        await getPremiumContent(premiumId);

      const contentResults = Array.isArray(updatedPosts)
        ? updatedPosts
        : Array.isArray(updatedPosts?.results)
          ? updatedPosts.results
          : [];

      setPosts(contentResults);
    } catch (err: unknown) {
      console.error(
        "Failed to remove premium content:",
        err
      );

      setAddError(
        err instanceof Error
          ? err.message
          : "Unable to remove this post from premium content."
      );
    } finally {
      setRemovingItemId(null);
    }
  }

  async function loadPremium() {
    try {
      setLoading(true);
      setError(null);

      const [
        premiumData,
        contentData,
      ] = await Promise.all([
        getPremium(premiumId),
        getPremiumContent(premiumId),
      ]);

      setPremium(premiumData);

      const contentResults = Array.isArray(contentData)
        ? contentData
        : Array.isArray(contentData?.results)
          ? contentData.results
          : [];

      setPosts(contentResults);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load premium content."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleAddContent() {
    if (loadingPosts) return;

    try {
      setShowAddModal(true);
      setLoadingPosts(true);
      setAddError(null);
      setSelectedPostId(null);
      setCreatorPosts([]);

      const profile =
        await getCurrentUserProfile();

      const username = profile?.username;

      if (!username) {
        throw new Error(
          "Unable to determine your username."
        );
      }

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
        .map((item) => item.data);

      setCreatorPosts(ownPosts);
    } catch (err: unknown) {
      console.error(
        "Failed to load creator posts:",
        err
      );

      setAddError(
        err instanceof Error
          ? err.message
          : "Unable to load your posts."
      );
    } finally {
      setLoadingPosts(false);
    }
  }

  async function handleConfirmAdd() {
    if (!selectedPostId || adding) {
      return;
    }

    try {
      setAdding(true);
      setAddError(null);

      await addPremiumContent(
        premiumId,
        selectedPostId
      );

      const updatedPosts =
        await getPremiumContent(premiumId);

      const contentResults = Array.isArray(updatedPosts)
        ? updatedPosts
        : Array.isArray(updatedPosts?.results)
          ? updatedPosts.results
          : [];

      setPosts(contentResults);

      setShowAddModal(false);
      setSelectedPostId(null);
    } catch (err: unknown) {
      console.error(
        "Failed to add premium content:",
        err
      );

      setAddError(
        err instanceof Error
          ? err.message
          : "Unable to add this post to premium content."
      );
    } finally {
      setAdding(false);
    }
  }

  function closeAddModal() {
    if (adding) return;

    setShowAddModal(false);
    setSelectedPostId(null);
    setAddError(null);
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-gray-900">
        <ActivityIndicator
          size="large"
          color="#2563EB"
        />

        <Text className="mt-3 text-sm text-gray-600 dark:text-gray-400">
          Loading content...
        </Text>
      </View>
    );
  }

  if (error || !premium) {
    return (
      <ScrollView className="flex-1 bg-white dark:bg-gray-900">
        <View className="w-full max-w-4xl self-center px-4 py-6">
          <PremiumHeader
            title="Premium Content"
            showBack
            onBack={() =>
              push(
                `/main/premium/creator/${premiumId}`
              )
            }
          />

          <View className="mt-10 items-center">
            <Text className="text-center text-sm text-red-600 dark:text-red-400">
              {error || "Premium content not found."}
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <View className="mb-12 flex-1 bg-white dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-6"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-4xl self-center">
          <PremiumHeader
            title="Premium Content"
            subtitle={premium.title}
            showBack
            onBack={() =>
              push(
                `/main/premium/creator/${premium.id}`
              )
            }
          />

          <View className="mt-6">
            {/* Product information */}
            <View className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800">
              <Text className="text-xl font-semibold text-gray-900 dark:text-white">
                {premium.title}
              </Text>

              {!!premium.description && (
                <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                  {premium.description}
                </Text>
              )}

              <View className="mt-4 flex-row flex-wrap items-center gap-3">
                <View
                  className={`rounded-full px-3 py-1 ${
                    premium.status === "published"
                      ? "bg-green-100 dark:bg-green-950"
                      : "bg-yellow-100 dark:bg-yellow-950"
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      premium.status === "published"
                        ? "text-green-700 dark:text-green-400"
                        : "text-yellow-700 dark:text-yellow-400"
                    }`}
                  >
                    {premium.status.toUpperCase()}
                  </Text>
                </View>

                <Text className="text-xs capitalize text-gray-500 dark:text-gray-400">
                  {premium.premium_type}
                </Text>
              </View>
            </View>

            {/* Content header */}
            <View className="mt-8 flex-row items-end justify-between gap-3">
              <View className="flex-1">
                <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                  Add premium content
                </Text>

                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Select a post to include in this premium product.
                </Text>

                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {posts.length}{" "}
                  {posts.length === 1 ? "item" : "items"}
                </Text>
              </View>

              <Pressable
                onPress={handleAddContent}
                disabled={loadingPosts}
                className={`rounded-xl bg-indigo-600 px-4 py-3 ${
                  loadingPosts ? "opacity-60" : ""
                }`}
              >
                <Text className="text-sm font-semibold text-white">
                  {loadingPosts
                    ? "Loading..."
                    : "+ Add content"}
                </Text>
              </Pressable>
            </View>

            {/* Content list */}
            <View className="mt-6">
              <PremiumContentList
                posts={posts}
                loading={false}
                error={null}
                emptyMessage="No premium content has been added yet."
                onRemove={handleRemoveContent}
                removingItemId={removingItemId}
              />
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Add content modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={closeAddModal}
        statusBarTranslucent
      >
        <View className="flex-1 justify-center bg-black/60 px-4 py-6">
          <View className="h-[85%] w-full max-w-2xl self-center overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-gray-900">
            {/* Modal header */}
            <View className="flex-row items-start justify-between border-b border-gray-200 p-5 dark:border-gray-800">
              <View className="flex-1 pr-4">
                <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                  Add premium content
                </Text>

                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Select one of your existing posts.
                </Text>
              </View>

              <Pressable
                onPress={closeAddModal}
                disabled={adding}
                className={`rounded-lg px-2 py-1 ${
                  adding ? "opacity-50" : ""
                }`}
                hitSlop={8}
              >
                <Text className="text-2xl text-gray-500 dark:text-gray-400">
                  ×
                </Text>
              </Pressable>
            </View>

            {/* Posts */}
            <ScrollView
              className="min-h-0 flex-1"
              contentContainerClassName="p-5"
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
            >
              {loadingPosts && (
                <View className="items-center py-10">
                  <ActivityIndicator
                    size="large"
                    color="#2563EB"
                  />

                  <Text className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                    Loading your posts...
                  </Text>
                </View>
              )}

              {!loadingPosts &&
                creatorPosts.length === 0 &&
                !addError && (
                  <View className="rounded-xl border border-dashed border-gray-300 p-8 dark:border-gray-700">
                    <Text className="text-center text-sm font-medium text-gray-700 dark:text-gray-300">
                      You don't have any eligible posts.
                    </Text>

                    <Text className="mt-1 text-center text-xs text-gray-500 dark:text-gray-500">
                      Create a post first, then add it to your premium content.
                    </Text>
                  </View>
                )}

              {!loadingPosts &&
                creatorPosts.length > 0 && (
                  <View className="gap-4">
                    {creatorPosts.map((post) => {
                      const selected =
                        selectedPostId === post.id;

                      const isReel =
                        post.content_type === "short_video";

                      return (
                        <Pressable
                          key={post.id}
                          onPress={() => {
                            if (!adding) {
                              setSelectedPostId(post.id);
                            }
                          }}
                          disabled={adding}
                          className={`relative overflow-hidden rounded-2xl ${
                            selected
                              ? "border-2 border-indigo-600 dark:border-indigo-500"
                              : "border border-gray-200 dark:border-gray-800"
                          }`}
                        >
                          {/* Selection indicator */}
                          <View
                            className={`absolute right-3 top-3 z-20 h-7 w-7 items-center justify-center rounded-full border-2 ${
                              selected
                                ? "border-indigo-600 bg-indigo-600"
                                : "border-gray-300 bg-white dark:border-gray-700 dark:bg-gray-900"
                            }`}
                          >
                            {selected && (
                              <Text className="text-sm font-bold text-white">
                                ✓
                              </Text>
                            )}
                          </View>

                          {/* Prevent card interactions while selecting */}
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

              {addError && (
                <View className="mt-4 rounded-xl bg-red-50 p-4 dark:bg-red-950/30">
                  <Text className="text-sm text-red-600 dark:text-red-400">
                    {addError}
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* Modal footer */}
            <View className="flex-row items-center justify-end gap-3 border-t border-gray-200 p-5 dark:border-gray-800">
              <Pressable
                onPress={closeAddModal}
                disabled={adding}
                className={`rounded-xl border border-gray-300 px-4 py-2.5 dark:border-gray-700 ${
                  adding ? "opacity-50" : ""
                }`}
              >
                <Text className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleConfirmAdd}
                disabled={
                  !selectedPostId ||
                  adding ||
                  loadingPosts
                }
                className={`rounded-xl bg-indigo-600 px-4 py-2.5 ${
                  !selectedPostId || adding || loadingPosts
                    ? "opacity-50"
                    : ""
                }`}
              >
                <Text className="text-sm font-semibold text-white">
                  {adding
                    ? "Adding..."
                    : "Add to premium"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}