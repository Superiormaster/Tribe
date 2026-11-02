import React, { useEffect, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import * as MediaLibrary from "expo-media-library";

type FileItem = {
  name: string;
  uri: string;
  type: "image" | "video";
  width?: number;
  height?: number;
  duration?: number;
};

type Props = {
  onSelect: (file: FileItem) => void;
};

export default function FileList({
  onSelect,
}: Props) {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadFiles();
  }, []);

  const loadFiles = async () => {
    try {
      setLoading(true);

      const permission =
        await MediaLibrary.requestPermissionsAsync();

      if (!permission.granted) {
        console.log(
          "Media library permission denied"
        );
        return;
      }

      const result =
        await MediaLibrary.getAssetsAsync({
          first: 100,
          mediaType: [
            MediaLibrary.MediaType.photo,
            MediaLibrary.MediaType.video,
          ],
          sortBy: [
            MediaLibrary.SortBy.creationTime,
          ],
        });

      const mapped: FileItem[] =
        result.assets.map((asset) => ({
          name:
            asset.filename ||
            asset.id ||
            "media",
          uri: asset.uri,
          type:
            asset.mediaType ===
            MediaLibrary.MediaType.video
              ? "video"
              : "image",
          width: asset.width,
          height: asset.height,
          duration: asset.duration,
        }));

      setFiles(mapped);
    } catch (err) {
      console.log(
        "Failed to load media:",
        err
      );
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View className="items-center justify-center py-6">
        <Text className="text-sm text-gray-400">
          Loading media...
        </Text>
      </View>
    );
  }

  if (files.length === 0) {
    return (
      <View className="items-center justify-center py-6">
        <Text className="text-sm text-gray-400">
          No media found
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={files}
      keyExtractor={(item, index) =>
        `${item.uri}-${index}`
      }
      showsVerticalScrollIndicator={false}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => onSelect(item)}
          className="mb-2 flex-row items-center rounded-lg bg-gray-800 p-3 active:opacity-70"
        >
          {/* Thumbnail */}
          <View className="mr-3 h-12 w-12 overflow-hidden rounded-md bg-gray-700">
            {item.type === "image" ? (
              <Image
                source={{ uri: item.uri }}
                className="h-full w-full"
                resizeMode="cover"
              />
            ) : (
              <View className="h-full w-full items-center justify-center">
                <Text className="text-xl">
                  🎥
                </Text>
              </View>
            )}
          </View>

          {/* File name */}
          <View className="flex-1">
            <Text
              numberOfLines={1}
              className="text-sm text-white"
            >
              📎 {item.name}
            </Text>

            {item.type === "video" && (
              <Text className="mt-1 text-xs text-gray-400">
                Video
              </Text>
            )}
          </View>
        </Pressable>
      )}
    />
  );
}