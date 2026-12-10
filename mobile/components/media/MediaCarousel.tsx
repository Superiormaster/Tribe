import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { normalizeImageUri } from "@/utils/normalizeImageUri";

import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";

import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  runOnJS,
} from "react-native-reanimated";

import {
  useVideoPlayer,
  VideoView,
} from "expo-video";

interface Props {
  media: any[];
  index: number;
  setIndex: (i: number) => void;
}

const getMediaUrl = (
  value: unknown
): string => {
  return normalizeImageUri(value) || "";
};

// ----------------------------------
// ZOOMABLE IMAGE
// ----------------------------------

function ZoomableImage({
  uri,
  onZoomChange,
}: {
  uri: string;
  onZoomChange: (zoomed: boolean) => void;
}) {
  const safeUri = normalizeImageUri(uri);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: scale.value,
      },
    ],
  }));

  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      const nextScale = Math.max(
        1,
        Math.min(
          5,
          savedScale.value * event.scale
        )
      );

      scale.value = nextScale;

      runOnJS(onZoomChange)(
        nextScale > 1.05
      );
    })
    .onEnd(() => {
      savedScale.value = scale.value;

      if (scale.value <= 1) {
        scale.value = withSpring(1);
        savedScale.value = 1;

        runOnJS(onZoomChange)(false);
      }
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1) {
        scale.value = withSpring(1);
        savedScale.value = 1;

        runOnJS(onZoomChange)(false);
      } else {
        scale.value = withSpring(2);
        savedScale.value = 2;

        runOnJS(onZoomChange)(true);
      }
    });

  const gesture = Gesture.Simultaneous(
    pinchGesture,
    doubleTapGesture
  );

  return (
    <GestureDetector gesture={gesture}>
      <View className="flex-1 w-full items-center justify-center overflow-hidden">
        <Animated.Image
          source={{ uri: safeUri! }}
          resizeMode="contain"
          style={[
            {
              width: "100%",
              height: "100%",
            },
            animatedStyle,
          ]}
        />
      </View>
    </GestureDetector>
  );
}

// ----------------------------------
// VIDEO
// ----------------------------------

function MediaVideo({
  uri,
  isActive,
}: {
  uri: string;
  isActive: boolean;
}) {
  const player = useVideoPlayer(
    uri || null,
    (player) => {
      player.loop = false;
    }
  );

  useEffect(() => {
    if (!uri) return;

    if (isActive) {
      player.play();
    } else {
      player.pause();
    }
  }, [
    isActive,
    player,
    uri,
  ]);

  if (!uri) {
    return (
      <View className="flex-1 items-center justify-center bg-black">
        <Text className="text-white">
          Video unavailable
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 w-full items-center justify-center bg-black">
      <VideoView
        player={player}
        nativeControls
        contentFit="contain"
        style={{
          width: "100%",
          height: "100%",
        }}
      />
    </View>
  );
}

// ----------------------------------
// CAROUSEL
// ----------------------------------

export default function MediaCarousel({
  media,
  index,
  setIndex,
}: Props) {
  const { width } = useWindowDimensions();

  const [isZoomed, setIsZoomed] =
    useState(false);

  const flatListRef =
    useRef<FlatList<any>>(null);

  const safeMedia = Array.isArray(media)
    ? media
    : [];

  const safeIndex = Math.max(
    0,
    Math.min(
      index,
      Math.max(0, safeMedia.length - 1)
    )
  );

  const handleScrollEnd = useCallback(
    (
      event: NativeSyntheticEvent<NativeScrollEvent>
    ) => {
      if (isZoomed) return;

      const offsetX =
        event.nativeEvent.contentOffset.x;

      const nextIndex = Math.round(
        offsetX / width
      );

      if (
        nextIndex >= 0 &&
        nextIndex < safeMedia.length &&
        nextIndex !== index
      ) {
        setIndex(nextIndex);
        setIsZoomed(false);
      }
    },
    [
      index,
      isZoomed,
      safeMedia.length,
      setIndex,
      width,
    ]
  );

  useEffect(() => {
    if (
      !flatListRef.current ||
      safeMedia.length === 0
    ) {
      return;
    }

    const targetIndex = Math.max(
      0,
      Math.min(
        index,
        safeMedia.length - 1
      )
    );

    requestAnimationFrame(() => {
      flatListRef.current?.scrollToOffset({
        offset: targetIndex * width,
        animated: false,
      });
    });
  }, [
    index,
    safeMedia.length,
    width,
  ]);

  useEffect(() => {
    setIsZoomed(false);
  }, [index]);

  const renderItem = ({
    item,
    index: itemIndex,
  }: {
    item: any;
    index: number;
  }) => {
    const fileUrl = getMediaUrl(
      item?.file_url
    );

    const thumbnailUrl = getMediaUrl(
      item?.thumbnail_url
    );

    const isVideo =
      item?.media_type === "video";

    return (
      <View
        style={{
          width,
        }}
        className="flex-1 items-center justify-center bg-black"
      >
        {isVideo ? (
          <MediaVideo
            uri={fileUrl}
            isActive={
              itemIndex === safeIndex
            }
          />
        ) : fileUrl || thumbnailUrl ? (
          <ZoomableImage
            uri={fileUrl || thumbnailUrl}
            onZoomChange={setIsZoomed}
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <Text className="text-white">
              Image unavailable
            </Text>
          </View>
        )}
      </View>
    );
  };

  if (safeMedia.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-black">
        <Text className="text-white">
          No media available
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black">
      <FlatList
        ref={flatListRef}
        data={safeMedia}
        keyExtractor={(item, i) =>
          String(
            item?.id ??
            normalizeImageUri(item?.file_url) ??
            normalizeImageUri(item?.thumbnail_url) ??
            i
          )
        }
        renderItem={renderItem}
        horizontal
        pagingEnabled
        scrollEnabled={!isZoomed}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        initialScrollIndex={safeIndex}
        getItemLayout={(_, i) => ({
          length: width,
          offset: width * i,
          index: i,
        })}
        onScrollToIndexFailed={(info) => {
          flatListRef.current?.scrollToOffset({
            offset: info.index * width,
            animated: false,
          });
        }}
        windowSize={3}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
      />

      {/* Pagination */}
      {safeMedia.length > 1 && (
        <View className="absolute bottom-4 left-0 right-0 flex-row items-center justify-center gap-2">
          {safeMedia.map((_, i) => (
            <View
              key={i}
              className={
                i === safeIndex
                  ? "h-2 w-2 rounded-full bg-white"
                  : "h-2 w-2 rounded-full bg-white/40"
              }
            />
          ))}
        </View>
      )}
    </View>
  );
}