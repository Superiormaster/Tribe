import {
  useEffect,
  useRef,
  type RefObject,
} from "react";

import type { VideoPlayer } from "expo-video";

import { apiRequest } from "@/utils/api";

import {
  registerView,
  completeView,
  cancelView,
} from "@/lib/useViewTracker";

type ReelViewProps = {
  postId: number;
  videoRef: RefObject<VideoPlayer | null>;
  onViewed?: (views: number) => void;
  isVisible?: boolean;
  enabled?: boolean;
};

export function useReelView({
  postId,
  videoRef,
  onViewed,
  isVisible = false,
  enabled = true,
}: ReelViewProps) {
  const viewedRef = useRef(false);

  const sendingRef = useRef(false);

  const watchTimeRef = useRef(0);

  const lastTimeRef = useRef(0);

  const visibleRef = useRef(false);

  const onViewedRef = useRef(onViewed);

  useEffect(() => {
    onViewedRef.current = onViewed;
  }, [onViewed]);

  // Reset for a different reel.
  useEffect(() => {
    viewedRef.current = false;
    sendingRef.current = false;

    watchTimeRef.current = 0;

    lastTimeRef.current =
      videoRef.current?.currentTime ?? 0;

    visibleRef.current =
      enabled && isVisible;
  }, [postId]);

  // Track visibility.
  useEffect(() => {
    visibleRef.current =
      enabled && isVisible;

    if (!visibleRef.current) {
      lastTimeRef.current =
        videoRef.current?.currentTime ?? 0;
    }
  }, [enabled, isVisible]);

  // Measure actual playback time.
  useEffect(() => {
    if (!enabled || !postId) {
      return;
    }

    const player = videoRef.current;

    if (!player) {
      return;
    }

    const interval = setInterval(async () => {
      if (
        !visibleRef.current ||
        !player.playing ||
        viewedRef.current ||
        sendingRef.current
      ) {
        return;
      }

      const current = player.currentTime;

      if (current < lastTimeRef.current) {
        lastTimeRef.current = current;
        return;
      }

      const delta = Math.max(
        0,
        current - lastTimeRef.current
      );

      lastTimeRef.current = current;

      watchTimeRef.current += delta;

      const duration = player.duration;

      if (
        !Number.isFinite(duration) ||
        duration <= 0
      ) {
        return;
      }

      const requiredWatch = Math.min(
        2,
        duration * 0.5
      );

      if (
        watchTimeRef.current < requiredWatch
      ) {
        return;
      }

      if (!registerView(postId)) {
        viewedRef.current = true;
        return;
      }

      sendingRef.current = true;

      try {
        const response = await apiRequest(
          `api/post/${postId}/view/`,
          {
            method: "POST",
            data: {
              watch_time: watchTimeRef.current,
              completed: false,
              skipped: false,
            },
          }
        );

        completeView(postId);

        viewedRef.current = true;

        onViewedRef.current?.(
          response?.views_count ?? 1
        );

        watchTimeRef.current = 0;

      } catch (error) {
        cancelView(postId);

        console.error(
          "Reel view tracking failed:",
          error
        );

      } finally {
        sendingRef.current = false;
      }
    }, 250);

    return () => {
      clearInterval(interval);
    };
  }, [
    postId,
    videoRef,
    enabled,
  ]);
}