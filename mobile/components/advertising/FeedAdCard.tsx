import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
} from "react-native";

import {
  Bookmark,
  ChartNoAxesColumn,
  ExternalLink,
  MessageCircle,
  MoreHorizontal,
  Share2,
  ThumbsUp,
} from "lucide-react-native";

import {
  useVideoPlayer,
  VideoView,
} from "expo-video";

import { apiRequest } from "@/utils/api";
import { formatCount } from "@/utils/formatCount";
import { UserContext } from "@/components/UserContext";

import CampaignAdCommentsModal from "./CampaignAdCommentsModal";

type CampaignAdMedia = {
  id?: number;
  media_id?: string;
  media_type: "image" | "video";
  url?: string;
  thumbnail_url?: string;
  duration?: number | null;
};

export type CampaignAdTracking = {
  enabled?: boolean;
  impression_url?: string | null;
  click_url?: string | null;
  impression_event_id?: string | null;
  click_event_id?: string | null;
};

export type CampaignAd = {
  campaign_id: number;
  id?: number;
  request_id?: number;
  name?: string;
  description?: string;
  destination_url?: string;
  publisher?: string;
  placement?: string;
  status?: string;

  advertiser?: {
    company_name?: string;
    profile_image_url?: string | null;
  };

  creator?: {
    label?: string;
    type?: string;
  };

  media?: CampaignAdMedia[];

  likes_count?: number;
  comments_count?: number;
  shares_count?: number;
  views_count?: number;
  bookmarks_count?: number;

  is_liked?: boolean;
  is_bookmarked?: boolean;

  tracking?: CampaignAdTracking;
};

type FeedAdCardProps = {
  ad: CampaignAd;
  placement: "in_feed" | "community_feed";
  onRemove?: (campaignId: number) => void;
  savedSnapshot?: boolean;
  isVisible?: boolean;
};

