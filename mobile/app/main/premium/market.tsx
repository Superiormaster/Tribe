import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import { useVideoPlayer, VideoView } from "expo-video";

import AppLink from "@/components/AppLink";
import { apiRequest } from "@/utils/api";
import type { CreatorPremium } from "@/lib/premium/types";

import {
  Crown,
  LockKeyhole,
  RefreshCw,
  Store,
  PackageOpen,
} from "lucide-react-native";

type AccessStatus =
  | "checking"
  | "has_access"
  | "no_access"
  | "error";

interface PaginatedPremiumResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: CreatorPremium[];
}

interface PremiumProductCardProps {
  premium: CreatorPremium;
  accessStatus: AccessStatus;
  onRetryAccess: (premiumId: number) => void;
}

function PremiumProductMedia({
  videoUrl,
  videoThumbnail,
  coverUrl,
}: {
  videoUrl: string | null;
  videoThumbnail: string | null;
  coverUrl: string | null;
}) {
  const player = useVideoPlayer(
    videoUrl ? { uri: videoUrl } : null,
    (instance) => {
      instance.loop = false;
    }
  );

  if (videoUrl) {
    return (
      <View className="h-52 w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
        <VideoView
          player={player}
          style={{
            width: "100%",
            height: "100%",
          }}
          contentFit="cover"
          nativeControls
        />
      </View>
    );
  }

  if (coverUrl) {
    return (
      <Image
        source={{ uri: coverUrl }}
        resizeMode="cover"
        className="h-52 w-full bg-gray-100 dark:bg-gray-800"
      />
    );
  }

  return (
    <View className="h-52 w-full items-center justify-center bg-gray-100 dark:bg-gray-800">
      <Crown size={36} color="#9CA3AF" />
    </View>
  );
}

