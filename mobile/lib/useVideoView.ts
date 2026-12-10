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

type VideoViewProps = {
  postId: number;
  ref: RefObject<VideoPlayer | null>;
  onViewed?: (views: number) => void;
  isVisible?: boolean;
  enabled?: boolean;
};

export const useVideoView = ({
  postId,
  ref,
  onViewed,
  isVisible = false,
  enabled = true,
}: VideoViewProps) => {
  const timerRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const onViewedRef = useRef(onViewed);

  useEffect(() => {
    onViewedRef.current = onViewed;
  }, [onViewed]);

  useEffect(() => {
    if (!enabled || !isVisible || !postId) {
      return;
    }

    const player = ref.current;

    if (!player) {
      return;
    }

    timerRef.current = setTimeout(async () => {
      timerRef.current = null;

      if (!registerView(postId)) {
        return;
      }

      try {
        const response = await apiRequest(
          `api/post/${postId}/view/`,
          {
            method: "POST",
            data: {
              watch_time: 2.5,
              completed: false,
              skipped: false,
            },
          }
        );

        completeView(postId);

        onViewedRef.current?.(
          response?.views_count ?? 1
        );
      } catch (error) {
        cancelView(postId);

        console.error(
          "Video view tracking failed:",
          error
        );
      }
    }, 2500);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [
    postId,
    ref,
    enabled,
    isVisible,
  ]);
};