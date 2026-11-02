import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  View,
  useWindowDimensions,
} from "react-native";

import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";

import {
  useVideoPlayer,
  VideoView,
} from "expo-video";

interface Props {
  media: any[];
  index: number;
  setIndex: (i: number) => void;
}

function ZoomableImage({
  uri,
  onZoomChange,
}: {
  uri: string;
  onZoomChange: (zoomed: boolean) => void;
}) {
  const { width, height } = useWindowDimensions();

  const scaleRef = useRef(1);
  const savedScale = useRef(1);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      const nextScale = Math.max(
        1,
        Math.min(5, savedScale.current * event.scale)
      );

      scaleRef.current = nextScale;
      onZoomChange(nextScale > 1);
    })
    .onEnd(() => {
      savedScale.current = scaleRef.current;

      if (scaleRef.current <= 1) {
        scaleRef.current = 1;
        savedScale.current = 1;
        onZoomChange(false);
      }
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scaleRef.current > 1) {
        scaleRef.current = 1;
        savedScale.current = 1;
        onZoomChange(false);
      } else {
        scaleRef.current = 2;
        savedScale.current = 2;
        onZoomChange(true);
      }
    });

  const panGesture = Gesture.Pan()
    .enabled(scaleRef.current > 1)
    .onUpdate(() => {});

  const gesture = Gesture.Simultaneous(
    pinchGesture,
    doubleTapGesture,
    panGesture
  );

  return (
    <GestureDetector gesture={gesture}>
      <View className="h-full w-full items-center justify-center overflow-hidden">
        <Image
          source={{ uri }}
          resizeMode="contain"
          style={{
            width,
            height,
            transform: [
              {
                scale: scaleRef.current,
              },
            ],
          }}
        />
      </View>
    </GestureDetector>
  );
}

function MediaVideo({
  uri,
}: {
  uri: string;
}) {
  const player = useVideoPlayer(uri, (player) => {
    player.loop = false;
    player.play();
  });

  return (
    <View className="h-full w-full items-center justify-center">
      <VideoView
        player={player}
        nativeControls
        contentFit="contain"
        className="h-full w-full"
      />
    </View>
  );
}

export default function MediaCarousel({
  media,
  index,
  setIndex,
}: Props) {
  const { width } = useWindowDimensions();
  const [isZoomed, setIsZoomed] = useState(false);

  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!flatListRef.current || !media.length) return;

    flatListRef.current.scrollToIndex({
      index,
      animated: false,
    });
  }, [index, media.length]);

  const handleScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    if (isZoomed) return;

    const offsetX = event.nativeEvent.contentOffset.x;
    const nextIndex = Math.round(offsetX / width);

    if (
      nextIndex >= 0 &&
      nextIndex < media.length &&
      nextIndex !== index
    ) {
      setIndex(nextIndex);
      setIsZoomed(false);
    }
  };

  const renderItem = ({
    item,
  }: {
    item: any;
    index: number;
  }) => {
    return (
      <View
        style={{ width }}
        className="h-full items-center justify-center bg-black"
      >
        {item.media_type === "image" ? (
          <ZoomableImage
            uri={item.file_url}
            onZoomChange={setIsZoomed}
          />
        ) : (
          <MediaVideo uri={item.file_url} />
        )}
      </View>
    );
  };

  return (
    <View className="flex-1 bg-black">
      <FlatList
        ref={flatListRef}
        data={media}
        keyExtractor={(_, i) => String(i)}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={!isZoomed}
        onMomentumScrollEnd={handleScrollEnd}
        initialScrollIndex={index}
        getItemLayout={(_, i) => ({
          length: width,
          offset: width * i,
          index: i,
        })}
        onScrollToIndexFailed={(info) => {
          setTimeout(() => {
            flatListRef.current?.scrollToIndex({
              index: info.index,
              animated: false,
            });
          }, 100);
        }}
      />

      {/* Pagination */}
      {media.length > 1 && (
        <View className="absolute bottom-4 left-0 right-0 flex-row items-center justify-center gap-2">
          {media.map((_, i) => (
            <View
              key={i}
              className={
                i === index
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