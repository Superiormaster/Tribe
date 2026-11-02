import React from "react";
import {
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import {
  Play,
  Video,
} from "lucide-react-native";

type MediaItem = {
  url: string;
  thumb?: string | null;
  mediaType?: "image" | "video" | "audio";
  duration?: number | null;
};

export default function MediaGrid({
  items,
  onOpen,
}: {
  items: MediaItem[];
  onOpen: (index: number) => void;
}) {
  const visible = items.slice(0, 4);

  const remaining = Math.max(
    items.length - 4,
    0
  );

  const formatDuration = (
    seconds?: number | null
  ) => {
    if (!seconds || seconds <= 0) {
      return null;
    }

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${mins}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  return (
    <View className="mb-2 aspect-[4/5] w-full flex-row flex-wrap gap-1 overflow-hidden rounded-2xl">
      {visible.map((item, index) => {
        const isVideo =
          item.mediaType === "video";

        const isPlusTile =
          index === 3 &&
          items.length > 4;

        const threeItemLayout =
          visible.length === 3;

        const itemClass =
          threeItemLayout && index === 0
            ? "h-[calc(100%-4px)]"
            : "h-[calc(50%-2px)]";

        const handleOpen = () => {
          if (isPlusTile) {
            onOpen(3);
            return;
          }

          onOpen(index);
        };

        return (
          <Pressable
            key={`${item.url}-${index}`}
            onPress={handleOpen}
            className={`relative min-h-0 w-[calc(50%-2px)] overflow-hidden ${itemClass}`}
          >
            {/* IMAGE */}
            {!isVideo && (
              <Image
                source={{
                  uri:
                    item.thumb ||
                    item.url,
                }}
                className="h-full w-full"
                resizeMode="cover"
              />
            )}

            {/* VIDEO */}
            {isVideo && (
              <>
                <Image
                  source={{
                    uri:
                      item.thumb ||
                      item.url,
                  }}
                  className="h-full w-full"
                  resizeMode="cover"
                />

                {/* Play button */}
                <View className="absolute inset-0 items-center justify-center">
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-black/50">
                    <Play
                      size={20}
                      color="white"
                      fill="white"
                    />
                  </View>
                </View>

                {/* Duration */}
                {formatDuration(
                  item.duration
                ) && (
                  <View className="absolute bottom-2 left-2 flex-row items-center gap-1 rounded-full bg-black/60 px-2 py-1">
                    <Video
                      size={12}
                      color="white"
                    />

                    <Text className="text-[10px] text-white">
                      {formatDuration(
                        item.duration
                      )}
                    </Text>
                  </View>
                )}
              </>
            )}

            {/* +N */}
            {isPlusTile && (
              <View className="absolute inset-0 items-center justify-center bg-black/60">
                <Text className="text-xl font-bold text-white">
                  +{remaining}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}