import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { DeviceEventEmitter } from "react-native";
import { VideoPlayer } from "expo-video";

import { useNetwork } from "@/components/networkConnection/NetworkContext";

interface Props {
  reels: any[];
  loadMore: () => void;
  reelId?: number;
}

export function useReelPlayer({
  reels,
  loadMore,
}: Props) {
  const {
    isOnline,
    serverReachable,
  } = useNetwork();

  const PAGE_SIZE = 5;

  const containerRef = useRef<any>(null);

  // Videos that have successfully loaded.
  // These can remain replayable when offline.
  const loadedVideos = useRef(
    new Set<number>()
  );

  const videoRefs = useRef(
    new Map<number, VideoPlayer>()
  );

  const progressRefs = useRef(
    new Map<number, number>()
  );

  const activeIdRef = useRef<number | null>(null);

  const [muted, setMuted] = useState(false);

  const [activeId, setActiveId] =
    useState<number | null>(null);

  // -----------------------------------------------
  // CONNECTION CHECK
  // -----------------------------------------------

  const canStream = isOnline && serverReachable;

  const canPlayVideo = useCallback(
    (id: number) => {
      // Streaming is allowed when the server is reachable.
      if (canStream) {
        return true;
      }

      // Offline playback is allowed for previously loaded videos.
      return loadedVideos.current.has(id);
    },
    [canStream]
  );

  // -----------------------------------------------
  // REGISTER VIDEO
  // -----------------------------------------------

  const registerVideo = useCallback(
    (id: number, player: VideoPlayer) => {
      videoRefs.current.set(id, player);

      player.muted = true;
    },
    []
  );

  // -----------------------------------------------
  // UNREGISTER VIDEO
  // -----------------------------------------------

  const unregisterVideo = useCallback(
    (id: number) => {
      videoRefs.current.delete(id);
      progressRefs.current.delete(id);
    },
    []
  );

  // -----------------------------------------------
  // SET ACTIVE REEL
  // -----------------------------------------------

  const activateReel = useCallback(
    (id: number) => {
      const video = videoRefs.current.get(id);

      if (!video) {
        return;
      }

      // Do not attempt to stream a new video offline.
      // Previously loaded videos remain playable.
      if (!canPlayVideo(id)) {
        return;
      }

      videoRefs.current.forEach(
        (player, playerId) => {
          try {
            if (playerId === id) {
              player.muted = muted;
              player.play();
            } else {
              player.pause();
              player.muted = true;

              // IMPORTANT:
              // Do not reset currentTime here.
              // Keeping the position allows previously
              // loaded videos to replay when offline.
            }
          } catch (error) {
            console.warn(
              "[REELS] Player activation error:",
              playerId,
              error
            );
          }
        }
      );

      activeIdRef.current = id;
      setActiveId(id);
    },
    [canPlayVideo, muted]
  );

  // -----------------------------------------------
  // VIDEO VISIBILITY
  // -----------------------------------------------

  const setVideoVisibility = useCallback(
    (
      id: number,
      visible: boolean,
      visibilityRatio = 1
    ) => {
      const video = videoRefs.current.get(id);

      if (!video) {
        return;
      }

      if (
        visible &&
        visibilityRatio >= 0.8
      ) {
        activateReel(id);
        return;
      }

      try {
        video.pause();
        video.muted = true;

        // Never reset playback position here.
        // Offline replay must remain possible.
      } catch {}
    },
    [activateReel]
  );

  // -----------------------------------------------
  // INFINITE LOADING
  // -----------------------------------------------

  useEffect(() => {
    if (activeId === null) {
      return;
    }

    const index = reels.findIndex(
      (reel) => reel.id === activeId
    );

    if (index === -1) {
      return;
    }

    if (
      index >= reels.length - 2 &&
      reels.length >= PAGE_SIZE &&
      canStream
    ) {
      loadMore();
    }

  }, [
    activeId,
    reels,
    loadMore,
    canStream,
  ]);

  // -----------------------------------------------
  // NETWORK RECONNECTION
  // -----------------------------------------------

  useEffect(() => {
    const resumeActiveVideo = () => {
      const id = activeIdRef.current;

      if (id === null) {
        return;
      }

      const video = videoRefs.current.get(id);

      if (!video) {
        return;
      }

      // Previously loaded videos can play offline.
      if (!canPlayVideo(id)) {
        return;
      }

      try {
        video.muted = muted;
        video.play();
      } catch (error) {
        console.warn(
          "[REELS] Failed to resume video:",
          error
        );
      }
    };

    const subscription =
      DeviceEventEmitter.addListener(
        "network-reconnected",
        resumeActiveVideo
      );

    return () => {
      subscription.remove();
    };

  }, [canPlayVideo, muted]);

  // -----------------------------------------------
  // GLOBAL MUTE SYNCHRONIZATION
  // -----------------------------------------------

  useEffect(() => {
    const subscription =
      DeviceEventEmitter.addListener(
        "toggle-reel-mute",
        (value: boolean) => {
          setMuted(value);

          videoRefs.current.forEach(
            (video, id) => {
              try {
                video.muted =
                  id === activeIdRef.current
                    ? value
                    : true;
              } catch {}
            }
          );
        }
      );

    return () => {
      subscription.remove();
    };
  }, []);

  // -----------------------------------------------
  // TOGGLE MUTE
  // -----------------------------------------------

  const toggleMute = useCallback(() => {
    setMuted((previous) => {
      const value = !previous;

      videoRefs.current.forEach(
        (video, id) => {
          try {
            video.muted =
              id === activeIdRef.current
                ? value
                : true;
          } catch {}
        }
      );

      DeviceEventEmitter.emit(
        "toggle-reel-mute",
        value
      );

      return value;
    });
  }, []);

  return {
    containerRef,

    videoRefs,
    progressRefs,
    loadedVideos,

    muted,
    activeId,
    setActiveId,

    toggleMute,

    registerVideo,
    unregisterVideo,

    setVideoVisibility,
    activateReel,

    canPlayVideo,
  };
}