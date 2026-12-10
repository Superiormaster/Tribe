import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";

import { useVideoPlayer, VideoView } from "expo-video";

import AppLink from "@/components/AppLink";
import { useNavigation } from "@/utils/useNavigation";

import { apiRequest } from "@/utils/api";
import type { CreatorPremium } from "@/lib/premium/types";

import {
  Crown,
  ArrowLeft,
  PackageOpen,
  LockKeyhole,
  RefreshCw,
} from "lucide-react-native";

type AccessStatus =
  | "checking"
  | "has_access"
  | "no_access"
  | "error";

interface PremiumProductCardProps {
  premium: CreatorPremium;
  accessStatus: AccessStatus;
  onRetry: (premiumId: number) => void;
}

function PremiumProductCard({
  premium,
  accessStatus,
  onRetry,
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

  const hasVideo = Boolean(videoUrl);
  const hasCover = Boolean(coverUrl);

  const formattedPrice = Number(
    premium.price || 0
  ).toLocaleString();

  const checkingAccess = accessStatus === "checking";
  const canView = accessStatus === "has_access";
  const accessCheckFailed = accessStatus === "error";

  const videoPlayer = useVideoPlayer(
    videoUrl ? { uri: videoUrl } : null,
    (player) => {
      player.loop = false;
    }
  );

  return (
    <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      {/* Product media */}
      <View className="aspect-[16/8] w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
        {hasVideo ? (
          <VideoView
            player={videoPlayer}
            style={{
              width: "100%",
              height: "100%",
            }}
            contentFit="cover"
            nativeControls
          />
        ) : hasCover ? (
          <Image
            source={{ uri: coverUrl! }}
            accessibilityLabel={premium.title}
            resizeMode="cover"
            className="h-full w-full"
          />
        ) : (
          <View className="h-full w-full items-center justify-center">
            <Crown size={32} color="#9CA3AF" />
          </View>
        )}
      </View>

      <View className="p-5">
        {/* Product title and badge */}
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={2}
              className="text-base font-semibold text-gray-900 dark:text-white"
            >
              {premium.title}
            </Text>

            <Text className="mt-1 text-xs capitalize text-gray-500 dark:text-gray-400">
              {premium.premium_type}
            </Text>
          </View>

          <View className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/40">
            <Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
              Premium
            </Text>
          </View>
        </View>

        {/* Description */}
        {premium.description ? (
          <Text
            numberOfLines={3}
            className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400"
          >
            {premium.description}
          </Text>
        ) : null}

        {/* Price and access action */}
        <View className="mt-5 border-t border-gray-100 pt-4 dark:border-gray-800">
          <View className="flex-row items-end justify-between gap-3">
            <View className="min-w-0 flex-1">
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Price
              </Text>

              <Text className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                {premium.currency} {formattedPrice}
              </Text>
            </View>

            {/* Checking access */}
            {checkingAccess ? (
              <View className="flex-row items-center gap-2 rounded-xl bg-gray-200 px-4 py-2.5 dark:bg-gray-800">
                <ActivityIndicator size="small" color="#6B7280" />

                <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                  Checking
                </Text>
              </View>
            ) : null}

            {/* Already has access */}
            {canView ? (
              <AppLink
                href={`/main/premium/creator/detail/${premium.id}`}
                className="rounded-xl bg-indigo-600 px-4 py-2.5"
              >
                <Text className="text-sm font-semibold text-white">
                  View product
                </Text>
              </AppLink>
            ) : null}

            {/* No access */}
            {accessStatus === "no_access" ? (
              <AppLink
                href={`/main/premium/creator/checkout/${premium.id}`}
                className="flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5"
              >
                <LockKeyhole size={15} color="#FFFFFF" />

                <Text className="text-sm font-semibold text-white">
                  Buy premium
                </Text>
              </AppLink>
            ) : null}

            {/* Access check failed */}
            {accessCheckFailed ? (
              <Pressable
                onPress={() => onRetry(premium.id)}
                className="flex-row items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 dark:border-gray-700"
              >
                <RefreshCw size={15} color="#9CA3AF" />

                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Retry
                </Text>
              </Pressable>
            ) : null}
          </View>

          {accessCheckFailed ? (
            <Text className="mt-3 text-xs leading-5 text-red-600 dark:text-red-400">
              We couldn't verify your access. Please try again.
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export default function CreatorPublicPremiumPage() {
  const { username: usernameParam } =
    useLocalSearchParams<{ username?: string }>();

  const username = Array.isArray(usernameParam)
    ? usernameParam[0] || ""
    : usernameParam || "";

  const [premiums, setPremiums] = useState<CreatorPremium[]>([]);

  const [accessStatuses, setAccessStatuses] = useState<
    Record<number, AccessStatus>
  >({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { back } = useNavigation();

  // Check whether the current user can access a product.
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

        const hasAccess =
          data?.has_access ??
          data?.hasAccess ??
          data?.has_purchased ??
          data?.access;

        if (typeof hasAccess !== "boolean") {
          throw new Error(
            "The access endpoint returned an unexpected response."
          );
        }

        setAccessStatuses((previous) => ({
          ...previous,
          [premiumId]: hasAccess
            ? "has_access"
            : "no_access",
        }));
      } catch (err: unknown) {
        console.error(
          `Failed to check access for premium product ${premiumId}:`,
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

  // Load published products for this creator.
  const loadPremiums = useCallback(async () => {
    if (!username) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await apiRequest(
        `api/wallets/creator-premium/?creator=${encodeURIComponent(
          username
        )}`
      );

      const products: CreatorPremium[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : [];

      setPremiums(products);

      // Initialize access states.
      const initialStatuses: Record<number, AccessStatus> = {};

      products.forEach((premium) => {
        initialStatuses[premium.id] = "checking";
      });

      setAccessStatuses(initialStatuses);

      // Check access for all products in parallel.
      await Promise.all(
        products.map((premium) =>
          checkProductAccess(premium.id)
        )
      );
    } catch (err: unknown) {
      console.error(
        "Failed to load creator premium products:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load this creator's premium products."
      );
    } finally {
      setLoading(false);
    }
  }, [username, checkProductAccess]);

  useEffect(() => {
    loadPremiums();
  }, [loadPremiums]);

  const creatorName =
    premiums[0]?.creator_username || username;

  return (
    <ScrollView
      className="mb-14 flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{ paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <View className="mx-auto w-full max-w-6xl flex-row items-center gap-3 px-4 py-4">
          <Pressable
            onPress={back}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            className="h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 dark:border-gray-700"
          >
            <ArrowLeft size={20} color="#6B7280" />
          </Pressable>

          <View className="min-w-0 flex-1">
            <View className="flex-row items-center gap-2">
              <Crown size={20} color="#4F46E5" />

              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Creator Premium
              </Text>
            </View>

            {username ? (
              <Text
                numberOfLines={1}
                className="mt-0.5 text-sm text-gray-500 dark:text-gray-400"
              >
                @{username}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      <View className="mx-auto w-full max-w-6xl px-4 py-6">
        {/* Creator heading */}
        <View className="mb-8 flex-row items-center gap-3">
          <View className="h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950/50">
            <Crown size={24} color="#4F46E5" />
          </View>

          <View className="min-w-0 flex-1">
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
              {creatorName}
            </Text>

            <Text className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Explore this creator's premium products.
            </Text>
          </View>
        </View>

        {/* Loading error */}
        {error ? (
          <View className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
            <Text className="text-sm leading-6 text-red-700 dark:text-red-300">
              {error}
            </Text>

            <Pressable
              onPress={loadPremiums}
              className="mt-4 self-start rounded-xl bg-red-600 px-4 py-2.5"
            >
              <Text className="text-sm font-semibold text-white">
                Try again
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Loading skeletons */}
        {loading ? (
          <View className="gap-5">
            {[1, 2, 3].map((item) => (
              <View
                key={item}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
              >
                <View className="aspect-[16/8] animate-pulse bg-gray-200 dark:bg-gray-800" />

                <View className="gap-3 p-5">
                  <View className="h-5 w-2/3 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

                  <View className="h-4 w-full animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

                  <View className="h-4 w-1/2 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

                  <View className="h-10 w-full animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {/* Empty state */}
        {!loading && !error && premiums.length === 0 ? (
          <View className="items-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 dark:border-gray-700 dark:bg-gray-900">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
              <PackageOpen size={28} color="#6B7280" />
            </View>

            <Text className="mt-5 text-lg font-semibold text-gray-900 dark:text-white">
              No premium products yet
            </Text>

            <Text className="mt-2 max-w-md text-center text-sm leading-6 text-gray-600 dark:text-gray-400">
              This creator has not published any premium products yet.
            </Text>
          </View>
        ) : null}

        {/* Product list */}
        {!loading && !error && premiums.length > 0 ? (
          <View>
            <View className="mb-5">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Premium products
              </Text>

              <Text className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                {premiums.length}{" "}
                {premiums.length === 1 ? "product" : "products"}{" "}
                available
              </Text>
            </View>

            <View className="gap-5">
              {premiums.map((premium) => (
                <PremiumProductCard
                  key={premium.id}
                  premium={premium}
                  accessStatus={
                    accessStatuses[premium.id] || "checking"
                  }
                  onRetry={checkProductAccess}
                />
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}