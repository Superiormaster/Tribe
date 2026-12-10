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
  Modal,
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
} from "react-native";

import {
  useVideoPlayer,
  VideoView,
} from "expo-video";

import {
  Bookmark,
  ExternalLink,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Share2,
  Volume2,
  VolumeX,
  Eye,
} from "lucide-react-native";

import { apiRequest } from "@/utils/api";
import { formatCount } from "@/utils/formatCount";
import { UserContext } from "@/components/UserContext";

import CampaignAdCommentsModal from "@/components/advertising/CampaignAdCommentsModal";
import type { CampaignAd } from "@/components/advertising/FeedAdCard";

type ReelAdTracking = {
  enabled?: boolean;
  impression_url?: string;
  impression_event_id?: string;
  click_url?: string;
};

type ReelCampaignAd = CampaignAd & {
  tracking?: ReelAdTracking;
};

interface ReelAdItemProps {
  ad: ReelCampaignAd;
  index: number;

  onRemove?: (campaignId: number) => void;
  savedSnapshot?: boolean;

  muted?: boolean;
  onToggleMute?: () => void;

  /**
   * Pass this from the parent FlatList's viewability callback.
   * Only the currently visible reel should receive true.
   */
  isVisible?: boolean;
}

export default function ReelAdItem({
  ad,
  index,
  onRemove,
  savedSnapshot = false,
  muted = true,
  onToggleMute,
  isVisible = false,
}: ReelAdItemProps) {
  const { user: currentUser } = useContext(UserContext)!;

  const campaignId = Number(ad.campaign_id);
  const media = ad.media?.[0];

  const isVideo = media?.media_type === "video";
  const videoUri = isVideo ? media?.url : undefined;

  const impressionSentRef = useRef(false);
  const impressionRequestRef = useRef(false);

  const viewSentRef = useRef(false);
  const viewRequestRef = useRef(false);

  const visibleTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const watchStartedAtRef = useRef<number | null>(null);
  const watchTimeRef = useRef(0);

  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);

  const [descriptionExpanded, setDescriptionExpanded] =
    useState(false);

  const [descriptionOverflows, setDescriptionOverflows] =
    useState(false);

  const [liked, setLiked] = useState(Boolean(ad.is_liked));
  const [likes, setLikes] = useState(
    Number(ad.likes_count ?? 0)
  );

  const [bookmarked, setBookmarked] = useState(
    Boolean(ad.is_bookmarked)
  );

  const [commentsCount, setCommentsCount] = useState(
    Number(ad.comments_count ?? 0)
  );

  const [sharesCount, setSharesCount] = useState(
    Number(ad.shares_count ?? 0)
  );

  const [viewsCount, setViewsCount] = useState(
    Number(ad.views_count ?? 0)
  );

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const advertiserName =
    ad.advertiser?.company_name ||
    ad.creator?.label ||
    "Advertiser";

  /*
   * Native video player.
   */
  const videoPlayer = useVideoPlayer(
    videoUri || null,
    (player) => {
      player.loop = true;
      player.muted = muted;
    }
  );

  /*
   * Keep local interaction state synchronized with refreshed
   * campaign data from the parent.
   */
  useEffect(() => {
    setLiked(Boolean(ad.is_liked));
    setLikes(Number(ad.likes_count ?? 0));

    setBookmarked(Boolean(ad.is_bookmarked));

    setCommentsCount(Number(ad.comments_count ?? 0));
    setSharesCount(Number(ad.shares_count ?? 0));
    setViewsCount(Number(ad.views_count ?? 0));
  }, [
    campaignId,
    ad.is_liked,
    ad.likes_count,
    ad.is_bookmarked,
    ad.comments_count,
    ad.shares_count,
    ad.views_count,
  ]);

  /*
   * Keep the native player muted state synchronized.
   */
  useEffect(() => {
    videoPlayer.muted = muted;
  }, [videoPlayer, muted]);

  /*
   * Fetch authoritative interaction statistics.
   */
  const loadAdStats = useCallback(async () => {
    if (!campaignId || !currentUser || savedSnapshot) return;

    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/stats/`,
        {
          method: "GET",
        }
      );

      setLikes(Math.max(0, Number(result.likes_count) || 0));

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
        "Failed to load reels advertisement statistics",
        error
      );
    }
  }, [campaignId, currentUser, savedSnapshot]);

  useEffect(() => {
    void loadAdStats();
  }, [loadAdStats]);

  /*
   * Start or pause the video based on FlatList visibility.
   */
  useEffect(() => {
    if (!isVideo || !videoUri) return;

    if (isVisible) {
      try {
        videoPlayer.play();
      } catch {
        // Playback may not be immediately available.
      }
    } else {
      videoPlayer.pause();

      watchStartedAtRef.current = null;
    }
  }, [isVisible, isVideo, videoUri, videoPlayer]);

  /*
   * Record a separate Superior Ads impression.
   */
  const recordImpression = useCallback(async () => {
    const tracking = ad.tracking;

    if (
      savedSnapshot ||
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
            placement: "reels",
          },
        }
      );

      if (response?.success === true) {
        impressionSentRef.current = true;
      }
    } catch (error: unknown) {
      console.error(
        "Reels advertisement impression failed",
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
    savedSnapshot,
  ]);

  /*
   * Record Tribe engagement view.
   */
  const recordAdView = useCallback(async () => {
    if (
      !campaignId ||
      !currentUser ||
      viewSentRef.current ||
      viewRequestRef.current
    ) {
      return;
    }

    viewRequestRef.current = true;

    const watchTime = Math.max(
      0,
      Math.floor(watchTimeRef.current)
    );

    const completed =
      videoPlayer.duration > 0 &&
      videoPlayer.currentTime >= videoPlayer.duration - 0.5;

    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/view/`,
        {
          method: "POST",
          data: {
            watch_time: watchTime,
            completed,
            skipped: watchTime < 3,
          },
        }
      );

      viewSentRef.current = true;

      if (result?.is_new_view === true) {
        setViewsCount((count) => count + 1);
      }
    } catch (error: unknown) {
      console.error(
        "Reels advertisement view recording failed",
        error
      );
    } finally {
      viewRequestRef.current = false;
    }
  }, [campaignId, currentUser, videoPlayer]);

  /*
   * Wait until the ad has remained visible before recording
   * its impression and engagement view.
   */
  useEffect(() => {
    if (!isVisible || !currentUser || savedSnapshot) {
      return;
    }

    visibleTimerRef.current = setTimeout(() => {
      void recordImpression();
      void recordAdView();
    }, 1000);

    return () => {
      if (visibleTimerRef.current) {
        clearTimeout(visibleTimerRef.current);
        visibleTimerRef.current = null;
      }
    };
  }, [
    isVisible,
    currentUser,
    savedSnapshot,
    recordImpression,
    recordAdView,
  ]);

  /*
   * Track video watch time.
   */
  useEffect(() => {
    if (!isVideo || !isVisible || !playing) {
      watchStartedAtRef.current = null;
      return;
    }

    watchStartedAtRef.current = Date.now();

    return () => {
      if (watchStartedAtRef.current !== null) {
        const elapsed =
          (Date.now() - watchStartedAtRef.current) / 1000;

        watchTimeRef.current += elapsed;
        watchStartedAtRef.current = null;
      }
    };
  }, [isVideo, isVisible, playing]);

  /*
   * Update video progress and playback state.
   */
  useEffect(() => {
    if (!isVideo || !videoUri) return;

    const interval = setInterval(() => {
      const duration = videoPlayer.duration;
      const currentTime = videoPlayer.currentTime;

      if (duration > 0) {
        setVideoDuration(duration);

        setProgress(
          Math.min(100, Math.max(0, (currentTime / duration) * 100))
        );
      }

      setPlaying(videoPlayer.playing);
    }, 250);

    return () => clearInterval(interval);
  }, [isVideo, videoUri, videoPlayer]);

  /*
   * Like campaign.
   */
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
        {
          method: "POST",
        }
      );

      setLiked(Boolean(result.liked));

      if (typeof result.likes_count === "number") {
        setLikes(result.likes_count);
      }
    } catch (error: unknown) {
      setLiked(previousLiked);
      setLikes(previousLikes);

      Alert.alert("Error", "Failed to update ad like.");

      console.error(
        "Reels advertisement like failed",
        error
      );
    }
  };

  /*
   * Bookmark campaign.
   */
  const handleBookmark = async () => {
    if (!campaignId || busy) return;

    const previous = bookmarked;

    setBookmarked(!previous);

    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/bookmark/`,
        {
          method: "POST",
          data: previous
            ? {}
            : {
                snapshot: {
                  ...ad,
                  campaign_id: campaignId,
                  publisher: ad.publisher || "tribe",
                  media: ad.media || [],
                },
              },
        }
      );

      setBookmarked(Boolean(result.bookmarked));

      Alert.alert(
        "Success",
        result.bookmarked
          ? "Advertisement saved."
          : "Bookmark removed."
      );
    } catch (error: unknown) {
      setBookmarked(previous);

      Alert.alert("Error", "Failed to update bookmark.");

      console.error(
        "Reels advertisement bookmark failed",
        error
      );
    }
  };

  /*
   * Share campaign using the native share sheet.
   */
  const handleShare = async () => {
    if (!campaignId || busy) return;

    const shareUrl = ad.destination_url || "";

    if (!shareUrl) {
      Alert.alert(
        "Sharing unavailable",
        "This advertisement has no share destination."
      );
      return;
    }

    try {
      await Share.share({
        title: ad.name || advertiserName,
        message: [
          ad.description || "",
          shareUrl,
        ]
          .filter(Boolean)
          .join("\n\n"),
        url: shareUrl,
      });

      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/share/`,
        {
          method: "POST",
          data: {
            platform: "native",
          },
        }
      );

      if (typeof result.shares_count === "number") {
        setSharesCount(result.shares_count);
      } else {
        setSharesCount((count) => count + 1);
      }
    } catch (error: unknown) {
      console.error(
        "Reels advertisement share failed",
        error
      );

      Alert.alert("Error", "Failed to record ad share.");
    }
  };

  /*
   * Safely open a saved destination or Superior Ads tracking URL.
   */
  const handleOpenDestination = async () => {
    if (!campaignId) {
      Alert.alert("Unavailable", "Advertisement is unavailable.");
      return;
    }

    /*
     * Saved snapshots can open their original destination
     * without relying on an active campaign.
     */
    if (savedSnapshot) {
      if (!ad.destination_url) {
        Alert.alert(
          "Unavailable",
          "Advertisement destination is unavailable."
        );
        return;
      }

      try {
        const destination = new URL(ad.destination_url);

        if (
          !["https:", "http:"].includes(destination.protocol) ||
          destination.username ||
          destination.password
        ) {
          Alert.alert(
            "Invalid destination",
            "This advertising destination is not valid."
          );
          return;
        }

        await Linking.openURL(destination.toString());
      } catch (error: unknown) {
        console.error(
          "Invalid saved advertisement destination",
          error
        );

        Alert.alert(
          "Error",
          "Unable to open advertisement."
        );
      }

      return;
    }

    /*
     * Live advertisements must use Superior Ads click tracking.
     */
    const tracking = ad.tracking;
    const clickUrl = tracking?.click_url;

    if (!clickUrl || tracking?.enabled !== true) {
      Alert.alert(
        "Unavailable",
        "Advertisement tracking is unavailable."
      );
      return;
    }

    try {
      const apiBase = process.env.EXPO_PUBLIC_API_URL;

      if (!apiBase) {
        throw new Error("API base URL is not configured.");
      }

      const trackingDestination = new URL(
        clickUrl,
        apiBase
      );

      const apiOrigin = new URL(apiBase).origin;

      if (
        trackingDestination.origin !== apiOrigin ||
        trackingDestination.username ||
        trackingDestination.password ||
        !["https:", "http:"].includes(
          trackingDestination.protocol
        )
      ) {
        Alert.alert(
          "Invalid tracking URL",
          "This advertising tracking URL is not valid."
        );
        return;
      }

      await Linking.openURL(
        trackingDestination.toString()
      );
    } catch (error: unknown) {
      console.error(
        "Invalid Reel ad click-tracking URL",
        error
      );

      Alert.alert(
        "Error",
        "Unable to open advertisement."
      );
    }
  };

  /*
   * Toggle video playback.
   */
  const handleVideoPress = () => {
    if (!isVideo) return;

    if (videoPlayer.playing) {
      videoPlayer.pause();
    } else {
      videoPlayer.play();
    }
  };

  /*
   * Validate campaign payload.
   */
  if (
    !campaignId ||
    ad.publisher !== "tribe" ||
    (!savedSnapshot && ad.status !== "active") ||
    !media ||
    !(media.url || media.thumbnail_url)
  ) {
    return null;
  }

  return (
    <View
      className="relative w-full flex-shrink-0 overflow-hidden bg-black"
      style={{ height: "100%" }}
    >
      {/* Background creative */}

      {isVideo && videoUri ? (
        <Pressable
          onPress={handleVideoPress}
          className="absolute inset-0"
        >
          <VideoView
            player={videoPlayer}
            style={{
              width: "100%",
              height: "100%",
            }}
            contentFit="cover"
            nativeControls={false}
            allowsFullscreen={false}
          />
        </Pressable>
      ) : (
        <Image
          source={{
            uri: media.url || media.thumbnail_url || "",
          }}
          resizeMode="contain"
          className="absolute inset-0 h-full w-full"
        />
      )}

      {/* Readability gradient replacement */}

      <View
        pointerEvents="none"
        className="absolute inset-0"
        style={{
          backgroundColor: "rgba(0,0,0,0.18)",
        }}
      />

      <View
        pointerEvents="none"
        className="absolute bottom-0 left-0 right-0 h-2/3"
        style={{
          backgroundColor: "transparent",
          opacity: 0.9,
        }}
      />

      {/* Top advertiser information */}

      <View className="absolute left-4 right-4 top-5 z-20 flex-row items-center gap-3">
        <View className="h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-600">
          {ad.advertiser?.profile_image_url ? (
            <Image
              source={{
                uri: ad.advertiser.profile_image_url,
              }}
              className="h-full w-full rounded-full"
              resizeMode="cover"
            />
          ) : (
            <Text className="text-sm font-bold text-white">
              {advertiserName.slice(0, 2).toUpperCase()}
            </Text>
          )}
        </View>

        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-sm font-bold text-white"
          >
            {advertiserName}
          </Text>

          <Text className="text-xs text-white/75">
            Sponsored · Advertisement
          </Text>
        </View>
      </View>

      {/* Right-side campaign actions */}

      <View className="absolute bottom-6 right-3 z-20 items-center gap-4">
        {/* Like */}

        <Pressable
          onPress={() => void handleLike()}
          className="items-center gap-1"
          accessibilityLabel={
            liked ? "Unlike advertisement" : "Like advertisement"
          }
        >
          <View className="rounded-full bg-black/40 p-2">
            <Heart
              size={28}
              color={liked ? "#EF4444" : "#FFFFFF"}
              fill={liked ? "#EF4444" : "transparent"}
            />
          </View>

          {likes > 0 && (
            <Text className="text-xs font-medium text-white">
              {formatCount(likes)}
            </Text>
          )}
        </Pressable>

        {/* Comments */}

        <Pressable
          onPress={() => setCommentsOpen(true)}
          className="items-center gap-1"
          accessibilityLabel="View advertisement comments"
        >
          <View className="rounded-full bg-black/40 p-2">
            <MessageCircle size={28} color="#FFFFFF" />
          </View>

          {commentsCount > 0 && (
            <Text className="text-xs text-white">
              {formatCount(commentsCount)}
            </Text>
          )}
        </Pressable>

        {/* Views */}

        <View className="items-center gap-1">
          <View className="rounded-full bg-black/40 p-2">
            <Eye size={28} color="#FFFFFF" />
          </View>

          {viewsCount > 0 && (
            <Text className="text-xs text-white">
              {formatCount(viewsCount)}
            </Text>
          )}
        </View>

        {/* Share */}

        <Pressable
          onPress={() => void handleShare()}
          className="items-center gap-1"
          accessibilityLabel="Share advertisement"
        >
          <View className="rounded-full bg-black/40 p-2">
            <Share2 size={28} color="#FFFFFF" />
          </View>

          {sharesCount > 0 && (
            <Text className="text-xs text-white">
              {formatCount(sharesCount)}
            </Text>
          )}
        </Pressable>

        {/* Bookmark */}

        <Pressable
          onPress={() => void handleBookmark()}
          className="items-center"
          accessibilityLabel={
            bookmarked
              ? "Remove bookmark"
              : "Bookmark advertisement"
          }
        >
          <View className="rounded-full bg-black/40 p-2">
            <Bookmark
              size={28}
              color={bookmarked ? "#2563EB" : "#FFFFFF"}
              fill={bookmarked ? "#2563EB" : "transparent"}
            />
          </View>
        </Pressable>

        {/* Mute */}

        {isVideo && (
          <Pressable
            onPress={onToggleMute}
            className="rounded-full bg-black/40 p-2"
            accessibilityLabel={
              muted ? "Unmute video" : "Mute video"
            }
          >
            {muted ? (
              <VolumeX size={24} color="#FFFFFF" />
            ) : (
              <Volume2 size={24} color="#FFFFFF" />
            )}
          </Pressable>
        )}

        {/* Advertisement menu */}

        <Pressable
          onPress={() => setMenuOpen((open) => !open)}
          className="rounded-full bg-black/40 p-2"
          accessibilityLabel="Advertisement options"
        >
          <MoreHorizontal size={22} color="#FFFFFF" />
        </Pressable>

        {menuOpen && (
          <View className="absolute bottom-0 right-12 z-50 w-44 overflow-hidden rounded-xl bg-white py-1">
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                onRemove?.(campaignId);
              }}
              className="px-4 py-3"
            >
              <Text className="text-sm text-gray-900">
                {savedSnapshot
                  ? "Remove bookmark"
                  : "Hide this ad"}
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Bottom advertiser copy and CTA */}

      <View
        className="absolute bottom-8 left-4 right-16 z-20 gap-3"
        style={{
          maxHeight: descriptionExpanded ? "48%" : undefined,
        }}
      >
        {ad.name && (
          <Text className="text-lg font-bold leading-snug text-white">
            {ad.name}
          </Text>
        )}

        {ad.description && (
          <View className="min-h-0">
            {descriptionExpanded ? (
              <ScrollView
                nestedScrollEnabled
                style={{ maxHeight: "34%" }}
              >
                <Text className="text-sm leading-relaxed text-white/90">
                  {ad.description}
                </Text>
              </ScrollView>
            ) : (
              <Text
                numberOfLines={3}
                onTextLayout={(event) => {
                  setDescriptionOverflows(
                    event.nativeEvent.lines.length >= 3
                  );
                }}
                className="text-sm leading-relaxed text-white/90"
              >
                {ad.description}
              </Text>
            )}

            {(descriptionOverflows || descriptionExpanded) && (
              <Pressable
                onPress={() =>
                  setDescriptionExpanded((expanded) => !expanded)
                }
                className="mt-1 self-start"
              >
                <Text className="text-sm font-bold text-white underline">
                  {descriptionExpanded ? "Less" : "More"}
                </Text>
              </Pressable>
            )}
          </View>
        )}

        {ad.destination_url && (
          <Pressable
            onPress={() => void handleOpenDestination()}
            className="max-w-sm flex-row items-center justify-between gap-3 rounded-xl bg-indigo-600 px-4 py-3"
          >
            <Text
              numberOfLines={1}
              className="flex-1 text-sm font-semibold text-white"
            >
              Learn more
            </Text>

            <ExternalLink size={16} color="#FFFFFF" />
          </Pressable>
        )}

        <View className="flex-row items-center gap-2">
          {videoDuration > 0 && (
            <Text className="text-xs text-white/75">
              · {Math.floor(videoDuration)}s video
            </Text>
          )}
        </View>
      </View>

      {/* Video progress */}

      {isVideo && (
        <View className="absolute bottom-0 left-0 right-0 z-30 h-1 bg-white/25">
          <View
            className="h-full bg-white"
            style={{
              width: `${Math.min(100, Math.max(0, progress))}%`,
            }}
          />
        </View>
      )}

      {/* Loading indicator */}

      {isVideo && !playing && isVisible && (
        <View
          pointerEvents="none"
          className="absolute inset-0 z-10 items-center justify-center"
        >
          <ActivityIndicator size="large" color="#FFFFFF" />
        </View>
      )}

      {/* Existing campaign comments backend */}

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