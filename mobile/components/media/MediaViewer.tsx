import React, { useEffect, useState } from "react";
import { DeviceEventEmitter, Modal, Pressable, View } from "react-native";
import { X } from "lucide-react-native";

import MediaCarousel from "./MediaCarousel";
import MediaCaption from "./MediaCaption";
import MediaActions from "./MediaActions";

interface Props {
  open: boolean;
  post: any;
  startIndex?: number;
  liked: boolean;
  likes: number;
  onClose: () => void;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  onRepost: () => void;
  onMore: () => void;
  more: () => void;
}

export default function MediaViewer({
  open,
  post,
  startIndex = 0,
  liked,
  likes,
  onClose,
  onLike,
  onComment,
  onShare,
  onRepost,
  onMore,
  more,
}: Props) {
  const [index, setIndex] = useState(startIndex);

  useEffect(() => {
    if (open) {
      setIndex(startIndex);
    }
  }, [startIndex, open]);

  // Notify BottomNavWrapper and other native components
  // that the media viewer is open/closed.
  useEffect(() => {
    DeviceEventEmitter.emit("media-viewer-change", {
      open,
    });

    return () => {
      DeviceEventEmitter.emit("media-viewer-change", {
        open: false,
      });
    };
  }, [open]);

  if (!post) return null;

  return (
    <Modal
      visible={open}
      animationType="fade"
      transparent={false}
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 border-t border-gray-600 bg-gray-200 dark:border-gray-800 dark:bg-gray-900">
        {/* Header */}
        <View className="flex-row items-center justify-between p-3">
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="h-10 w-10 items-center justify-center"
            accessibilityRole="button"
            accessibilityLabel="Close media viewer"
          >
            <X
              size={28}
              color="#6b7280"
            />
          </Pressable>
        </View>

        {/* Media */}
        <View className="flex-1">
          <MediaCarousel
            media={post.media_files}
            index={index}
            setIndex={setIndex}
          />

          {/* Caption */}
          <MediaCaption
            caption={post.caption}
            more={more}
          />

          {/* Actions */}
          <MediaActions
            liked={liked}
            likes={likes}
            comments={post.comments_count}
            views={post.views_count}
            onLike={onLike}
            onComment={onComment}
            onShare={onShare}
            onRepost={onRepost}
          />
        </View>
      </View>
    </Modal>
  );
}