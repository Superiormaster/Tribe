import React, {
  useEffect,
  useState,
} from "react";
import * as VideoThumbnails from "expo-video-thumbnails";
import { createVideoPlayer } from "expo-video";
import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibraryNext from "expo-media-library/next";

import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import * as MediaLibrary from "expo-media-library";

import * as DocumentPicker from "expo-document-picker";

import {
  Video as VideoIcon,
  Video,
  FolderOpen,
} from "lucide-react-native";

export type MediaItem = {
  mimeType?: string;
  path?: string;
  uri: string;
  format: "image" | "video";
  name: string;
  type: string;
  size?: number;
  width?: number;
  height?: number;
  duration?: number;
  preview?: string;
  thumbnail?: string;
};

type Props = {
  type: "image" | "video";
  onSelect: (file: MediaItem) => void;
  selectedFiles: any[];
};

function VideoThumbnail({ uri }: { uri: string }) {
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const generateThumbnail = async () => {
      try {
        setLoading(true);

        const result = await VideoThumbnails.getThumbnailAsync(
          uri,
          {
            time: 1000,
            quality: 0.7,
          }
        );

        if (mounted) {
          setThumbnail(result.uri);
        }
      } catch {
        if (mounted) {
          setThumbnail(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    generateThumbnail();

    return () => {
      mounted = false;
    };
  }, [uri]);

  if (loading) {
    return (
      <View className="h-full w-full items-center justify-center bg-gray-900">
        <ActivityIndicator color="#ffffff" size="small" />
      </View>
    );
  }

  return (
    <View className="h-full w-full items-center justify-center bg-gray-900">
      {thumbnail ? (
        <Image
          source={{ uri: thumbnail }}
          className="h-full w-full"
          resizeMode="cover"
        />
      ) : (
        <VideoIcon size={32} color="#ffffff" />
      )}

      <View className="absolute items-center justify-center">
        <View className="rounded-full bg-black/50 p-2">
          <VideoIcon
            size={22}
            color="#ffffff"
            fill="#ffffff"
          />
        </View>
      </View>
    </View>
  );
}

async function getVideoDuration(
  uri: string
): Promise<number> {
  return new Promise((resolve) => {
    let player: ReturnType<typeof createVideoPlayer> | null = null;
    let subscription: { remove: () => void } | null = null;
    let settled = false;

    const finish = (duration: number) => {
      if (settled) return;

      settled = true;

      clearTimeout(timeout);

      subscription?.remove();

      try {
        player?.release();
      } catch {
        // Ignore release errors.
      }

      resolve(duration);
    };

    const timeout = setTimeout(() => {
      finish(0);
    }, 10000);

    try {
      player = createVideoPlayer({ uri });

      subscription = player.addListener(
        "statusChange",
        (event) => {
          if (event.status === "readyToPlay") {
            finish(
              Number.isFinite(player?.duration)
                ? Math.floor(player!.duration)
                : 0
            );
          }

          if (event.status === "error") {
            finish(0);
          }
        }
      );

      // Handle a player that is already ready.
      if (player.status === "readyToPlay") {
        finish(
          Number.isFinite(player.duration)
            ? Math.floor(player.duration)
            : 0
        );
      }
    } catch (error) {
      console.warn(
        "[MEDIA] Could not read video duration:",
        error
      );

      finish(0);
    }
  });
}

export default function MediaGrid({
  onSelect,
  type,
  selectedFiles,
}: Props) {

  const [media, setMedia] =
    useState<MediaItem[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [browsing, setBrowsing] =
    useState(false);

  useEffect(() => {
    loadMedia();
  }, [type]);
  
  const selectGalleryMedia = async (item: MediaItem) => {
    try {
      let accessibleUri = item.uri;
  
      if (Platform.OS === "android" && item.format === "video") {
        // asset.id is the content:// URI returned by the Android MediaStore.
        const sourceUri = item.path;
  
        console.log("[MEDIA] PREPARING GALLERY VIDEO", {
          assetId: item.path,
          originalUri: item.uri,
          sourceUri,
          name: item.name,
        });
  
        if (!sourceUri?.startsWith("content://")) {
          throw new Error(
            `Expected Android content URI, received: ${sourceUri}`
          );
        }
  
        const cacheDirectory = FileSystem.cacheDirectory;
  
        if (!cacheDirectory) {
          throw new Error("Tribe cache directory is unavailable.");
        }
  
        const extension =
          item.name.match(/\.[a-zA-Z0-9]+$/)?.[0] || ".mp4";
  
        const safeName = `tribe-video-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}${extension}`;
  
        const destinationUri = `${cacheDirectory}${safeName}`;
  
        console.log("[MEDIA] CACHE COPY START", {
          source: sourceUri,
          destination: destinationUri,
        });
  
        await FileSystem.copyAsync({
          from: sourceUri,
          to: destinationUri,
        });
  
        const info = await FileSystem.getInfoAsync(destinationUri);
  
        if (!info.exists || info.isDirectory || !info.size) {
          throw new Error("The copied video is missing or empty.");
        }
  
        accessibleUri = destinationUri;
      }
  
      onSelect({
        ...item,
        uri: accessibleUri,
        preview: accessibleUri,
      });
    } catch (error) {
      console.error(
        "[MEDIA] GALLERY VIDEO PREPARATION FAILED:",
        error
      );
    }
  };

  const loadMedia = async () => {
    try {
      setLoading(true);
  
      const permission =
        await MediaLibraryNext.requestPermissionsAsync(
          false,
          ["photo", "video"]
        );
  
      if (!permission.granted) {
        setMedia([]);
        return;
      }
  
      const requestedType =
        type === "video"
          ? MediaLibraryNext.MediaType.VIDEO
          : MediaLibraryNext.MediaType.IMAGE;
  
      const query = new MediaLibraryNext.Query()
        .eq(
          MediaLibraryNext.AssetField.MEDIA_TYPE,
          requestedType
        )
        .orderBy(
          MediaLibraryNext.AssetField.CREATION_TIME
        )
        .limit(100);
  
      const assets = await query.exe();
  
      const mapped: MediaItem[] = await Promise.all(
        assets.map(async (asset) => {
          const [
            uri,
            name,
            width,
            height,
            duration,
          ] = await Promise.all([
            asset.getUri(),
            asset.getFilename(),
            asset.getWidth(),
            asset.getHeight(),
            asset.getDuration(),
          ]);
  
          console.log("[MEDIA] ASSET RESOLVED", {
            id: asset.id,
            uri,
            name,
            mediaType: requestedType,
          });
  
          return {
            path: asset.id,
            uri,
            name,
            format: type,
            type:
              type === "video"
                ? "video/mp4"
                : "image/jpeg",
            width,
            height,
            duration:
              duration != null
                ? duration / 1000
                : 0,
          };
        })
      );
  
      setMedia(mapped);
  
    } catch (error) {
      console.error(
        "[MEDIA] NEW GALLERY QUERY FAILED:",
        error
      );
  
      setMedia([]);
  
    } finally {
      setLoading(false);
    }
  };

  /**
   * Browse other phone folders.
   */
  const browsePhoneFiles = async () => {
    try {
      setBrowsing(true);
  
      const result =
        await DocumentPicker.getDocumentAsync({
          type:
            type === "image"
              ? ["image/*"]
              : ["video/*"],
          multiple: true,
          copyToCacheDirectory: true,
        });
  
      if (result.canceled) {
        return;
      }
  
      for (const file of result.assets) {
        let thumbnail: string | undefined;
        let duration = 0;
  
        if (type === "video") {
          try {
            const [thumbnailResult, videoDuration] =
              await Promise.all([
                VideoThumbnails.getThumbnailAsync(
                  file.uri,
                  {
                    time: 1000,
                    quality: 0.7,
                  }
                ),
                getVideoDuration(file.uri),
              ]);
  
            thumbnail = thumbnailResult.uri;
            duration = videoDuration;
          } catch (error) {
            console.warn(
              "[MEDIA] Video metadata extraction failed:",
              error
            );
          }
        }
  
        const selected: MediaItem = {
          uri: file.uri,
          preview: file.uri,
          thumbnail,
          name: file.name,
          format: type,
          mimeType:
            file.mimeType ||
            (type === "image"
              ? "image/jpeg"
              : "video/mp4"),
          type:
            file.mimeType ||
            (type === "image"
              ? "image/jpeg"
              : "video/mp4"),
          size: file.size,
          duration,
        };
  
        onSelect(selected);
      }
    } catch (error) {
      console.error(
        "Phone file picker error:",
        error
      );
    } finally {
      setBrowsing(false);
    }
  };

  if (loading) {
    return (
      <View className="items-center justify-center py-8">
        <ActivityIndicator
          color="#6366f1"
        />

        <Text className="mt-2 text-sm text-gray-400">
          Loading media...
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1">

      {/* BROWSE PHONE FILES */}

      <Pressable
        onPress={browsePhoneFiles}
        disabled={browsing}
        className="mb-3 flex-row items-center justify-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-3 active:opacity-70"
      >
        {browsing ? (
          <ActivityIndicator
            color="#6366f1"
          />
        ) : (
          <FolderOpen
            size={19}
            color="#6366f1"
          />
        )}

        <Text className="font-medium text-indigo-600 dark:text-indigo-400">
          {browsing
            ? "Opening phone files..."
            : "Browse phone files"}
        </Text>
      </Pressable>

      {/* GALLERY */}

      {media.length === 0 ? (

        <View className="flex-1 items-center justify-center">
          <Text className="text-sm text-gray-400">
            No {type}s found in gallery
          </Text>
        </View>

      ) : (

        <FlatList
          data={media}
          numColumns={3}
          keyExtractor={(item, index) =>
            `${item.path}-${index}`
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            padding: 4,
          }}
          columnWrapperStyle={{
            gap: 8,
            marginBottom: 8,
          }}
          renderItem={({ item }) => {
            const isSelected = selectedFiles.some(
              (file) => file.uri === item.uri
            );
          
            const selectionIndex = selectedFiles.findIndex(
              (file) => file.uri === item.uri
            );
          
            return (
              <Pressable
                onPress={() => selectGalleryMedia(item)}
                className={`relative aspect-square flex-1 overflow-hidden rounded-lg bg-gray-800 ${
                  isSelected
                    ? "border-2 border-indigo-500"
                    : "border border-transparent"
                }`}
              >
                {item.format === "video" ? (
                  <VideoThumbnail uri={item.uri} />
                ) : (
                  <Image
                    source={{ uri: item.uri }}
                    className="h-full w-full"
                    resizeMode="cover"
                  />
                )}
          
                {/* VIDEO DURATION */}
                {item.format === "video" && (
                  <View className="absolute bottom-1 right-1 rounded bg-black/60 px-1.5 py-0.5">
                    <Text className="text-[10px] text-white">
                      {formatDuration(item.duration ?? 0)}
                    </Text>
                  </View>
                )}
          
                {/* SELECTION INDICATOR */}
                <View className="absolute right-2 top-2">
                  <View
                    className={`h-6 w-6 items-center justify-center rounded-full border-2 ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-600"
                        : "border-white bg-black/30"
                    }`}
                  >
                    {isSelected && (
                      <Text className="text-xs font-bold text-white">
                        {selectionIndex + 1}
                      </Text>
                    )}
                  </View>
                </View>
          
                {/* SELECTED OVERLAY */}
                {isSelected && (
                  <View className="absolute inset-0 bg-indigo-500/15" />
                )}
              </Pressable>
            );
          }}
        />

      )}

    </View>
  );
}

function formatDuration(
  duration: number
) {
  const totalSeconds =
    Math.floor(duration);

  const minutes =
    Math.floor(totalSeconds / 60);

  const seconds =
    totalSeconds % 60;

  return `${minutes}:${seconds
    .toString()
    .padStart(2, "0")}`;
}