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
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useVideoPlayer, VideoView } from "expo-video";
import { Trash2 } from "lucide-react-native";
import { normalizeMedia } from "@/utils/chat/MediaNormalizer";

interface PreviewViewerProps {
  files: any[];
  index: number;
  setIndex: React.Dispatch<
    React.SetStateAction<number | null>
  >;
  onClose: () => void;
  onAddFiles: (files: any[]) => void;
  onDelete: (index: number) => void;
}

export default function PreviewViewer({
  files,
  index,
  setIndex,
  onClose,
  onAddFiles,
  onDelete,
}: PreviewViewerProps) {
  const startX = useRef(0);
  const deltaX = useRef(0);

  const raw = files?.[index];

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

  const videoPlayer = useVideoPlayer(
    media?.type === "video" && src ? src : null,
    (player) => {
      player.loop = false;
    }
  );

  useEffect(() => {
    if (
      media?.type === "video" &&
      videoPlayer &&
      src
    ) {
      videoPlayer.replace(src);
    }
  }, [src, media?.type, videoPlayer]);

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
        onStartShouldSetPanResponder: () => true,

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

  const handleAddClick = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Allow access to your photos and videos to add media."
        );
        return;
      }

      const result =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images", "videos"],
          allowsMultipleSelection: true,
          quality: 1,
        });

      if (
        result.canceled ||
        !result.assets?.length
      ) {
        return;
      }

      const newFiles = result.assets.map(
        (asset) => ({
          uri: asset.uri,
          name:
            asset.fileName ??
            `media-${Date.now()}`,
          type:
            asset.type === "video"
              ? asset.mimeType ??
                "video/mp4"
              : asset.mimeType ??
                "image/jpeg",
          width: asset.width,
          height: asset.height,
          duration: asset.duration,
        })
      );

      onAddFiles(newFiles);

      // Open the first newly added file.
      setIndex(files.length);
    } catch (error) {
      console.error(
        "Failed to select media:",
        error
      );

      Alert.alert(
        "Unable to add media",
        "Something went wrong while selecting your media."
      );
    }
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
      onRequestClose={onClose}
    >
      <View
        className="flex-1 bg-black"
        {...panResponder.panHandlers}
      >
        {/* Top controls */}
        <View className="absolute left-4 right-4 top-4 z-50 flex-row items-center justify-between">
          <Pressable
            onPress={onClose}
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
          <View className="absolute left-0 right-0 top-5 z-40 items-center">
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
              className="h-full w-full"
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