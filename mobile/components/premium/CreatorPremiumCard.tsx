import React, { useEffect, useState } from "react";
import {
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";

import AppLink from "@/components/AppLink";
import type { CreatorPremium } from "@/lib/premium/types";

interface CreatorPremiumCardProps {
  premium: CreatorPremium;
  onPublish?: (premium: CreatorPremium) => void;
  publishing?: boolean;
}

export default function CreatorPremiumCard({
  premium,
  onPublish,
  publishing = false,
}: CreatorPremiumCardProps) {
  const isPublished = premium.status === "published";
  const isArchived = premium.status === "archived";

  const formattedPrice = Number(
    premium.price || 0
  ).toLocaleString();

  const videoUrl = premium.video_media?.original_url || null;

  const videoThumbnail =
    premium.video_media?.thumbnail_url || null;

  const coverUrl =
    premium.cover_media?.thumbnail_url ||
    premium.cover_media?.original_url ||
    premium.cover_image ||
    null;

  const hasVideo = Boolean(videoUrl);
  const hasCover = Boolean(coverUrl);

  const [videoReady, setVideoReady] = useState(false);

  const videoPlayer = useVideoPlayer(videoUrl, (player) => {
    player.loop = false;
  });

  useEffect(() => {
    setVideoReady(false);
  }, [videoUrl]);

  const statusClasses = isPublished
    ? "bg-green-100 dark:bg-green-950/40"
    : isArchived
      ? "bg-gray-100 dark:bg-gray-800"
      : "bg-amber-100 dark:bg-amber-950/40";

  const statusTextClasses = isPublished
    ? "text-green-700 dark:text-green-400"
    : isArchived
      ? "text-gray-600 dark:text-gray-400"
      : "text-amber-700 dark:text-amber-400";

  return (
    <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      {/* Media */}
      <View className="relative aspect-[16/8] overflow-hidden bg-gray-100 dark:bg-gray-800">
        {hasVideo ? (
          <>
            <VideoView
              player={videoPlayer}
              nativeControls
              contentFit="cover"
              allowsFullscreen
              className="h-full w-full"
              onFirstFrameRender={() => setVideoReady(true)}
            />

            {!videoReady && videoThumbnail ? (
              <Image
                source={{ uri: videoThumbnail }}
                resizeMode="cover"
                className="absolute inset-0 h-full w-full"
              />
            ) : null}
          </>
        ) : hasCover ? (
          <Image
            source={{ uri: coverUrl! }}
            resizeMode="cover"
            accessibilityLabel={premium.title}
            className="h-full w-full"
          />
        ) : (
          <View className="h-full w-full items-center justify-center">
            <Text className="text-sm text-gray-400 dark:text-gray-500">
              No cover image
            </Text>
          </View>
        )}
      </View>

      <View className="p-5">
        {/* Title and status */}
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className="text-base font-semibold text-gray-900 dark:text-white"
            >
              {premium.title}
            </Text>

            <Text className="mt-1 text-xs capitalize text-gray-500 dark:text-gray-400">
              {premium.premium_type}
            </Text>
          </View>

          <View
            className={`shrink-0 rounded-full px-2.5 py-1 ${statusClasses}`}
          >
            <Text
              className={`text-xs font-medium ${statusTextClasses}`}
            >
              {premium.status}
            </Text>
          </View>
        </View>

        {/* Description */}
        {premium.description ? (
          <Text
            numberOfLines={2}
            className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400"
          >
            {premium.description}
          </Text>
        ) : null}

        {/* Price and creation date */}
        <View className="mt-4 flex-row items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
          <View className="flex-1">
            <Text className="text-xs text-gray-500 dark:text-gray-400">
              Price
            </Text>

            <Text className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {premium.currency} {formattedPrice}
            </Text>
          </View>

          <View className="flex-1 items-end">
            <Text className="text-xs text-gray-500 dark:text-gray-400">
              Created
            </Text>

            <Text className="mt-1 text-xs text-gray-700 dark:text-gray-300">
              {premium.created_at
                ? new Date(premium.created_at).toLocaleDateString()
                : "—"}
            </Text>
          </View>
        </View>

        {/* Manage and Edit */}
        <View className="mt-5 flex-row gap-2">
          <View className="flex-1">
            <AppLink
              href={`/main/premium/creator/${premium.id}`}
              className="items-center justify-center rounded-xl border border-gray-300 px-4 py-2.5 dark:border-gray-700"
            >
              <Text className="text-center text-sm font-medium text-gray-700 dark:text-gray-300">
                Manage
              </Text>
            </AppLink>
          </View>

          <View className="flex-1">
            <AppLink
              href={`/main/premium/creator/${premium.id}/edit`}
              className="items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 active:bg-indigo-700"
            >
              <Text className="text-center text-sm font-semibold text-white">
                Edit
              </Text>
            </AppLink>
          </View>
        </View>

        {/* Publish */}
        {!isPublished && !isArchived && onPublish ? (
          <Pressable
            onPress={() => onPublish(premium)}
            disabled={publishing}
            accessibilityRole="button"
            className="mt-2 w-full items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 active:bg-indigo-100 disabled:opacity-60 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:active:bg-indigo-950/50"
          >
            <Text className="text-sm font-semibold text-indigo-700 dark:text-indigo-400">
              {publishing ? "Publishing..." : "Publish premium"}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}