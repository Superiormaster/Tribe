import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  Text,
  View,
  DeviceEventEmitter as RNDeviceEventEmitter,
} from "react-native";

import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";

import {
  useVideoPlayer,
  VideoView,
} from "expo-video";

import { Reply, Play } from "lucide-react-native";

import {
  normalizeMediaList,
  MediaItem,
} from "@/utils/chat/MediaNormalizer";

import { useNetwork } from "@/components/networkConnection/NetworkContext";

interface PreviewViewerProps {
  files: any[];
  index: number;
  setIndex: (
    index:
      | number
      | ((prev: number) => number)
  ) => void;
  onClose: () => void;
  msg: any;
  onReply?: (msg: any) => void;
  isMine?: boolean;
}

const { width: SCREEN_WIDTH } =
  Dimensions.get("window");

type ZoomableImageProps = {
  uri: string;
  onZoomChange: (
    zoomed: boolean
  ) => void;
};

function ZoomableImage({
  uri,
  onZoomChange,
}: ZoomableImageProps) {
  const scale = useRef(1);
  const savedScale = useRef(1);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      const nextScale = Math.min(
        5,
        Math.max(
          1,
          savedScale.current *
            event.scale
        )
      );

      scale.current = nextScale;

      onZoomChange(
        nextScale > 1
      );
    })
    .onEnd(() => {
      savedScale.current =
        scale.current;

      if (scale.current <= 1) {
        scale.current = 1;
        savedScale.current = 1;

        onZoomChange(false);
      }
    });

  const doubleTapGesture =
    Gesture.Tap()
      .numberOfTaps(2)
      .onEnd(() => {
        if (scale.current > 1) {
          scale.current = 1;
          savedScale.current = 1;

          onZoomChange(false);
        } else {
          scale.current = 2;
          savedScale.current = 2;

          onZoomChange(true);
        }
      });

  const gesture =
    Gesture.Simultaneous(
      pinchGesture,
      doubleTapGesture
    );

  return (
    <GestureDetector gesture={gesture}>
      <View className="h-full w-full items-center justify-center overflow-hidden">
        <Image
          source={{ uri }}
          resizeMode="contain"
          className="h-full w-full"
          style={{
            transform: [
              {
                scale: scale.current,
              },
            ],
          }}
        />
      </View>
    </GestureDetector>
  );
}

type VideoMediaProps = {
  uri: string;
  thumbnail?: string;
  isActive: boolean;
  reconnecting: boolean;
  videoLoading: boolean;
  videoError: boolean;
  isOnline: boolean;
  serverReachable: boolean;
  onPlayingChange?: (playing: boolean) => void;
  onLoading?: (loading: boolean) => void;
  onError?: () => void;
};

function VideoMedia({
  uri,
  thumbnail,
  isActive,
  reconnecting,
  videoLoading,
  videoError,
  isOnline,
  serverReachable,
  onPlayingChange,
  onLoading,
  onError,
}: VideoMediaProps) {
  const player = useVideoPlayer(uri, (player) => {
    player.loop = false;
  });

  const [hasStarted, setHasStarted] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const handlePlay = useCallback(() => {
    if (!isActive || !isOnline || !serverReachable) {
      return;
    }

    setHasStarted(true);
    setIsPreparing(true);
    onLoading?.(true);

    try {
      player.play();
    } catch (error) {
      console.warn("[PREVIEW] Video playback failed:", error);
      setIsPreparing(false);
      onLoading?.(false);
      onError?.();
    }
  }, [
    isActive,
    isOnline,
    serverReachable,
    player,
    onLoading,
    onError,
  ]);

  // Pause when this video is no longer active.
  useEffect(() => {
    if (!isActive) {
      try {
        player.pause();
      } catch {
        // Ignore pause errors.
      }
    }
  }, [isActive, player]);

  // Track the actual player status.
  useEffect(() => {
    const subscription = player.addListener(
      "statusChange",
      (event) => {
        if (event.status === "readyToPlay") {
          setIsPreparing(false);
          onLoading?.(false);
        }

        if (event.status === "error") {
          setIsPreparing(false);
          onLoading?.(false);
          onError?.();
        }
      }
    );

    return () => subscription.remove();
  }, [player, onLoading, onError]);

  // Report playback state.
  useEffect(() => {
    const subscription = player.addListener(
      "playingChange",
      (event) => {
        setIsPlaying(event.isPlaying);
  
        onPlayingChange?.(event.isPlaying);
  
        if (event.isPlaying) {
          setIsPreparing(false);
          onLoading?.(false);
        }
      }
    );
  
    return () => subscription.remove();
  }, [player, onLoading, onPlayingChange]);

  // Reset when the media source changes.
  useEffect(() => {
    setHasStarted(false);
    setIsPreparing(false);
    setIsPlaying(false);
  }, [uri]);

  const showThumbnail = !hasStarted;

  return (
    <View className="relative h-full w-full items-center justify-center bg-black">

      {/* THUMBNAIL */}
      {showThumbnail && (
        <>
          {thumbnail ? (
            <Image
              source={{ uri: thumbnail }}
              resizeMode="contain"
              className="absolute inset-0 h-full w-full"
            />
          ) : (
            <View className="absolute inset-0 items-center justify-center bg-gray-900">
              <Text className="text-sm text-gray-400">
                Video
              </Text>
            </View>
          )}

          {/* PLAY BUTTON */}
          <Pressable
            onPress={handlePlay}
            disabled={!isActive}
            className="absolute h-16 w-16 items-center justify-center rounded-full bg-black/60"
          >
            <Play
              size={32}
              color="#ffffff"
              fill="#ffffff"
            />
          </Pressable>
        </>
      )}

      {/* VIDEO PLAYER */}
      {hasStarted && (
        <VideoView
          player={player}
          nativeControls
          contentFit="contain"
          allowsFullscreen
          surfaceType="textureView"
          style={{
            width: "100%",
            height: "100%",
          }}
        />
      )}

      {/* LOADING */}
      {isActive &&
        hasStarted &&
        !isPlaying &&
        (isPreparing || videoLoading || reconnecting) && (
          <View className="absolute inset-0 items-center justify-center bg-black/20">
            <ActivityIndicator
              size="large"
              color="#ffffff"
            />
          </View>
        )}

      {/* OFFLINE */}
      {isActive && !isOnline && (
        <View className="absolute bottom-6 items-center rounded-lg bg-black/80 px-4 py-2">
          <Text className="text-sm text-white">
            Waiting for connection…
          </Text>
        </View>
      )}

      {/* SERVER UNREACHABLE */}
      {isActive && isOnline && !serverReachable && (
        <View className="absolute bottom-6 items-center rounded-lg bg-black/80 px-4 py-2">
          <Text className="text-sm text-white">
            Reconnecting…
          </Text>
        </View>
      )}

      {/* VIDEO ERROR */}
      {isActive && videoError && (
        <View className="absolute bottom-6 rounded-lg bg-black/80 px-4 py-2">
          <Text className="text-sm text-white">
            Unable to load video. Check your connection.
          </Text>
        </View>
      )}
    </View>
  );
}

