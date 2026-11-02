'use client';

import { useEffect, useRef } from 'react';
import { apiRequest } from '@/utils/api';

type BoostViewMode = 'feed' | 'reel';

type SmartBoostViewProps = {
  post: any;
  ref: React.RefObject<HTMLElement | HTMLVideoElement | null>;
  mode: BoostViewMode;
  enabled?: boolean;
};

const DEFAULT_EVENTS_ENDPOINT =
  'api/advertising/boost/events/';

export function useSmartBoostView({
  post,
  ref,
  mode,
  enabled = true,
}: SmartBoostViewProps) {
  const impressionSentRef = useRef(false);
  const qualifiedViewSentRef = useRef(false);

  const sendingImpressionRef = useRef(false);
  const sendingQualifiedViewRef = useRef(false);

  const watchTimeRef = useRef(0);
  const lastVideoTimeRef = useRef(0);
  const visibleRef = useRef(false);

  // This matches serialize_reels_with_promotions().
  const promotion = post?.promotion;
  const tracking = promotion?.tracking;

  const campaignId = promotion?.campaign_id;
  const tribePostId = promotion?.post_id ?? post?.id;
  const deliveryId = promotion?.delivery_id;

  const impressionEventId = tracking?.impression_event_id;
  const qualifiedViewEventId = tracking?.qualified_view_event_id;

  const endpoint =
    promotion?.events_endpoint ||
    DEFAULT_EVENTS_ENDPOINT;

  const isTribeBoost =
    promotion?.type === 'tribe_boost' &&
    promotion?.tracking_system === 'tribe' &&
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
  ].join(':');

  useEffect(() => {
    impressionSentRef.current = false;
    qualifiedViewSentRef.current = false;

    sendingImpressionRef.current = false;
    sendingQualifiedViewRef.current = false;

    watchTimeRef.current = 0;
    lastVideoTimeRef.current = 0;
    visibleRef.current = false;
  }, [deliveryKey]);

  useEffect(() => {
    if (!enabled || !isTribeBoost) return;

    const element = ref.current;

    if (!element) return;

    if (
      mode === 'reel' &&
      !(element instanceof HTMLVideoElement)
    ) {
      return;
    }

    let active = true;

    let impressionTimer:
      ReturnType<typeof setTimeout> | null = null;

    let qualifiedViewTimer:
      ReturnType<typeof setTimeout> | null = null;

    let playbackInterval:
      ReturnType<typeof setInterval> | null = null;

    const video =
      mode === 'reel'
        ? element as HTMLVideoElement
        : null;

    const sendEvent = async (
      eventType: 'impression' | 'qualified_view',
      eventId: string,
      metadata: Record<string, unknown> = {},
    ): Promise<boolean> => {
      try {
        await apiRequest(endpoint, {
          method: 'POST',
          data: {
            event_id: eventId,
            delivery_id: String(deliveryId),
            campaign_id: Number(campaignId),
            tribe_post_id: Number(tribePostId),
            event_type: eventType,
            metadata: {
              placement: mode === 'reel' ? 'reels' : 'in_feed',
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
          'impression',
          impressionEventId,
        );

        sendingImpressionRef.current = false;

        if (!active) return;

        if (success) {
          impressionSentRef.current = true;
        } else if (visibleRef.current) {
          // Retry a failed request using the same reserved event ID.
          scheduleImpression();
        }
      }, 1000);
    };

    const scheduleFeedQualifiedView = () => {
      if (
        mode !== 'feed' ||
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
          'qualified_view',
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

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!active) return;

        const threshold = mode === 'reel' ? 0.8 : 0.6;

        visibleRef.current =
          entry.isIntersecting &&
          entry.intersectionRatio >= threshold;

        if (!visibleRef.current) {
          if (impressionTimer) {
            clearTimeout(impressionTimer);
            impressionTimer = null;
          }

          if (qualifiedViewTimer) {
            clearTimeout(qualifiedViewTimer);
            qualifiedViewTimer = null;
          }

          if (video) {
            lastVideoTimeRef.current = video.currentTime;
          }

          return;
        }

        scheduleImpression();
        scheduleFeedQualifiedView();
      },
      { threshold: [0, 0.6, 0.8, 1] },
    );

    observer.observe(element);

    if (video) {
      lastVideoTimeRef.current = video.currentTime;

      playbackInterval = setInterval(async () => {
        if (
          !active ||
          !visibleRef.current ||
          video.paused ||
          video.ended ||
          video.readyState < 2
        ) {
          lastVideoTimeRef.current = video.currentTime;
          return;
        }

        const currentTime = video.currentTime;
        const previousTime = lastVideoTimeRef.current;

        lastVideoTimeRef.current = currentTime;

        if (currentTime < previousTime) return;

        watchTimeRef.current += Math.max(
          0,
          currentTime - previousTime,
        );

        if (
          !impressionSentRef.current ||
          qualifiedViewSentRef.current ||
          sendingQualifiedViewRef.current
        ) {
          return;
        }

        if (
          !Number.isFinite(video.duration) ||
          video.duration <= 0
        ) {
          return;
        }

        const requiredWatchTime = Math.min(
          2,
          video.duration * 0.5,
        );

        if (watchTimeRef.current < requiredWatchTime) {
          return;
        }

        sendingQualifiedViewRef.current = true;

        const success = await sendEvent(
          'qualified_view',
          qualifiedViewEventId,
          {
            watch_time: watchTimeRef.current,
            duration: video.duration,
          },
        );

        sendingQualifiedViewRef.current = false;

        if (active && success) {
          qualifiedViewSentRef.current = true;
        }
      }, 250);
    }

    return () => {
      active = false;
      observer.disconnect();

      if (impressionTimer) {
        clearTimeout(impressionTimer);
      }

      if (qualifiedViewTimer) {
        clearTimeout(qualifiedViewTimer);
      }

      if (playbackInterval) {
        clearInterval(playbackInterval);
      }
    };
  }, [
    enabled,
    isTribeBoost,
    ref,
    mode,
    campaignId,
    tribePostId,
    deliveryId,
    impressionEventId,
    qualifiedViewEventId,
    endpoint,
    deliveryKey,
  ]);
}