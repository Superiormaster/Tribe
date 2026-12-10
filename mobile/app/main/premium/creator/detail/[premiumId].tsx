import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { useLocalSearchParams } from "expo-router";

import {
  Crown,
  ArrowLeft,
} from "lucide-react-native";

import AppLink from "@/components/AppLink";
import PremiumContentList from "@/components/premium/PremiumContentList";

import { useNavigation } from "@/utils/useNavigation";

import {
  getPremium,
  getAccessiblePremiumContent,
} from "@/lib/premium/api";

import type {
  CreatorPremium,
  PremiumContentItem,
} from "@/lib/premium/types";

export default function PublicCreatorPremiumProductPage() {
  const { back } = useNavigation();

  // Read premiumId directly from the current route
  const { premiumId: premiumIdParam } =
    useLocalSearchParams<{ premiumId?: string }>();

  const premiumId = Number(premiumIdParam);

  const [premium, setPremium] =
    useState<CreatorPremium | null>(null);

  const [posts, setPosts] =
    useState<PremiumContentItem[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!Number.isFinite(premiumId) || premiumId <= 0) {
      setPremium(null);
      setPosts([]);
      setError("Invalid premium product.");
      setLoading(false);

      return () => {
        cancelled = true;
      };
    }

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const [premiumData, contentData] =
          await Promise.all([
            getPremium(premiumId),
            getAccessiblePremiumContent(premiumId),
          ]);

        if (cancelled) return;

        setPremium(premiumData);

        const contentResults = Array.isArray(contentData)
          ? contentData
          : Array.isArray(contentData?.results)
            ? contentData.results
            : [];

        setPosts(contentResults);
      } catch (err: unknown) {
        console.error(
          "Failed to load public premium product:",
          err
        );

        if (cancelled) return;

        const message =
          err instanceof Error ? err.message : null;

        setError(
          message || "Unable to load this premium product."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [premiumId]);

  const videoUrl = premium?.video_media?.original_url;

  const videoPlayer = useVideoPlayer(
    videoUrl ? { uri: videoUrl } : null,
    (player) => {
      player.loop = false;
    }
  );

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 px-4 py-10 dark:bg-gray-900">
        <View className="mx-auto w-full max-w-4xl gap-5">
          <View className="h-8 w-48 rounded-lg bg-gray-200 dark:bg-gray-800" />

          <View className="h-40 rounded-2xl bg-gray-200 dark:bg-gray-800" />

          <View className="h-20 rounded-2xl bg-gray-200 dark:bg-gray-800" />

          <View className="items-center py-4">
            <ActivityIndicator size="small" color="#2563EB" />
          </View>
        </View>
      </View>
    );
  }

  if (error || !premium) {
    return (
      <ScrollView
        className="flex-1 bg-gray-50 dark:bg-gray-900"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View className="mx-auto w-full max-w-4xl px-4 py-8">
          <Pressable
            onPress={back}
            className="mb-6 flex-row items-center gap-2 self-start"
          >
            <ArrowLeft size={18} color="#6B7280" />

            <Text className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Back
            </Text>
          </Pressable>

          <View className="rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900/50 dark:bg-red-950/30">
            <Text className="text-sm text-red-700 dark:text-red-300">
              {error || "Premium product not found."}
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  const coverUrl =
    premium.cover_media?.original_url ||
    premium.cover_image;

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{ paddingBottom: 56 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mx-auto w-full max-w-4xl px-4 py-6">
        {/* Header */}
        <View className="mb-6 flex-row items-center justify-between gap-3">
          <Pressable
            onPress={back}
            className="flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900"
          >
            <ArrowLeft size={16} color="#6B7280" />

            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Back
            </Text>
          </Pressable>

          {premium.creator_username ? (
            <AppLink
              href={`/main/premium/creator/public/${premium.creator_username}/premium`}
              className="flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3"
            >
              <Crown size={16} color="#FFFFFF" />

              <Text className="text-sm font-semibold text-white">
                Creator Premium
              </Text>
            </AppLink>
          ) : null}
        </View>

        {/* Product information */}
        <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          {/* Video */}
          {videoUrl ? (
            <View className="aspect-video w-full overflow-hidden bg-black">
              <VideoView
                player={videoPlayer}
                style={{
                  width: "100%",
                  height: "100%",
                }}
                contentFit="contain"
                nativeControls
              />
            </View>
          ) : coverUrl ? (
            <View className="aspect-video w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
              <Image
                source={{ uri: coverUrl }}
                accessibilityLabel={premium.title}
                resizeMode="cover"
                className="h-full w-full"
              />
            </View>
          ) : null}

          <View className="p-5">
            {/* Title and badge */}
            <View className="flex-row items-start justify-between gap-4">
              <View className="min-w-0 flex-1">
                <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                  {premium.title}
                </Text>

                {premium.creator_username ? (
                  <AppLink
                    href={`/profile/${premium.creator_username}`}
                    className="mt-2 self-start"
                  >
                    <Text className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
                      @{premium.creator_username}
                    </Text>
                  </AppLink>
                ) : null}
              </View>

              <View className="shrink-0 rounded-full bg-indigo-50 px-3 py-2 dark:bg-indigo-950/40">
                <Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                  Premium
                </Text>
              </View>
            </View>

            {/* Description */}
            {premium.description ? (
              <Text className="mt-4 text-sm leading-7 text-gray-600 dark:text-gray-400">
                {premium.description}
              </Text>
            ) : null}

            {/* Price */}
            <View className="mt-5 border-t border-gray-100 pt-5 dark:border-gray-800">
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Price
              </Text>

              <Text className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                {premium.currency}{" "}
                {Number(premium.price || 0).toLocaleString()}
              </Text>
            </View>
          </View>
        </View>

        {/* Premium content */}
        <View className="mt-8">
          <View className="mb-5">
            <Text className="text-xl font-bold text-gray-900 dark:text-white">
              Premium content
            </Text>

            <Text className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Exclusive posts and content from this creator.
            </Text>
          </View>

          <PremiumContentList
            posts={posts}
            loading={false}
            error={null}
            emptyMessage="This premium product has no content yet."
          />
        </View>
      </View>
    </ScrollView>
  );
}