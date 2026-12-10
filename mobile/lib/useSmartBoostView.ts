import { useEffect, useRef } from "react";
import { apiRequest } from "@/utils/api";

type BoostViewMode = "feed" | "reel";

type SmartBoostViewProps = {
  post: any;
  mode: BoostViewMode;
  enabled?: boolean;

  // Set this using FlatList viewability.
  isVisible: boolean;

  // Playback information supplied by your video player.
  isPlaying?: boolean;
  isVideoReady?: boolean;
  isVideoEnded?: boolean;
  videoCurrentTime?: number;
  videoDuration?: number;
};

const DEFAULT_EVENTS_ENDPOINT =
  "api/advertising/boost/events/";

export function useSmartBoostView({
  post,
  mode,
  enabled = true,
  isVisible,
  isPlaying = false,
  isVideoReady = false,
  isVideoEnded = false,
  videoCurrentTime = 0,
  videoDuration = 0,
}: SmartBoostViewProps) {
  const impressionSentRef = useRef(false);
  const qualifiedViewSentRef = useRef(false);

  const sendingImpressionRef = useRef(false);
  const sendingQualifiedViewRef = useRef(false);

  const watchTimeRef = useRef(0);
  const lastVideoTimeRef = useRef(0);
  const visibleRef = useRef(false);

  const promotion = post?.promotion;
  const tracking = promotion?.tracking;

  const campaignId = promotion?.campaign_id;
  const tribePostId = promotion?.post_id ?? post?.id;
  const deliveryId = promotion?.delivery_id;

  const impressionEventId = tracking?.impression_event_id;
  const qualifiedViewEventId =
    tracking?.qualified_view_event_id;

  const endpoint =
    promotion?.events_endpoint ||
    DEFAULT_EVENTS_ENDPOINT;

  const isTribeBoost =
    promotion?.type === "tribe_boost" &&
    promotion?.tracking_system === "tribe" &&
    Boolean(deliveryId) &&
    Number.isInteger(Number(campaignId)) &&
    Number(campaignId) > 0 &&
    Number.isInteger(Number(tribePostId)) &&
    Number(tribePostId) > 0 &&
    Boolean(impressionEventId) &&
    Boolean(qualifiedViewEventId);

  const deliveryKey = [
    deliveryId,
    campaignId,
    tribePostId,
    impressionEventId,
    qualifiedViewEventId,
    mode,
  ].join(":");

  // Reset tracking whenever the delivered promotion changes.
  useEffect(() => {
    impressionSentRef.current = false;
    qualifiedViewSentRef.current = false;

    sendingImpressionRef.current = false;
    sendingQualifiedViewRef.current = false;

    watchTimeRef.current = 0;
    lastVideoTimeRef.current = 0;
    visibleRef.current = false;
  }, [deliveryKey]);

  // Track visibility.
  useEffect(() => {
    visibleRef.current = isVisible;
  }, [isVisible]);

  useEffect(() => {
    if (!enabled || !isTribeBoost) return;

    let active = true;

    let impressionTimer:
      ReturnType<typeof setTimeout> | null = null;

    let qualifiedViewTimer:
      ReturnType<typeof setTimeout> | null = null;

    const sendEvent = async (
      eventType: "impression" | "qualified_view",
      eventId: string,
      metadata: Record<string, unknown> = {},
    ): Promise<boolean> => {
      try {
        await apiRequest(endpoint, {
          method: "POST",
          data: {
            event_id: eventId,
            delivery_id: String(deliveryId),
            campaign_id: Number(campaignId),
            tribe_post_id: Number(tribePostId),
            event_type: eventType,
            metadata: {
              placement:
                mode === "reel" ? "reels" : "in_feed",
              ...metadata,
            },
          },
        });

        return true;
      } catch (error) {
        console.error(
          `Tribe Boost ${eventType} tracking failed:`,
          error,
        );

        return false;
      }
    };

    const scheduleImpression = () => {
      if (
        !active ||
        !visibleRef.current ||
        impressionSentRef.current ||
        sendingImpressionRef.current
      ) {
        return;
      }

      if (impressionTimer) {
        clearTimeout(impressionTimer);
      }

      impressionTimer = setTimeout(async () => {
        if (
          !active ||
          !visibleRef.current ||
          impressionSentRef.current ||
          sendingImpressionRef.current
        ) {
          return;
        }

        sendingImpressionRef.current = true;

        const success = await sendEvent(
          "impression",
          impressionEventId,
        );

        sendingImpressionRef.current = false;

        if (!active) return;

        if (success) {
          impressionSentRef.current = true;
        } else if (visibleRef.current) {
          scheduleImpression();
        }
      }, 1000);
    };

    const scheduleFeedQualifiedView = () => {
      if (
        mode !== "feed" ||
        !active ||
        !visibleRef.current ||
        !impressionSentRef.current ||
        qualifiedViewSentRef.current ||
        sendingQualifiedViewRef.current
      ) {
        return;
      }

      if (qualifiedViewTimer) {
        clearTimeout(qualifiedViewTimer);
      }

      qualifiedViewTimer = setTimeout(async () => {
        if (
          !active ||
          !visibleRef.current ||
          !impressionSentRef.current ||
          qualifiedViewSentRef.current ||
          sendingQualifiedViewRef.current
        ) {
          return;
        }

        sendingQualifiedViewRef.current = true;

        const success = await sendEvent(
          "qualified_view",
          qualifiedViewEventId,
          { watch_time: 2 },
        );

        sendingQualifiedViewRef.current = false;

        if (!active) return;

        if (success) {
          qualifiedViewSentRef.current = true;
        } else if (visibleRef.current) {
          scheduleFeedQualifiedView();
        }
      }, 2000);
    };

    if (isVisible) {
      scheduleImpression();
    } else {
      if (impressionTimer) {
        clearTimeout(impressionTimer);
        impressionTimer = null;
      }

      if (qualifiedViewTimer) {
        clearTimeout(qualifiedViewTimer);
        qualifiedViewTimer = null;
      }
    }

    return () => {
      active = false;

      if (impressionTimer) {
        clearTimeout(impressionTimer);
      }

      if (qualifiedViewTimer) {
        clearTimeout(qualifiedViewTimer);
      }
    };
  }, [
    enabled,
    isTribeBoost,
    isVisible,
    mode,
    campaignId,
    tribePostId,
    deliveryId,
    impressionEventId,
    qualifiedViewEventId,
    endpoint,
    deliveryKey,
  ]);

  // Feed qualified views are based on 2 seconds of visibility.
  useEffect(() => {
    if (
      mode !== "feed" ||
      !enabled ||
      !isTribeBoost ||
      !isVisible ||
      !impressionSentRef.current ||
      qualifiedViewSentRef.current ||
      sendingQualifiedViewRef.current
    ) {
      return;
    }

    let active = true;

    const timer = setTimeout(async () => {
      if (
        !active ||
        !visibleRef.current ||
        qualifiedViewSentRef.current ||
        sendingQualifiedViewRef.current
      ) {
        return;
      }

      sendingQualifiedViewRef.current = true;

      try {
        await apiRequest(endpoint, {
          method: "POST",
          data: {
            event_id: qualifiedViewEventId,
            delivery_id: String(deliveryId),
            campaign_id: Number(campaignId),
            tribe_post_id: Number(tribePostId),
            event_type: "qualified_view",
            metadata: {
              placement: "in_feed",
              watch_time: 2,
            },
          },
        });

        if (active) {
          qualifiedViewSentRef.current = true;
        }
      } catch (error) {
        console.error(
          "Tribe Boost qualified_view tracking failed:",
          error,
        );
      } finally {
        sendingQualifiedViewRef.current = false;
      }
    }, 2000);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    mode,
    enabled,
    isTribeBoost,
    isVisible,
    impressionSentRef.current,
    endpoint,
    qualifiedViewEventId,
    deliveryId,
    campaignId,
    tribePostId,
    deliveryKey,
  ]);

  // Reel video qualified-view tracking.
  useEffect(() => {
    if (
      mode !== "reel" ||
      !enabled ||
      !isTribeBoost
    ) {
      return;
    }

    if (
      !isVisible ||
      !isPlaying ||
      !isVideoReady ||
      isVideoEnded
    ) {
      lastVideoTimeRef.current = videoCurrentTime;
      return;
    }

    if (
      !Number.isFinite(videoCurrentTime) ||
      videoCurrentTime < 0
    ) {
      return;
    }

    const previousTime = lastVideoTimeRef.current;

    lastVideoTimeRef.current = videoCurrentTime;

    // Ignore backward seeks and playback position resets.
    if (videoCurrentTime < previousTime) return;

    watchTimeRef.current += Math.max(
      0,
      videoCurrentTime - previousTime,
    );

    if (
      !impressionSentRef.current ||
      qualifiedViewSentRef.current ||
      sendingQualifiedViewRef.current
    ) {
      return;
    }

    if (
      !Number.isFinite(videoDuration) ||
      videoDuration <= 0
    ) {
      return;
    }

    const requiredWatchTime = Math.min(
      2,
      videoDuration * 0.5,
    );

    if (watchTimeRef.current < requiredWatchTime) {
      return;
    }

    let active = true;

    const sendQualifiedView = async () => {
      if (
        qualifiedViewSentRef.current ||
        sendingQualifiedViewRef.current
      ) {
        return;
      }

      sendingQualifiedViewRef.current = true;

      try {
        await apiRequest(endpoint, {
          method: "POST",
          data: {
            event_id: qualifiedViewEventId,
            delivery_id: String(deliveryId),
            campaign_id: Number(campaignId),
            tribe_post_id: Number(tribePostId),
            event_type: "qualified_view",
            metadata: {
              placement: "reels",
              watch_time: watchTimeRef.current,
              duration: videoDuration,
            },
          },
        });

        if (active) {
          qualifiedViewSentRef.current = true;
        }
      } catch (error) {
        console.error(
          "Tribe Boost qualified_view tracking failed:",
          error,
        );
      } finally {
        sendingQualifiedViewRef.current = false;
      }
    };

    sendQualifiedView();

    return () => {
      active = false;
    };
  }, [
    mode,
    enabled,
    isTribeBoost,
    isVisible,
    isPlaying,
    isVideoReady,
    isVideoEnded,
    videoCurrentTime,
    videoDuration,
    endpoint,
    qualifiedViewEventId,
    deliveryId,
    campaignId,
    tribePostId,
    deliveryKey,
  ]);
}