import {
  useEffect,
  useRef,
  type RefObject,
} from 'react';

import type { VideoPlayer } from 'expo-video';

import { apiRequest } from '@/utils/api';

type ReelViewProps = {
  postId: number;
  videoRef: RefObject<VideoPlayer | null>;
  onViewed?: (views: number) => void;

  /**
   * Whether the reel is currently at least 80% visible.
   *
   * This should be controlled by the parent FlatList/FlashList
   * using itemVisiblePercentThreshold: 80.
   */
  isVisible?: boolean;

  /**
   * Whether view tracking is enabled.
   */
  enabled?: boolean;
};

export function useReelView({
  postId,
  videoRef,
  onViewed,
  isVisible = false,
  enabled = true,
}: ReelViewProps) {
  // Already counted?
  const viewedRef = useRef(false);

  // Avoid duplicate requests
  const sendingRef = useRef(false);

  // Seconds watched
  const watchTimeRef = useRef(0);

  // Last currentTime sampled
  const lastTimeRef = useRef(0);

  // Currently visible?
  const visibleRef = useRef(false);

  //-----------------------------------
  // Update visibility
  //-----------------------------------

  useEffect(() => {
    visibleRef.current =
      enabled && isVisible;

    if (!isVisible || !enabled) {
      lastTimeRef.current = 0;
    }
  }, [isVisible, enabled]);

  //-----------------------------------
  // Reset tracking for a new reel
  //-----------------------------------

  useEffect(() => {
    viewedRef.current = false;
    sendingRef.current = false;

    watchTimeRef.current = 0;

    const player = videoRef.current;

    lastTimeRef.current =
      player?.currentTime ?? 0;

    visibleRef.current =
      enabled && isVisible;
  }, [postId]);

  //-----------------------------------
  // Measure watch time
  //-----------------------------------

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const player = videoRef.current;

    if (!player) {
      return;
    }

    const interval = setInterval(async () => {
      if (!enabled) return;

      if (!visibleRef.current) return;

      if (player.playing === false) return;

      const current =
        player.currentTime;

      //-----------------------------------
      // Video looped/restarted
      //-----------------------------------

      if (
        current <
        lastTimeRef.current
      ) {
        lastTimeRef.current =
          current;

        return;
      }

      //-----------------------------------
      // Calculate watch time
      //-----------------------------------

      const delta = Math.max(
        0,
        current -
          lastTimeRef.current
      );

      lastTimeRef.current =
        current;

      watchTimeRef.current += delta;

      //-----------------------------------
      // Already counted
      //-----------------------------------

      if (viewedRef.current) {
        return;
      }

      //-----------------------------------
      // Check duration
      //-----------------------------------

      const duration =
        player.duration;

      if (
        !duration ||
        !Number.isFinite(duration)
      ) {
        return;
      }

      //-----------------------------------
      // Required watch:
      // maximum 2 seconds OR 50%
      //-----------------------------------

      const requiredWatch =
        Math.min(
          2,
          duration * 0.5
        );

      if (
        watchTimeRef.current <
        requiredWatch
      ) {
        return;
      }

      //-----------------------------------
      // Prevent duplicate request
      //-----------------------------------

      if (sendingRef.current) {
        return;
      }

      viewedRef.current = true;
      sendingRef.current = true;

      try {
        const res =
          await apiRequest(
            `api/post/${postId}/view/`,
            {
              method: 'POST',
              data: {
                watch_time:
                  watchTimeRef.current,
                completed: false,
                skipped: false,
              },
            }
          );

        onViewed?.(
          res?.views_count ?? 1
        );

        watchTimeRef.current = 0;

        lastTimeRef.current =
          player.currentTime;
      } catch (err) {
        console.error(err);

        // Allow another attempt if
        // the request failed.
        viewedRef.current = false;
      } finally {
        sendingRef.current = false;
      }
    }, 250);

    //-----------------------------------
    // Flush watch time
    //-----------------------------------

    const flush = async () => {
      if (!enabled) return;

      if (viewedRef.current) {
        return;
      }

      if (
        watchTimeRef.current <= 0
      ) {
        return;
      }

      if (sendingRef.current) {
        return;
      }

      const watchTime =
        watchTimeRef.current;

      watchTimeRef.current = 0;

      const currentTime =
        player.currentTime;

      const duration =
        player.duration;

      const completed =
        Number.isFinite(duration) &&
        duration > 0 &&
        currentTime >= duration;

      const skipped =
        !completed;

      try {
        await apiRequest(
          `api/post/${postId}/view/`,
          {
            method: 'POST',
            data: {
              watch_time: watchTime,
              completed,
              skipped,
            },
          }
        );
      } catch (err) {
        console.error(
          'Failed to flush reel view:',
          err
        );
      }
    };

    //-----------------------------------
    // Cleanup
    //-----------------------------------

    return () => {
      clearInterval(interval);

      flush();
    };
  }, [
    postId,
    videoRef,
    enabled,
    onViewed,
  ]);
}