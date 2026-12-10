import React, {
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  Alert,
  Image,
  Modal,
  PanResponder,
  Pressable,
  Text,
  DeviceEventEmitter,
  View,
} from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { Trash2 } from "lucide-react-native";
import { normalizeMedia } from "@/utils/chat/MediaNormalizer";

interface PreviewViewerProps {
  files: any[];
  index: number | null;
  setIndex: React.Dispatch<
    React.SetStateAction<number | null>
  >;
  onClose: () => void;
  onAddFiles: (files: any[]) => void;
  onDelete: (index: number) => void;
  onOpenMediaPicker: () => void;
}

export default function PreviewViewer({
  files,
  index,
  setIndex,
  onClose,
  onAddFiles,
  onDelete,
  onOpenMediaPicker,
}: PreviewViewerProps) {
  const startX = useRef(0);
  const deltaX = useRef(0);

  const raw =
    index !== null
      ? files?.[index]
      : undefined;

  const media = useMemo(() => {
    if (!raw) return null;

    try {
      return normalizeMedia(raw);
    } catch {
      return {
        src: raw?.uri ?? raw?.url,
        type:
          raw?.type?.startsWith?.("video") ||
          raw?.mediaType === "video"
            ? "video"
            : "image",
      };
    }
  }, [raw]);

  const src = media?.src;

  const isAddScreen = index === files.length;

  const videoPlayer = useVideoPlayer(null, (player) => {
    player.loop = false;
  });
  
  useEffect(() => {
    let cancelled = false;
  
    const manageVideo = async () => {
      try {
        if (
          media?.type !== "video" ||
          !src ||
          index === null
        ) {
          videoPlayer.pause();
          return;
        }
  
        await videoPlayer.replaceAsync(src);
  
        if (!cancelled) {
          videoPlayer.play();
        }
      } catch (error) {
        if (!cancelled) {
          console.error(
            "[PREVIEW VIDEO ERROR]",
            error
          );
        }
      }
    };
  
    manageVideo();
  
    return () => {
      cancelled = true;
  
      try {
        videoPlayer.pause();
      } catch {}
    };
  }, [
    src,
    media?.type,
    index,
    videoPlayer,
  ]);
  
  const handleClose = () => {
    try {
      videoPlayer.pause();
    } catch (error) {
      console.warn(
        "[PREVIEW] Video pause failed:",
        error
      );
    }
  
    setIndex(null);
    onClose();
  };

  const handleSwipeEnd = () => {
    if (deltaX.current > 80) {
      setIndex((previous) =>
        Math.max((previous ?? 0) - 1, 0)
      );
    }

    if (deltaX.current < -80) {
      setIndex((previous) =>
        Math.min(
          (previous ?? 0) + 1,
          files.length
        )
      );
    }

    deltaX.current = 0;
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,

        onMoveShouldSetPanResponder: (
          _event,
          gestureState
        ) => {
          return (
            Math.abs(gestureState.dx) > 10
          );
        },

        onPanResponderGrant: () => {
          startX.current = 0;
          deltaX.current = 0;
        },

        onPanResponderMove: (
          _event,
          gestureState
        ) => {
          deltaX.current = gestureState.dx;
        },

        onPanResponderRelease: () => {
          handleSwipeEnd();
        },

        onPanResponderTerminate: () => {
          handleSwipeEnd();
        },
      }),
    [files.length]
  );

  const handleAddClick = () => {
    onOpenMediaPicker();
  };

  if (index === null) {
    return null;
  }

  return (
    <Modal
      visible={index !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View
        className="flex-1 bg-black"
        {...panResponder.panHandlers}
      >
        {/* Top controls */}
        <View className="absolute left-4 right-4 top-12 z-50 flex-row items-center justify-between">
          <Pressable
            onPress={handleClose}
            hitSlop={12}
            className="h-10 w-10 items-center justify-center"
          >
            <Text className="text-3xl font-light text-white">
              ×
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              if (isAddScreen) return;

              Alert.alert(
                "Delete media?",
                "This media will be removed from the selection.",
                [
                  {
                    text: "Cancel",
                    style: "cancel",
                  },
                  {
                    text: "Delete",
                    style: "destructive",
                    onPress: () =>
                      onDelete(index),
                  },
                ]
              );
            }}
            disabled={isAddScreen}
            hitSlop={12}
            className="h-10 w-10 items-center justify-center"
          >
            <Trash2
              size={24}
              color={
                isAddScreen
                  ? "rgba(255,255,255,0.35)"
                  : "#fff"
              }
            />
          </Pressable>
        </View>

        {/* Counter */}
        {files.length > 0 && (
          <View className="absolute left-0 right-0 top-14 z-40 items-center">
            <Text className="text-sm font-medium text-white">
              {isAddScreen
                ? `${files.length + 1} / ${files.length + 1}`
                : `${index + 1} / ${files.length}`}
            </Text>
          </View>
        )}

        {/* Add media screen */}
        {isAddScreen ? (
          <View className="flex-1 items-center justify-center">
            <Pressable
              onPress={handleAddClick}
              className="h-16 w-16 items-center justify-center rounded-full bg-white"
            >
              <Text className="text-4xl font-light text-black">
                +
              </Text>
            </Pressable>

            <Text className="mt-3 text-sm text-gray-300">
              Add more media
            </Text>
          </View>
        ) : media?.type === "image" &&
          src ? (
          <View className="flex-1 items-center justify-center">
            <Image
              source={{ uri: src }}
              resizeMode="contain"
              className="h-full w-full"
            />
          </View>
        ) : media?.type === "video" &&
          src ? (
          <View className="flex-1 items-center justify-center">
            <VideoView
              player={videoPlayer}
              nativeControls
              contentFit="contain"
              style={{
                width: "100%",
                height: "100%",
              }}
            />
          </View>
        ) : (
          <View className="flex-1 items-center justify-center">
            <Text className="text-gray-400">
              Unable to preview this media
            </Text>
          </View>
        )}
      </View>
    </Modal>
  );
}