function PremiumProductCard({
  premium,
  accessStatus,
  onRetryAccess,
}: PremiumProductCardProps) {
  const videoUrl =
    premium.video_media?.original_url || null;

  const videoThumbnail =
    premium.video_media?.thumbnail_url || null;

  const coverUrl =
    premium.cover_media?.thumbnail_url ||
    premium.cover_media?.original_url ||
    premium.cover_image ||
    null;

  const formattedPrice = Number(
    premium.price || 0
  ).toLocaleString();

  const creatorUsername =
    premium.creator_username || "";

  return (
    <View className="mb-5 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      {/* Product media */}
      <PremiumProductMedia
        videoUrl={videoUrl}
        videoThumbnail={videoThumbnail}
        coverUrl={coverUrl}
      />

      <View className="p-5">
        {/* Creator */}
        <View className="mb-2 flex-row flex-wrap items-center">
          <Text className="text-xs text-gray-500 dark:text-gray-400">
            By{" "}
          </Text>

          <AppLink
            href={`/main/premium/creator/${encodeURIComponent(creatorUsername)}/premium`}
          >
            <Text className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              @{creatorUsername || "creator"}
            </Text>
          </AppLink>
        </View>

        {/* Title */}
        <Text
          numberOfLines={2}
          className="text-base font-bold text-gray-900 dark:text-white"
        >
          {premium.title}
        </Text>

        <Text className="mt-1 text-xs capitalize text-gray-500 dark:text-gray-400">
          {premium.premium_type}
        </Text>

        {/* Description */}
        {premium.description ? (
          <Text
            numberOfLines={3}
            className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400"
          >
            {premium.description}
          </Text>
        ) : null}

        {/* Price */}
        <View className="mt-5 border-t border-gray-100 pt-4 dark:border-gray-800">
          <Text className="text-xs text-gray-500 dark:text-gray-400">
            Price
          </Text>

          <Text className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
            {premium.currency} {formattedPrice}
          </Text>

          <View className="mt-4">
            {accessStatus === "checking" && (
              <View className="flex-row items-center justify-center gap-2 rounded-xl bg-gray-200 px-4 py-3 dark:bg-gray-800">
                <ActivityIndicator
                  size="small"
                  color="#6B7280"
                />

                <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                  Checking access
                </Text>
              </View>
            )}

            {accessStatus === "has_access" && (
              <AppLink
                href={`/main/premium/creator/detail/${premium.id}`}
                className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-center text-sm font-semibold text-white"
              >
                <Text className="text-center text-sm font-semibold text-white">
                  View product
                </Text>
              </AppLink>
            )}

            {accessStatus === "no_access" && (
              <AppLink
                href={`/main/premium/creator/checkout/${premium.id}`}
                className="flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3"
              >
                <LockKeyhole size={16} color="#FFFFFF" />
              
                <Text className="text-sm font-semibold text-white">
                  Buy premium
                </Text>
              </AppLink>
            )}

            {accessStatus === "error" && (
              <Pressable
                onPress={() => onRetryAccess(premium.id)}
                className="flex-row items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-3 dark:border-gray-700"
              >
                <RefreshCw size={16} color="#6B7280" />

                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Retry access check
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

export default function CreatorPremiumMarketPage() {
  const [products, setProducts] = useState<CreatorPremium[]>([]);

  const [accessStatuses, setAccessStatuses] = useState<
    Record<number, AccessStatus>
  >({});

  const [nextPage, setNextPage] = useState<string | null>(
    "api/wallets/creator-premium/?page=1"
  );

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkProductAccess = useCallback(
    async (premiumId: number) => {
      setAccessStatuses((previous) => ({
        ...previous,
        [premiumId]: "checking",
      }));

      try {
        const data = await apiRequest(
          `api/wallets/creator-premium/${premiumId}/access/`
        );

        if (typeof data?.has_access !== "boolean") {
          throw new Error(
            "Unexpected access-check response."
          );
        }

        setAccessStatuses((previous) => ({
          ...previous,
          [premiumId]: data.has_access
            ? "has_access"
            : "no_access",
        }));
      } catch (err: unknown) {
        console.error(
          `Could not check access for product ${premiumId}:`,
          err
        );

        setAccessStatuses((previous) => ({
          ...previous,
          [premiumId]: "error",
        }));
      }
    },
    []
  );

  const loadProducts = useCallback(
    async (reset = false) => {
      if (loading) return;

      const requestedPage = reset
        ? "api/wallets/creator-premium/?page=1"
        : nextPage;

      if (!requestedPage) return;

      try {
        setLoading(true);
        setError(null);

        const response = await apiRequest(requestedPage);

        const pageData: PaginatedPremiumResponse =
          Array.isArray(response)
            ? {
                count: response.length,
                next: null,
                previous: null,
                results: response,
              }
            : response;

        const incomingProducts = Array.isArray(
          pageData.results
        )
          ? pageData.results
          : [];

        setProducts((previous) => {
          if (reset) {
            return incomingProducts;
          }

          const existingIds = new Set(
            previous.map((product) => product.id)
          );

          return [
            ...previous,
            ...incomingProducts.filter(
              (product) => !existingIds.has(product.id)
            ),
          ];
        });

        setNextPage(pageData.next);

        const newStatuses: Record<number, AccessStatus> = {};

        incomingProducts.forEach((product) => {
          newStatuses[product.id] = "checking";
        });

        setAccessStatuses((previous) => ({
          ...(reset ? {} : previous),
          ...newStatuses,
        }));

        await Promise.all(
          incomingProducts.map((product) =>
            checkProductAccess(product.id)
          )
        );
      } catch (err: unknown) {
        console.error(
          "Failed to load premium marketplace:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load premium products."
        );
      } finally {
        setLoading(false);
        setInitialLoading(false);
      }
    },
    [loading, nextPage, checkProductAccess]
  );

  useEffect(() => {
    loadProducts(true);
    // Load the first page when the component mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasProducts = products.length > 0;

  const renderProduct = useCallback(
    ({ item }: { item: CreatorPremium }) => (
      <PremiumProductCard
        premium={item}
        accessStatus={
          accessStatuses[item.id] || "checking"
        }
        onRetryAccess={checkProductAccess}
      />
    ),
    [accessStatuses, checkProductAccess]
  );

  const keyExtractor = useCallback(
    (item: CreatorPremium) => String(item.id),
    []
  );

  const ListHeader = (
    <View>
      {/* Header */}
      <View className="border-b border-gray-200 bg-white px-4 py-5 dark:border-gray-800 dark:bg-gray-900">
        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-950/50">
            <Store size={24} color="#4F46E5" />
          </View>

          <View className="flex-1">
            <Text className="text-xl font-bold text-gray-900 dark:text-white">
              Creator Premium Market
            </Text>

            <Text className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Discover premium products from Tribe creators.
            </Text>
          </View>
        </View>
      </View>

      {/* Error */}
      {error ? (
        <View className="mx-4 mb-6 mt-5 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
          <Text className="text-sm text-red-700 dark:text-red-300">
            {error}
          </Text>

          <Pressable
            onPress={() => loadProducts(!hasProducts)}
            disabled={loading}
            className="mt-4 flex-row items-center justify-center gap-2 self-start rounded-xl bg-red-600 px-4 py-2.5 disabled:opacity-60"
          >
            <RefreshCw size={16} color="#FFFFFF" />

            <Text className="text-sm font-semibold text-white">
              Try again
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Initial loading */}
      {initialLoading ? (
        <View className="px-4 py-8">
          {[1, 2, 3].map((item) => (
            <View
              key={item}
              className="mb-5 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
            >
              <View className="h-52 bg-gray-200 dark:bg-gray-800" />

              <View className="gap-3 p-5">
                <View className="h-5 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
                <View className="h-4 w-full rounded bg-gray-200 dark:bg-gray-800" />
                <View className="h-10 w-full rounded-xl bg-gray-200 dark:bg-gray-800" />
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {/* Empty state */}
      {!initialLoading && !error && !hasProducts ? (
        <View className="mx-4 mt-7 items-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 dark:border-gray-700 dark:bg-gray-900">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
            <PackageOpen size={28} color="#6B7280" />
          </View>

          <Text className="mt-5 text-lg font-semibold text-gray-900 dark:text-white">
            No premium products yet
          </Text>

          <Text className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
            Published creator premium products will appear here.
          </Text>
        </View>
      ) : null}

      {/* Product heading */}
      {hasProducts && (
        <View className="px-4 pb-5 pt-7">
          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            Explore products
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {products.length} products loaded
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <FlatList
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{
        paddingBottom: 56,
      }}
      data={initialLoading ? [] : products}
      keyExtractor={keyExtractor}
      renderItem={renderProduct}
      ListHeaderComponent={ListHeader}
      ListFooterComponent={
        !initialLoading && hasProducts ? (
          <View className="mt-5 items-center px-4">
            {nextPage ? (
              <Pressable
                onPress={() => loadProducts(false)}
                disabled={loading}
                className="min-w-44 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <ActivityIndicator
                      size="small"
                      color="#FFFFFF"
                    />

                    <Text className="text-sm font-semibold text-white">
                      Loading...
                    </Text>
                  </>
                ) : (
                  <Text className="text-sm font-semibold text-white">
                    Load more
                  </Text>
                )}
              </Pressable>
            ) : (
              <Text className="text-sm text-gray-500 dark:text-gray-400">
                You've reached the end of the marketplace.
              </Text>
            )}
          </View>
        ) : null
      }
      showsVerticalScrollIndicator={false}
    />
  );
}