export default function PreviewViewer({
  files,
  index,
  setIndex,
  onClose,
  msg,
  onReply,
  isMine,
}: PreviewViewerProps) {
  const {
    isOnline,
    serverReachable,
    reconnecting,
    finishReconnect,
  } = useNetwork();

  const media = useMemo<MediaItem[]>(
    () =>
      normalizeMediaList(files),
    [files]
  );

  const flatListRef =
    useRef<FlatList<MediaItem> | null>(
      null
    );

  const lastTime =
    useRef(0);

  const videoWasPlaying =
    useRef(false);

  const videoSourceRef =
    useRef<string | null>(null);

  const [isZoomed, setIsZoomed] =
    useState(false);

  const [videoError, setVideoError] =
    useState(false);

  const [videoLoading, setVideoLoading] =
    useState(false);

  const currentMedia =
    media[index] ?? null;

  useEffect(() => {
    if (media.length === 0) {
      return;
    }

    if (index < 0) {
      setIndex(0);
      return;
    }

    if (
      index >= media.length
    ) {
      setIndex(
        media.length - 1
      );
    }
  }, [
    media.length,
    index,
    setIndex,
  ]);

  useEffect(() => {
    if (!flatListRef.current) {
      return;
    }

    if (
      index < 0 ||
      index >= media.length
    ) {
      return;
    }

    flatListRef.current.scrollToIndex(
      {
        index,
        animated: false,
      }
    );
  }, [
    index,
    media.length,
  ]);

  useEffect(() => {
    setIsZoomed(false);
    setVideoError(false);
    setVideoLoading(false);

    lastTime.current = 0;
    videoWasPlaying.current =
      false;

    videoSourceRef.current =
      currentMedia?.type === "video"
        ? currentMedia.src
        : null;
  }, [
    index,
    currentMedia?.src,
    currentMedia?.type,
  ]);

  useEffect(() => {
    if (isOnline) {
      return;
    }

    if (
      currentMedia?.type !== "video"
    ) {
      return;
    }

    videoWasPlaying.current =
      true;
  }, [
    isOnline,
    currentMedia?.type,
  ]);

  const recoverVideo =
    useCallback(() => {
      if (
        currentMedia?.type !==
        "video"
      ) {
        return;
      }

      if (
        !isOnline ||
        !serverReachable
      ) {
        return;
      }

      setVideoError(false);
      setVideoLoading(true);

      try {
        setVideoLoading(false);
        finishReconnect();
      } catch {
        setVideoLoading(false);
        finishReconnect();
      }
    }, [
      currentMedia?.type,
      isOnline,
      serverReachable,
      finishReconnect,
    ]);

  useEffect(() => {
    const subscription =
      RNDeviceEventEmitter.addListener(
        "network-reconnected",
        () => {
          recoverVideo();
        }
      );
  
    return () => {
      subscription.remove();
    };
  }, [recoverVideo]);

  useEffect(() => {
    if (!isOnline) {
      return;
    }

    if (!serverReachable) {
      return;
    }

    if (!videoError) {
      return;
    }

    recoverVideo();
  }, [
    isOnline,
    serverReachable,
    videoError,
    recoverVideo,
  ]);

  const changeIndex =
    useCallback(
      (
        updater:
          | number
          | ((
              prev: number
            ) => number)
      ) => {
        setIndex(updater);
      },
      [setIndex]
    );

  const handleMomentumEnd =
    useCallback(
      (
        event: NativeSyntheticEvent<NativeScrollEvent>
      ) => {
        if (isZoomed) {
          return;
        }

        const offsetX =
          event.nativeEvent
            .contentOffset.x;

        const nextIndex =
          Math.round(
            offsetX /
              SCREEN_WIDTH
          );

        if (
          nextIndex >= 0 &&
          nextIndex <
            media.length &&
          nextIndex !== index
        ) {
          changeIndex(
            nextIndex
          );

          setIsZoomed(false);
        }
      },
      [
        isZoomed,
        media.length,
        index,
        changeIndex,
      ]
    );

  const renderItem =
    useCallback(
      ({
        item,
        index: itemIndex,
      }: {
        item: MediaItem;
        index: number;
      }) => {
        const itemIsImage =
          item.type === "image";

        const itemIsVideo =
          item.type === "video";

        const isActive =
          itemIndex === index;

        return (
          <View
            style={{
              width: SCREEN_WIDTH,
            }}
            className="h-full items-center justify-center bg-black"
          >
            {/* IMAGE */}
            {itemIsImage && (
              <ZoomableImage
                uri={item.src}
                onZoomChange={
                  setIsZoomed
                }
              />
            )}

            {/* VIDEO */}
            {itemIsVideo && (
              <VideoMedia
                uri={item.src}
                thumbnail={
                  item.thumbnail ?? undefined
                }
                isActive={
                  isActive
                }
                reconnecting={
                  reconnecting
                }
                videoLoading={
                  isActive &&
                  videoLoading
                }
                videoError={
                  isActive &&
                  videoError
                }
                isOnline={
                  isOnline
                }
                serverReachable={
                  serverReachable
                }
                onLoading={
                  isActive
                    ? setVideoLoading
                    : undefined
                }
                onError={() => {
                  if (!isActive) {
                    return;
                  }

                  setVideoError(
                    true
                  );
                }}
              />
            )}
          </View>
        );
      },
      [
        index,
        reconnecting,
        videoLoading,
        videoError,
        isOnline,
        serverReachable,
      ]
    );

  const handleClose = () => {
    onClose();
  };

  if (!currentMedia) {
    return null;
  }

  return (
    <View className="absolute inset-0 z-[999] flex-1 bg-black">
      {/* HEADER */}
      <View
        className="
          absolute
          left-0
          right-0
          top-0
          z-[1000]
          flex-row
          items-center
          justify-between
          border-b
          border-white/10
          bg-black/80
          px-3
          py-3
        "
      >
        {/* COUNTER */}
        <View className="min-w-10">
          {media.length > 1 && (
            <Text className="text-sm text-gray-300">
              {index + 1} /{" "}
              {media.length}
            </Text>
          )}
        </View>

        {/* USER */}
        <View className="absolute left-0 right-0 items-center">
          <Text className="text-sm font-semibold text-white">
            {isMine
              ? "You"
              : msg?.username}
          </Text>
        </View>

        {/* CLOSE */}
        <Pressable
          onPress={handleClose}
          className="z-10 px-2 py-1"
        >
          <Text className="text-lg text-white">
            ✕
          </Text>
        </Pressable>
      </View>

      {/* MEDIA */}
      <View className="flex-1 pt-12">
        <FlatList
          ref={flatListRef}
          data={media}
          keyExtractor={(
            item,
            itemIndex
          ) =>
            `${item.src}-${itemIndex}`
          }
          renderItem={renderItem}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={
            false
          }
          scrollEnabled={
            !isZoomed
          }
          onMomentumScrollEnd={
            handleMomentumEnd
          }
          initialScrollIndex={
            index
          }
          getItemLayout={(
            _data,
            itemIndex
          ) => ({
            length: SCREEN_WIDTH,
            offset:
              SCREEN_WIDTH *
              itemIndex,
            index: itemIndex,
          })}
          onScrollToIndexFailed={(
            info
          ) => {
            setTimeout(() => {
              flatListRef.current?.scrollToIndex(
                {
                  index:
                    info.index,
                  animated:
                    false,
                }
              );
            }, 100);
          }}
        />
      </View>

      {/* CAPTION */}
      {msg?.caption && (
        <View className="bg-black/60 p-3">
          <Text className="text-sm text-white">
            {msg.caption}
          </Text>
        </View>
      )}

      {/* REPLY */}
      <Pressable
        onPress={() => {
          onReply?.(msg);
          onClose();
        }}
        className="
          absolute
          bottom-20
          right-4
          z-[1001]
          flex-row
          items-center
          gap-2
          rounded-full
          bg-white
          px-4
          py-2
          shadow-lg
        "
      >
        <Reply
          size={16}
          color="#000000"
        />

        <Text className="text-sm font-medium text-black">
          Reply
        </Text>
      </Pressable>
    </View>
  );
}