import {
  useEffect,
  useRef,
  type RefObject,
} from "react";

import { View } from "react-native";

import { apiRequest } from "@/utils/api";

import {
  registerView,
  completeView,
  cancelView,
} from "@/lib/useViewTracker";

type Props = {
  postId: number;
  ref: RefObject<View | null>;
  onViewed?: (views: number) => void;
  isVisible?: boolean;
  enabled?: boolean;
};

export const usePostView = ({
  postId,
  onViewed,
  isVisible = false,
  enabled = true,
}: Props) => {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const onViewedRef = useRef(onViewed);

  useEffect(() => {
    onViewedRef.current = onViewed;
  }, [onViewed]);

  useEffect(() => {
    if (!enabled || !isVisible || !postId) {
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
          }
        );

        completeView(postId);

        onViewedRef.current?.(
          response?.views_count ?? 1
        );
      } catch (error) {
        cancelView(postId);

        console.error(
          "Post view tracking failed:",
          error
        );
      }
    }, 2000);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [postId, enabled, isVisible]);

  return undefined;
};