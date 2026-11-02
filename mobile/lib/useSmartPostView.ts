import type { RefObject } from 'react';
import type { View } from 'react-native';
import type { VideoPlayer } from 'expo-video';

import { usePostView } from '@/lib/UsePostView';
import { useVideoView } from '@/lib/useVideoView';
import { useReelView } from '@/lib/UseReelView';

type SmartViewProps = {
  post: any;
  ref: RefObject<View | VideoPlayer | null>;
  onViewed?: (views: number) => void;
  isVisible?: boolean;
};

export const useSmartPostView = ({
  post,
  ref,
  onViewed,
  isVisible = false,
}: SmartViewProps) => {
  const postId = post?.id ?? 0;
  const type = post?.content_type;

  const isShortVideo =
    type === 'short_video';

  const isVideo =
    type === 'video' ||
    type === 'long_video';

  const isPost =
    !isShortVideo &&
    !isVideo;

  /*
   * IMPORTANT:
   * All hooks must always be called in the
   * same order. Never conditionally call them.
   */

  const postView = usePostView({
    postId,
    ref:
      ref as RefObject<View | null>,
    onViewed,
    isVisible,
    enabled:
      !!post && isPost,
  });

  const videoView = useVideoView({
    postId,
    ref:
      ref as RefObject<VideoPlayer | null>,
    onViewed,
    isVisible,
    enabled:
      !!post && isVideo,
  });

  const reelView = useReelView({
    postId,
    videoRef:
      ref as RefObject<VideoPlayer | null>,
    onViewed,
    isVisible,
    enabled:
      !!post && isShortVideo,
  });

  if (!post) {
    return undefined;
  }

  if (isShortVideo) {
    return reelView;
  }

  if (isVideo) {
    return videoView;
  }

  return postView;
};