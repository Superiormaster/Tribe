import {
  useEffect,
  useRef,
} from "react";

import {
  Image,
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  useVideoPlayer,
  VideoView,
} from "expo-video";

export interface AdMedia {
  media_type?: string;
  content_type?: string;
  url?: string;
  thumbnail_url?: string;
  name?: string;
}

export interface AdSize {
  width?: number;
  height?: number;
  ratio?: string;
}

export interface AdTracking {
  campaign_id?: string | number;
  publisher?: string;
  placement?: string;
  impression_event_id?: string;
  click_event_id?: string;
  impression_url?: string | null;
  click_url?: string | null;
  enabled?: boolean;
}

export interface SerializedAd {
  id?: number | string;
  campaign_id?: number | string;
  name?: string;
  description?: string;
  placement?: string;
  destination_url?: string;
  size?: AdSize;
  media?: AdMedia[];
  tracking?: AdTracking;
}

interface TribeAdCardProps {
  ad: SerializedAd;
  placement: "challenges" | "sports";
  label?: string;
  className?: string;
  minHeight?: number;
  isVisible?: boolean;
}

export default function TribeAdCard({
  ad,
  placement,
  label = "Advertisement",
  className = "",
  minHeight = 100,
  isVisible = true,
}: TribeAdCardProps) {
  const reportedRef = useRef(false);

  const tracking = ad.tracking;
  const media = ad.media?.[0];

  const mediaUrl =
    media?.url ||
    media?.thumbnail_url ||
    null;

  const width =
    Number(ad.size?.width) > 0
      ? Number(ad.size?.width)
      : 1080;

  const height =
    Number(ad.size?.height) > 0
      ? Number(ad.size?.height)
      : 1350;

  const aspectRatio = width / height;

  const clickUrl =
    tracking?.click_url ||
    ad.destination_url;

  const isVideo =
    media?.media_type === "video" ||
    media?.content_type?.startsWith("video/") === true;

  const videoPlayer = useVideoPlayer(
    mediaUrl && isVideo ? mediaUrl : null,
    (player) => {
      player.loop = true;
      player.muted = true;
    }
  );

  // Control video playback based on visibility.
  useEffect(() => {
    if (!mediaUrl || !isVideo) return;

    if (isVisible) {
      videoPlayer.play();
    } else {
      videoPlayer.pause();
    }
  }, [isVisible, mediaUrl, isVideo, videoPlayer]);

  // Reset impression tracking when the ad changes.
  useEffect(() => {
    reportedRef.current = false;
  }, [ad.id, ad.campaign_id]);

  // Track impressions after the ad remains visible for one second.
  useEffect(() => {
    if (
      !isVisible ||
      !tracking?.impression_url ||
      !tracking.impression_event_id ||
      tracking.enabled === false ||
      reportedRef.current
    ) {
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      if (cancelled || reportedRef.current) {
        return;
      }

      // Prevent duplicate attempts during this mount.
      reportedRef.current = true;

      try {
        const response = await fetch(
          tracking.impression_url!,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              campaign_id:
                tracking.campaign_id ??
                ad.campaign_id ??
                ad.id,
              event_id:
                tracking.impression_event_id,
              publisher:
                tracking.publisher || "tribe",
              placement:
                tracking.placement || placement,
            }),
          }
        );

        if (!response.ok) {
          console.warn(
            "Ad impression was not accepted:",
            response.status
          );
        }
      } catch {
        // Tracking errors must not break the feed.
      }
    }, 1000);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    isVisible,
    ad.id,
    ad.campaign_id,
    placement,
    tracking?.impression_url,
    tracking?.impression_event_id,
    tracking?.campaign_id,
    tracking?.publisher,
    tracking?.placement,
    tracking?.enabled,
  ]);

  const handleClick = async () => {
    if (!clickUrl) return;

    try {
      const supported = await Linking.canOpenURL(clickUrl);

      if (supported) {
        await Linking.openURL(clickUrl);
      }
    } catch (error: unknown) {
      console.error(
        "Unable to open advertisement destination:",
        error
      );
    }
  };

  const renderMedia = () => {
    if (mediaUrl && isVideo) {
      return (
        <View
          className="w-full overflow-hidden bg-gray-100 dark:bg-gray-800"
          style={{
            aspectRatio,
            minHeight,
          }}
        >
          <VideoView
            player={videoPlayer}
            style={{
              width: "100%",
              height: "100%",
            }}
            contentFit="cover"
            nativeControls={false}
          />
        </View>
      );
    }

    if (mediaUrl) {
      return (
        <View
          className="w-full overflow-hidden bg-gray-100 dark:bg-gray-800"
          style={{
            aspectRatio,
            minHeight,
          }}
        >
          <Image
            source={{ uri: mediaUrl }}
            accessibilityLabel={
              ad.name || "Sponsored advertisement"
            }
            resizeMode="cover"
            style={{
              width: "100%",
              height: "100%",
            }}
          />
        </View>
      );
    }

    return (
      <View
        className="w-full items-center justify-center bg-gray-100 px-4 dark:bg-gray-800"
        style={{
          aspectRatio,
          minHeight,
        }}
      >
        <Text className="text-sm text-gray-500">
          {ad.name || "Sponsored"}
        </Text>
      </View>
    );
  };

  return (
    <View
      className={[
        "w-full overflow-hidden rounded-xl",
        "border border-gray-200 bg-white",
        "dark:border-gray-800 dark:bg-gray-900",
        className,
      ].join(" ")}
      accessibilityLabel={label}
      accessibilityRole="summary"
    >
      <View className="flex-row items-center justify-between px-3 py-2">
        <Text className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
          {label}
        </Text>

        <Text className="text-xs text-gray-500">
          Sponsored
        </Text>
      </View>

      {clickUrl ? (
        <Pressable
          onPress={handleClick}
          accessibilityRole="link"
          accessibilityLabel={ad.name || "View advertiser"}
        >
          {renderMedia()}
        </Pressable>
      ) : (
        renderMedia()
      )}

      {(ad.name || ad.description) && (
        <View className="space-y-1 p-3">
          {ad.name && (
            <Text className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ad.name}
            </Text>
          )}

          {ad.description && (
            <Text
              numberOfLines={2}
              className="text-sm text-gray-600 dark:text-gray-300"
            >
              {ad.description}
            </Text>
          )}

          {clickUrl && (
            <Pressable
              onPress={handleClick}
              accessibilityRole="link"
              className="pt-1"
            >
              <Text className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                Learn more
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}