import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  Text,
  View,
} from "react-native";
import {
  useVideoPlayer,
  VideoView,
} from "expo-video";
import { Heart } from "lucide-react-native";

import ReelSpinner from "@/components/Spinner";
import { useSmartPostView } from "@/lib/useSmartPostView";
import ReelActions from "./ReelActions";
import ReelControls from "./ReelControls";
import { useNetwork } from "@/components/networkConnection/NetworkContext";
import ReelSkeleton from "./ReelSkeleton";
import ReelCaption from "./ReelCaption";
import ReelMenu from "./ReelMenu";
import ReelReportModal from "./ReelReportModal";
import { usePostSocket } from "@/hooks/usePostSocket";
import { useNavigation } from "@/utils/useNavigation";
import { useDoubleTapLike } from "@/reelsHook/useDoubleTapLike";
import { useReelBuffer } from "@/reelsHook/useReelBuffer";

interface ReelItemProps {
  reel: any;
  player: any;
  reelsState: any;
  index: number;
  reels: any[];
}

export default function ReelItem({
  reel,
  player,
  reelsState,
  index,
  reels,
}: ReelItemProps) {
  const [progress, setProgress] = useState(0);

  const { back } = useNavigation();

  const {
    isOnline,
    serverReachable,
  } = useNetwork();

  const {
    showHeart,
    handleDoubleTap,
  } = useDoubleTapLike({
    handleLike: reelsState.handleLike,
  });

  const {
    buffering,
    setBuffering,
    showSpinner,
  } = useReelBuffer();

  const reelVideoRef = useRef<any>(null);

  const [playing, setPlaying] = useState(true);
  const [showControls, setShowControls] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [loaded, setLoaded] = useState(
    player.loadedVideos.current.has(reel.id)
  );

  const controlsTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);

  const videoUri =
    reel.media_files?.[0]?.file_url ?? "";

  const videoPlayer = useVideoPlayer(
    videoUri,
    (instance) => {
      instance.loop = true;
      instance.muted = player.muted;
    }
  );

  const currentIndex = reels.findIndex(
    (r: any) => r.id === player.activeId
  );

  const reelIndex = reels.findIndex(
    (r: any) => r.id === reel.id
  );

  const isActive =
    player.activeId === reel.id;

  const currentPreload =
    reelIndex === currentIndex
      ? "auto"
      : reelIndex === currentIndex + 1
        ? "metadata"
        : "none";

  /*
   * Keep the native player available to the
   * existing reel actions/controls.
   */
  useEffect(() => {
    reelVideoRef.current = videoPlayer;

    player.videoRefs.current.set(
      reel.id,
      videoPlayer
    );

    return () => {
      if (
        player.videoRefs.current.get(reel.id) ===
        videoPlayer
      ) {
        player.videoRefs.current.delete(
          reel.id
        );
      }
    };
  }, [reel.id, videoPlayer]);

  /*
   * Smart post view.
   *
   * The native video player is used as the
   * reference instead of HTMLVideoElement.
   */
  useSmartPostView({
    post: reel,
    ref: reelVideoRef,
    onViewed: (views) => {
      reelsState.setReels((prev: any[]) =>
        prev.map((r: any) =>
          r.id === reel.id
            ? {
                ...r,
                views_count: views,
              }
            : r
        )
      );
    },
  });

  /*
   * Post socket.
   */
  usePostSocket({
    postId: reel.id,

    onStats: (data) => {
      reelsState.setReels((prev: any[]) =>
        prev.map((r: any) =>
          r.id === data.post_id
            ? {
                ...r,
                likes_count: data.likes_count,
                comments_count:
                  data.comments_count,
                shares_count:
                  data.shares_count,
                views_count:
                  data.views_count,
              }
            : r
        )
      );
    },

    onNewComment: (data) => {
      reelsState.setReels((prev: any[]) =>
        prev.map((r: any) =>
          r.id === data.post_id
            ? {
                ...r,
                comments_count:
                  data.comments_count,
              }
            : r
        )
      );
    },

    onCommentDeleted: (data) => {
      reelsState.setReels((prev: any[]) =>
        prev.map((r: any) =>
          r.id === data.post_id
            ? {
                ...r,
                comments_count:
                  data.comments_count,
              }
            : r
        )
      );
    },
  });

  /*
   * Keep player state synchronized with
   * the active reel and mute state.
   */
  useEffect(() => {
    if (!videoPlayer) return;

    videoPlayer.muted = player.muted;

    if (isActive) {
      try {
        videoPlayer.play();
        setPlaying(true);
      } catch {
        // Ignore autoplay failures.
      }
    } else {
      try {
        videoPlayer.pause();
      } catch {
        // Ignore pause failures.
      }

      setPlaying(false);

      if (isOnline) {
        try {
          videoPlayer.currentTime = 0;
        } catch {
          // Ignore seek failures.
        }
      }

      videoPlayer.muted = true;
    }
  }, [
    player.activeId,
    player.muted,
    reel.id,
    videoPlayer,
    isActive,
    isOnline,
  ]);

  /*
   * Monitor native video playback and progress.
   */
  useEffect(() => {
    if (!videoPlayer) return;

    const interval = setInterval(() => {
      const duration =
        Number(videoPlayer.duration) || 0;

      const currentTime =
        Number(videoPlayer.currentTime) || 0;

      if (duration > 0) {
        const value = Math.min(
          100,
          Math.max(
            0,
            (currentTime / duration) * 100
          )
        );

        player.progressRefs.current.set(
          reel.id,
          value
        );

        setProgress(value);
      }

      const isPlaying =
        videoPlayer.playing === true;

      setPlaying(isPlaying);

      if (
        videoPlayer.status === "readyToPlay"
      ) {
        if (
          !player.loadedVideos.current.has(
            reel.id
          )
        ) {
          player.loadedVideos.current.add(
            reel.id
          );

          setLoaded(true);
        }

        setBuffering(false);
      }

      if (
        videoPlayer.status === "loading"
      ) {
        setBuffering(true);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [
    videoPlayer,
    reel.id,
    player,
    setBuffering,
  ]);

  /*
   * Tap handling.
   */
  const handleReelPress = () => {
    handleDoubleTap(reel);

    setShowControls(true);

    if (controlsTimeoutRef.current) {
      clearTimeout(
        controlsTimeoutRef.current
      );
    }

    controlsTimeoutRef.current =
      setTimeout(() => {
        setShowControls(false);
      }, 2500);
  };

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(
          controlsTimeoutRef.current
        );
      }
    };
  }, []);

  const isOwner =
    reel.user?.id ===
    reelsState.currentUser?.id;

  return (
    <Pressable
      onPress={handleReelPress}
      className="relative w-full flex-1 overflow-hidden bg-black"
    >
      {/* Video */}
      <VideoView
        player={videoPlayer}
        nativeControls={false}
        contentFit="cover"
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
        }}
      />

      {/* Loading skeleton */}
      {!loaded && <ReelSkeleton />}

      {/* Reel actions */}
      <ReelActions
        reel={reel}
        muted={player.muted}
        videoRefs={player.videoRefs}
        handleBookmark={
          reelsState.handleBookmark
        }
        handleLike={reelsState.handleLike}
        setOpenCommentsPostId={
          reelsState.setOpenCommentsPostId
        }
        onMenuClick={() =>
          setMenuOpen(true)
        }
      />

      {/* Playback controls */}
      <ReelControls
        show={showControls}
        video={videoPlayer}
        playing={playing}
        setPlaying={setPlaying}
      />

      {/* Report modal */}
      <ReelReportModal
        open={reportOpen}
        onClose={() =>
          setReportOpen(false)
        }
        onSubmit={(reason, details) =>
          reelsState.handleReport(
            reel.id,
            reason,
            details
          )
        }
      />

      {/* Caption */}
      <ReelCaption
        reel={reel}
        currentUser={
          reelsState.currentUser
        }
        starredUsers={
          reelsState.starredUsers
        }
        toggleStar={
          reelsState.toggleStar
        }
      />

      {/* Menu */}
      <ReelMenu
        open={menuOpen}
        isOwner={isOwner}
        reelId={reel.id}
        username={
          reel.user?.username
        }
        onClose={() =>
          setMenuOpen(false)
        }
        onReport={() => {
          setMenuOpen(false);
          setReportOpen(true);
        }}
        onMute={() =>
          reelsState.handleMute(
            reel.user.id
          )
        }
        onBlock={() => {
          reelsState.handleBlock(
            reel.user.id,
            reel.user.username
          );
        }}
        onDelete={() =>
          reelsState.handleDelete(
            reel.id
          )
        }
        onEdit={() =>
          reelsState.handleEdit(
            reel.id
          )
        }
      />

      {/* Progress bar */}
      <View className="absolute bottom-0 left-0 right-0 z-40 h-1 bg-white/30">
        <View
          className="h-full bg-white"
          style={{
            width: `${progress}%`,
          }}
        />
      </View>

      {/* Back button */}
      <View className="absolute left-3 top-4 z-50">
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            back();
          }}
          className="flex-row items-center rounded-full bg-black/40 px-3 py-2"
        >
          <Text className="mr-2 text-2xl text-white">
            ←
          </Text>

          <Text className="text-sm font-medium text-white">
            Entertainment Reels
          </Text>
        </Pressable>
      </View>

      {/* Double-tap heart */}
      {showHeart[reel.id] && (
        <View className="absolute inset-0 z-50 items-center justify-center">
          <Heart
            size={80}
            color="#ef4444"
            fill="#ef4444"
          />
        </View>
      )}

      {/* Buffer spinner */}
      {!loaded &&
        showSpinner &&
        isOnline && (
          <View className="absolute inset-0 z-50 items-center justify-center">
            <ReelSpinner
              show={showSpinner}
            />
          </View>
        )}

      {/* Offline indicator */}
      {!isOnline && (
        <View className="absolute left-0 right-0 top-0 z-50 items-center bg-black/50 px-3 py-1">
          <Text className="text-xs text-white">
            You're offline
          </Text>
        </View>
      )}
    </Pressable>
  );
}