export default function FeedAdCard({
  ad,
  placement,
  onRemove,
  savedSnapshot,
  isVisible = true,
}: FeedAdCardProps) {
  const { user: currentUser } = useContext(UserContext)!;

  const campaignId = Number(ad.campaign_id);

  const [liked, setLiked] = useState(Boolean(ad.is_liked));

  const [likes, setLikes] = useState(
    Math.max(0, Number(ad.likes_count) || 0)
  );

  const [bookmarked, setBookmarked] = useState(
    Boolean(ad.is_bookmarked)
  );

  const [commentsCount, setCommentsCount] = useState(
    Math.max(0, Number(ad.comments_count) || 0)
  );

  const [sharesCount, setSharesCount] = useState(
    Math.max(0, Number(ad.shares_count) || 0)
  );

  const [viewsCount, setViewsCount] = useState(
    Math.max(0, Number(ad.views_count) || 0)
  );

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [descriptionExpanded, setDescriptionExpanded] =
    useState(false);

  const [descriptionOverflows, setDescriptionOverflows] =
    useState(false);

  const viewRecordedRef = useRef(false);
  const viewRequestRef = useRef(false);

  const viewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const impressionSentRef = useRef(false);
  const impressionRequestRef = useRef(false);

  const advertiserName =
    ad.advertiser?.company_name ||
    ad.creator?.label ||
    "Advertiser";

  const media = ad.media?.[0];

  const isVideo = media?.media_type === "video";

  const videoPlayer = useVideoPlayer(
    isVideo ? media?.url || null : null,
    (player) => {
      player.loop = false;
      player.muted = false;
    }
  );

  // Synchronize interaction state when the ad changes.
  useEffect(() => {
    setLiked(Boolean(ad.is_liked));

    setLikes(
      Math.max(0, Number(ad.likes_count) || 0)
    );

    setBookmarked(Boolean(ad.is_bookmarked));

    setCommentsCount(
      Math.max(0, Number(ad.comments_count) || 0)
    );

    setSharesCount(
      Math.max(0, Number(ad.shares_count) || 0)
    );

    setViewsCount(
      Math.max(0, Number(ad.views_count) || 0)
    );
  }, [
    campaignId,
    ad.is_liked,
    ad.likes_count,
    ad.is_bookmarked,
    ad.comments_count,
    ad.shares_count,
    ad.views_count,
  ]);

  // Reset tracking when switching campaigns.
  useEffect(() => {
    viewRecordedRef.current = false;
    viewRequestRef.current = false;
    impressionSentRef.current = false;
    impressionRequestRef.current = false;
  }, [campaignId]);

  // Control video playback.
  useEffect(() => {
    if (!isVideo || !media?.url) return;

    if (isVisible) {
      videoPlayer.play();
    } else {
      videoPlayer.pause();
    }
  }, [isVisible, isVideo, media?.url, videoPlayer]);

  // Load campaign statistics.
  const loadAdStats = useCallback(async () => {
    if (!campaignId || !currentUser) return;

    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/stats/`,
        { method: "GET" }
      );

      setLikes(
        Math.max(0, Number(result.likes_count) || 0)
      );

      setCommentsCount(
        Math.max(0, Number(result.comments_count) || 0)
      );

      setSharesCount(
        Math.max(0, Number(result.shares_count) || 0)
      );

      setViewsCount(
        Math.max(0, Number(result.views_count) || 0)
      );

      setBookmarked(Boolean(result.is_bookmarked));
      setLiked(Boolean(result.is_liked));
    } catch (error: unknown) {
      console.error(
        "Failed to load campaign ad stats",
        error
      );
    }
  }, [campaignId, currentUser]);

  useEffect(() => {
    void loadAdStats();
  }, [loadAdStats]);

  // Record an ad view.
  const recordAdView = useCallback(async () => {
    if (
      !campaignId ||
      !currentUser ||
      viewRecordedRef.current ||
      viewRequestRef.current
    ) {
      return;
    }

    viewRequestRef.current = true;

    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/view/`,
        {
          method: "POST",
          data: {
            watch_time: 0,
            completed: false,
            skipped: false,
          },
        }
      );

      viewRecordedRef.current = true;

      if (result.is_new_view === true) {
        setViewsCount((count) => count + 1);
      }
    } catch (error: unknown) {
      console.error(
        "Campaign ad view recording failed",
        error
      );
    } finally {
      viewRequestRef.current = false;
    }
  }, [campaignId, currentUser]);

  // Record Superior Ads impressions.
  const recordImpression = useCallback(async () => {
    const tracking = ad.tracking;

    if (
      !campaignId ||
      !currentUser ||
      !tracking?.enabled ||
      !tracking.impression_url ||
      !tracking.impression_event_id ||
      impressionSentRef.current ||
      impressionRequestRef.current
    ) {
      return;
    }

    impressionRequestRef.current = true;

    try {
      const response = await apiRequest(
        tracking.impression_url.replace(/^\/api\//, "api/"),
        {
          method: "POST",
          data: {
            campaign_id: String(campaignId),
            event_id: tracking.impression_event_id,
            publisher: ad.publisher,
            placement,
          },
        }
      );

      if (response?.success === true) {
        impressionSentRef.current = true;
      } else {
        console.warn(
          "Superior Ads did not confirm the impression",
          response
        );
      }
    } catch (error: unknown) {
      console.error(
        "Superior Ads impression recording failed",
        error
      );
    } finally {
      impressionRequestRef.current = false;
    }
  }, [
    ad.tracking,
    ad.publisher,
    campaignId,
    currentUser,
    placement,
  ]);

  // Start tracking after one second of visibility.
  useEffect(() => {
    if (!isVisible || !currentUser || savedSnapshot) {
      return;
    }

    const impressionTimer = setTimeout(() => {
      void recordImpression();
    }, 1000);

    if (viewTimerRef.current) {
      clearTimeout(viewTimerRef.current);
    }

    viewTimerRef.current = setTimeout(() => {
      void recordAdView();
    }, 1000);

    return () => {
      clearTimeout(impressionTimer);

      if (viewTimerRef.current) {
        clearTimeout(viewTimerRef.current);
        viewTimerRef.current = null;
      }
    };
  }, [
    isVisible,
    currentUser,
    savedSnapshot,
    recordImpression,
    recordAdView,
  ]);

  // Like / unlike.
  const handleLike = async () => {
    if (!campaignId || busy) return;

    const previousLiked = liked;
    const previousLikes = likes;

    const nextLiked = !previousLiked;

    setLiked(nextLiked);

    setLikes(
      Math.max(0, previousLikes + (nextLiked ? 1 : -1))
    );

    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/like/`,
        { method: "POST" }
      );

      setLiked(!!result.liked);

      if (typeof result.likes_count === "number") {
        setLikes(result.likes_count);
      }
    } catch (error: unknown) {
      setLiked(previousLiked);
      setLikes(previousLikes);

      Alert.alert(
        "Error",
        "Failed to update ad like."
      );

      console.error("Campaign ad like failed", error);
    }
  };

  // Bookmark / remove bookmark.
  const handleBookmark = async () => {
    if (!campaignId || busy) return;

    const previous = bookmarked;

    setBookmarked(!previous);

    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/bookmark/`,
        {
          method: "POST",
          data: {
            snapshot: {
              ...ad,
              campaign_id: campaignId,
              publisher: ad.publisher || "tribe",
            },
          },
        }
      );

      setBookmarked(Boolean(result.bookmarked));
    } catch (error: unknown) {
      setBookmarked(previous);

      Alert.alert(
        "Error",
        "Failed to update bookmark."
      );

      console.error(
        "Campaign ad bookmark failed",
        error
      );
    }
  };

  // Share advertisement.
  const handleShare = async () => {
    if (!campaignId || busy) return;

    const shareUrl = ad.destination_url || "";

    try {
      const result = await Share.share({
        title: ad.name || advertiserName,
        message: [
          ad.description || "",
          shareUrl,
        ]
          .filter(Boolean)
          .join("\n\n"),
      });

      if (
        result.action === Share.dismissedAction
      ) {
        return;
      }

      const response = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/share/`,
        {
          method: "POST",
          data: {
            platform: "native",
          },
        }
      );

      if (typeof response.shares_count === "number") {
        setSharesCount(response.shares_count);
      } else {
        setSharesCount((count) => count + 1);
      }
    } catch (error: unknown) {
      console.error(
        "Campaign ad share failed",
        error
      );

      Alert.alert(
        "Error",
        "Failed to record ad share."
      );
    }
  };

  // Manual view recording.
  const handleView = async () => {
    if (!campaignId || busy) return;

    try {
      await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/view/`,
        {
          method: "POST",
          data: {
            watch_time: 0,
            completed: false,
            skipped: false,
          },
        }
      );

      setViewsCount((count) => count + 1);
    } catch (error: unknown) {
      console.error(
        "Campaign ad view failed",
        error
      );
    }
  };

  // Open the Superior Ads click-tracking redirect.
  const handleOpenDestination = async () => {
    if (!campaignId || !ad.destination_url) {
      Alert.alert(
        "Advertisement",
        "Advertisement destination is unavailable."
      );
      return;
    }

    const tracking = ad.tracking;
    const clickUrl = tracking?.click_url;

    if (!clickUrl || tracking?.enabled !== true) {
      Alert.alert(
        "Advertisement",
        "Advertisement tracking is unavailable."
      );
      return;
    }

    try {
      const apiBase = process.env.EXPO_PUBLIC_API_URL;

      const destinationUrl = new URL(
        ad.destination_url
      );

      const trackingUrl = new URL(
        clickUrl,
        apiBase || undefined
      );

      if (
        !["https:", "http:"].includes(destinationUrl.protocol) ||
        !["https:", "http:"].includes(trackingUrl.protocol)
      ) {
        Alert.alert(
          "Advertisement",
          "Invalid advertising URL."
        );
        return;
      }

      if (
        destinationUrl.username ||
        destinationUrl.password ||
        trackingUrl.username ||
        trackingUrl.password
      ) {
        Alert.alert(
          "Advertisement",
          "Invalid advertising URL."
        );
        return;
      }

      await Linking.openURL(trackingUrl.toString());
    } catch (error: unknown) {
      console.error("Unable to open advertisement", {
        error,
        clickUrl,
        destinationUrl: ad.destination_url,
      });

      Alert.alert(
        "Advertisement",
        "Unable to open advertisement."
      );
    }
  };

  if (
    !campaignId ||
    ad.publisher !== "tribe" ||
    (!savedSnapshot && ad.status !== "active")
  ) {
    return null;
  }

  return (
    <View
      className="relative space-y-4 border-b-4 border-gray-600 bg-white p-4 shadow-sm dark:bg-gray-900"
      accessibilityLabel="Sponsored advertisement"
    >
      {/* Advertiser header */}

      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-600">
          {ad.advertiser?.profile_image_url ? (
            <Image
              source={{
                uri: ad.advertiser.profile_image_url,
              }}
              accessibilityLabel={`${advertiserName} profile`}
              className="h-full w-full rounded-full"
              resizeMode="cover"
            />
          ) : (
            <Text className="font-bold text-white">
              {advertiserName.slice(0, 2).toUpperCase()}
            </Text>
          )}
        </View>

        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="font-bold text-gray-900 dark:text-gray-100"
          >
            {advertiserName}
          </Text>

          <View className="flex-row items-center gap-2">
            <Text className="text-xs text-gray-500">
              Sponsored
            </Text>

            <Text className="text-xs text-gray-500">
              ·
            </Text>

            <Text className="text-xs text-gray-500">
              Advertisement
            </Text>
          </View>
        </View>

        {/* Advertisement menu */}

        <View className="relative">
          <Pressable
            onPress={() => setMenuOpen((open) => !open)}
            accessibilityRole="button"
            accessibilityLabel="Advertisement options"
            className="rounded-full p-2"
          >
            <MoreHorizontal
              size={20}
              color="#6B7280"
            />
          </Pressable>

          {menuOpen && (
            <View className="absolute right-0 top-10 z-50 w-44 rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800">
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  onRemove?.(campaignId);
                }}
                className="px-3 py-3"
              >
                <Text className="text-sm text-gray-700 dark:text-gray-200">
                  Hide this ad
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {/* Ad name */}

      {ad.name && (
        <Text className="font-semibold text-gray-900 dark:text-gray-100">
          {ad.name}
        </Text>
      )}

      {/* Ad description */}

      {ad.description && (
        <View>
          <Text
            numberOfLines={descriptionExpanded ? undefined : 3}
            onTextLayout={(event) => {
              if (!descriptionExpanded) {
                setDescriptionOverflows(
                  event.nativeEvent.lines.length > 3
                );
              }
            }}
            className="text-sm leading-5 text-gray-600 dark:text-gray-300"
          >
            {ad.description}
          </Text>

          {(descriptionOverflows || descriptionExpanded) && (
            <Pressable
              onPress={() =>
                setDescriptionExpanded((expanded) => !expanded)
              }
              accessibilityRole="button"
              accessibilityState={{
                expanded: descriptionExpanded,
              }}
              className="mt-1"
            >
              <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                {descriptionExpanded ? "Less" : "More"}
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Creative */}

      {media && (
        <View className="overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800">
          {media.media_type === "image" ? (
            <Pressable
              onPress={handleOpenDestination}
              accessibilityRole="button"
              accessibilityLabel={`Visit advertiser: ${ad.name || advertiserName}`}
            >
              <Image
                source={{
                  uri: media.url || media.thumbnail_url || "",
                }}
                accessibilityLabel={
                  ad.name || "Sponsored content"
                }
                resizeMode="cover"
                style={{
                  width: "100%",
                  maxHeight: 520,
                  aspectRatio: 1,
                }}
              />
            </Pressable>
          ) : (
            <View className="relative">
              {media.url ? (
                <VideoView
                  player={videoPlayer}
                  style={{
                    width: "100%",
                    height: 250,
                    backgroundColor: "#000",
                  }}
                  contentFit="contain"
                  nativeControls
                />
              ) : media.thumbnail_url ? (
                <Image
                  source={{ uri: media.thumbnail_url }}
                  resizeMode="contain"
                  style={{
                    width: "100%",
                    height: 250,
                  }}
                />
              ) : null}

              <Pressable
                onPress={handleOpenDestination}
                accessibilityRole="button"
                accessibilityLabel="Visit advertiser"
                className="absolute right-3 top-3 flex-row items-center rounded-full bg-black/70 px-3 py-2"
              >
                <Text className="mr-1 text-xs font-semibold text-white">
                  Visit advertiser
                </Text>

                <ExternalLink
                  size={12}
                  color="#FFFFFF"
                />
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* Destination CTA */}

      {ad.destination_url && (
        <Pressable
          onPress={handleOpenDestination}
          accessibilityRole="button"
          className="flex-row items-center justify-between gap-3 rounded-lg bg-indigo-600 px-4 py-3"
        >
          <Text
            numberOfLines={1}
            className="flex-1 font-semibold text-white"
          >
            Learn more
          </Text>

          <ExternalLink
            size={16}
            color="#FFFFFF"
          />
        </Pressable>
      )}

      {/* Campaign interactions */}

      <View className="flex-row flex-wrap items-center gap-x-6 gap-y-4 border-t border-gray-100 pt-3 dark:border-gray-800">
        <Pressable
          onPress={handleLike}
          accessibilityRole="button"
          accessibilityLabel={
            liked
              ? "Unlike advertisement"
              : "Like advertisement"
          }
          className="flex-row items-center"
        >
          <ThumbsUp
            size={16}
            color={liked ? "#2563EB" : "#6B7280"}
            fill={liked ? "#2563EB" : "transparent"}
          />

          {likes > 0 && (
            <Text
              className={`ml-1 text-xs font-medium ${
                liked ? "text-blue-600" : "text-gray-500"
              }`}
            >
              {formatCount(likes)}
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => setCommentsOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="View advertisement comments"
          className="flex-row items-center"
        >
          <MessageCircle
            size={16}
            color="#6B7280"
          />

          {commentsCount > 0 && (
            <Text className="ml-1 text-xs font-medium text-gray-500">
              {formatCount(commentsCount)}
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={handleShare}
          accessibilityRole="button"
          accessibilityLabel="Share advertisement"
          className="flex-row items-center"
        >
          <Share2
            size={16}
            color="#6B7280"
          />

          {sharesCount > 0 && (
            <Text className="ml-1 text-xs font-medium text-gray-500">
              {formatCount(sharesCount)}
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={handleBookmark}
          accessibilityRole="button"
          accessibilityLabel={
            bookmarked
              ? "Remove advertisement bookmark"
              : "Bookmark advertisement"
          }
          className="flex-row items-center"
        >
          <Bookmark
            size={16}
            color={bookmarked ? "#2563EB" : "#6B7280"}
            fill={bookmarked ? "#2563EB" : "transparent"}
          />
        </Pressable>

        <View className="flex-row items-center">
          <ChartNoAxesColumn
            size={16}
            color="#6B7280"
          />

          {viewsCount > 0 && (
            <Text className="ml-1 text-xs text-gray-500">
              {formatCount(viewsCount)}
            </Text>
          )}
        </View>
      </View>

      {/* Comments modal */}

      {commentsOpen && (
        <CampaignAdCommentsModal
          campaignId={campaignId}
          user={currentUser}
          onClose={() => setCommentsOpen(false)}
          onCommentsCountChange={setCommentsCount}
        />
      )}
    </View>
  );
}