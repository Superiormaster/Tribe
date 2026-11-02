import React, {
  useEffect,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import * as MediaLibrary from "expo-media-library";
import {
  useVideoPlayer,
  VideoView,
} from "expo-video";

type MediaItem = {
  path?: string;
  uri: string;
  format: "image" | "video";
  name: string;
  width?: number;
  height?: number;
  duration?: number;
};

type Props = {
  type: "image" | "video";
  onSelect: (file: MediaItem) => void;
};

function VideoThumbnail({
  uri,
}: {
  uri: string;
}) {
  const player = useVideoPlayer(
    uri,
    (player) => {
      player.muted = true;
      player.loop = true;
    }
  );

  return (
    <View className="relative h-full w-full">
      <VideoView
        player={player}
        nativeControls={false}
        contentFit="cover"
        className="h-full w-full"
      />

      {/* Play indicator */}
      <View className="absolute inset-0 items-center justify-center bg-black/20">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-black/50">
          <Text className="ml-0.5 text-lg text-white">
            ▶
          </Text>
        </View>
      </View>
    </View>
  );
}

export default function MediaGrid({
  onSelect,
  type,
}: Props) {
  const [media, setMedia] = useState<MediaItem[]>(
    []
  );

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    loadMedia();
  }, [type]);

  const loadMedia = async () => {
    try {
      setLoading(true);

      const permission =
        await MediaLibrary.requestPermissionsAsync();

      if (!permission.granted) {
        console.log(
          "Media library permission denied"
        );

        setMedia([]);
        return;
      }

      const requestedType =
        type === "video"
          ? MediaLibrary.MediaType.video
          : MediaLibrary.MediaType.photo;

      const result =
        await MediaLibrary.getAssetsAsync({
          first: 100,

          mediaType: [requestedType],

          sortBy: [
            MediaLibrary.SortBy.creationTime,
          ],
        });

      const mapped: MediaItem[] =
        result.assets
          .map((asset) => ({
            path: asset.id,
            uri: asset.uri,
            name:
              asset.filename ||
              `${type}-${asset.id}`,
            format:
              asset.mediaType ===
              MediaLibrary.MediaType.video
                ? "video"
                : "image",
            width: asset.width,
            height: asset.height,
            duration: asset.duration,
          }))
          .filter(
            (item) => item.format === type
          );

      setMedia(mapped);
    } catch (err) {
      console.log(
        "Media error:",
        err
      );

      setMedia([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (
    item: MediaItem
  ) => {
    onSelect(item);
  };

  if (loading) {
    return (
      <View className="items-center justify-center py-8">
        <ActivityIndicator
          size="small"
          color="#6366f1"
        />

        <Text className="mt-2 text-sm text-gray-400">
          Loading media...
        </Text>
      </View>
    );
  }

  if (media.length === 0) {
    return (
      <View className="items-center justify-center py-8">
        <Text className="text-sm text-gray-400">
          No {type}s found
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={media}
      numColumns={3}
      keyExtractor={(item, index) =>
        `${item.path ?? item.uri}-${index}`
      }
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        padding: 4,
      }}
      columnWrapperStyle={{
        gap: 8,
        marginBottom: 8,
      }}
      renderItem={({ item }) => (
        <Pressable
          onPress={() =>
            handleSelect(item)
          }
          className="aspect-square flex-1 overflow-hidden rounded-lg bg-gray-800 active:opacity-70"
        >
          {item.format === "video" ? (
            <VideoThumbnail
              uri={item.uri}
            />
          ) : (
            <Image
              source={{
                uri: item.uri,
              }}
              className="h-full w-full"
              resizeMode="cover"
            />
          )}

          {/* Video duration */}
          {item.format === "video" &&
            item.duration !== undefined && (
              <View className="absolute bottom-1 right-1 rounded bg-black/60 px-1.5 py-0.5">
                <Text className="text-[10px] text-white">
                  {formatDuration(
                    item.duration
                  )}
                </Text>
              </View>
            )}
        </Pressable>
      )}
    />
  );
}

function formatDuration(
  duration: number
) {
  const totalSeconds = Math.floor(
    duration
  );

  const minutes = Math.floor(
    totalSeconds / 60
  );

  const seconds =
    totalSeconds % 60;

  return `${minutes}:${seconds
    .toString()
    .padStart(2, "0")}`;
}