import { useCallback, useEffect, useRef, useState } from "react";
import {
  Pressable,
  Text,
  View,
  Image,
} from "react-native";
import {
  useVideoPlayer,
  VideoView,
} from "expo-video";
import {
  Heart,
  RefreshCw,
  ArrowLeft,
} from "lucide-react-native";

import ReelSpinner from "@/components/Spinner";
import { useSmartPostView } from "@/lib/useSmartPostView";
import { useSmartBoostView } from "@/lib/useSmartBoostView";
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
  isVisible: boolean;
}

export default function ReelItem({
  reel,
  player,
  reelsState,
  index,
  reels,
  isVisible,
}: ReelItemProps) {
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [showControls, setShowControls] = useState(false);
  const [showTopBar, setShowTopBar] = useState(true);
  const [showThumbnail, setShowThumbnail] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [loaded, setLoaded] = useState(
    player.loadedVideos.current.has(reel.id)
  );

  const { back } = useNavigation();

  const { isOnline } = useNetwork();

  const {
    showHeart,
    handleDoubleTap,
  } = useDoubleTapLike({
    handleLike: reelsState.handleLike,
  });

  const {
    setBuffering,
    showSpinner,
  } = useReelBuffer();

  const reelVideoRef = useRef<any>(null);

  const controlsTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);

  const topBarTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);

  const videoMedia = reel.media_files?.find(
    (media: any) =>
      media.media_type === "video" &&
      media.file_url
  );
  
  const videoUri = videoMedia?.file_url ?? "";
  const thumbnailUri = videoMedia?.thumbnail_url ?? null;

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

  const isActive = isVisible;

  /*
   * Register native player in shared player refs.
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
        player.videoRefs.current.delete(reel.id);
      }
    };
  }, [reel.id, videoPlayer, player.videoRefs]);

  /*
   * Smart post view tracking.
   */
  const handleReelViewed = useCallback(
    (views: number) => {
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
    [reel.id, reelsState.setReels]
  );
  
  useSmartPostView({
    post: reel,
    ref: reelVideoRef,
    isVisible: isActive,
    onViewed: handleReelViewed,
  });

  /*
   * Smart boost view tracking.
   */
  useSmartBoostView({
    post: reel,
    mode: "reel",
    enabled: true,
  
    isVisible: isActive,
    isPlaying: videoPlayer.playing,
    isVideoReady: videoPlayer.status === "readyToPlay",
    isVideoEnded: false,
  
    videoCurrentTime: videoPlayer.currentTime,
    videoDuration: videoPlayer.duration,
  });

  /*
   * Post socket updates.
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
                comments_count: data.comments_count,
                shares_count: data.shares_count,
                views_count: data.views_count,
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
                comments_count: data.comments_count,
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
                comments_count: data.comments_count,
              }
            : r
        )
      );
    },
  });

  /*
   * Automatically play the currently visible reel.
   * Pause and reset inactive reels.
   */
  useEffect(() => {
    if (!videoPlayer) return;
  
    videoPlayer.muted = player.muted;
  
    if (isActive) {
      try {
        videoPlayer.play();
        setPlaying(true);
      } catch (error) {
        console.error(
          "Reel autoplay failed:",
          reel.id,
          error
        );
      }
    } else {
      try {
        videoPlayer.pause();
  
        videoPlayer.muted = true;
  
        // Reset playback position using expo-video API.
        videoPlayer.currentTime = 0;
  
        // Show the thumbnail while this reel is inactive.
        setShowThumbnail(true);
  
      } catch (error) {
        console.error(
          "Reel pause failed:",
          reel.id,
          error
        );
      }
  
      setPlaying(false);
    }
  }, [
    isActive,
    player.muted,
    videoPlayer,
    reel.id,
  ]);

  /*
   * Monitor playback, loading and progress.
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
          Math.max(0, (currentTime / duration) * 100)
        );

        player.progressRefs.current.set(
          reel.id,
          value
        );

        setProgress(value);
      }

      setPlaying(videoPlayer.playing === true);

      if (videoPlayer.status === "readyToPlay") {
        if (!player.loadedVideos.current.has(reel.id)) {
          player.loadedVideos.current.add(reel.id);
          setLoaded(true);
        }
      
        setBuffering(false);
      
        // Only remove the thumbnail when the active
        // video is actually playing.
        if (isActive && videoPlayer.playing) {
          setShowThumbnail(false);
        }
      } else if (videoPlayer.status === "loading") {
        setBuffering(true);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [
    videoPlayer,
    reel.id,
    player,
    isActive,
    setBuffering,
  ]);

  /*
   * Show top navigation temporarily.
   */
  const showTopBarTemporarily = () => {
    setShowTopBar(true);

    if (topBarTimeoutRef.current) {
      clearTimeout(topBarTimeoutRef.current);
    }

    topBarTimeoutRef.current = setTimeout(() => {
      setShowTopBar(false);
    }, 3000);
  };

  useEffect(() => {
    showTopBarTemporarily();

    return () => {
      if (topBarTimeoutRef.current) {
        clearTimeout(topBarTimeoutRef.current);
      }
    };
  }, [reel.id]);

  /*
   * Reel tap handling.
   */
  const handleReelPress = () => {
    handleDoubleTap(reel);

    showTopBarTemporarily();

    setShowControls(true);

    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }

    controlsTimeoutRef.current = setTimeout(() => {
      setShowControls(false);
    }, 2500);
  };

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }

      if (topBarTimeoutRef.current) {
        clearTimeout(topBarTimeoutRef.current);
      }
    };
  }, []);

  const isOwner =
    reel.user?.id === reelsState.currentUser?.id;

  return (
    <Pressable
      onPress={handleReelPress}
      className="relative w-full flex-1 overflow-hidden bg-black"
    >
      {/* Video Thumbnail Background */}
      {thumbnailUri && showThumbnail && (
        <Image
          source={{
            uri: thumbnailUri,
          }}
          resizeMode="cover"
          fadeDuration={0}
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            width: "100%",
            height: "100%",
            zIndex: 1,
          }}
        />
      )}
  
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

      {/* Loading Skeleton */}
      {!loaded && <ReelSkeleton />}

      {/* Reel Actions */}
      <ReelActions
        reel={reel}
        muted={player.muted}
        videoRefs={player.videoRefs}
        handleBookmark={reelsState.handleBookmark}
        handleLike={reelsState.handleLike}
        setOpenCommentsPostId={
          reelsState.setOpenCommentsPostId
        }
        onMenuClick={() => setMenuOpen(true)}
      />

      {/* Playback Controls */}
      <ReelControls
        show={showControls}
        video={videoPlayer}
        playing={playing}
        setPlaying={setPlaying}
      />

      {/* Report Modal */}
      <ReelReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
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
        currentUser={reelsState.currentUser}
        starredUsers={reelsState.starredUsers}
        toggleStar={reelsState.toggleStar}
      />

      {/* Reel Menu */}
      <ReelMenu
        open={menuOpen}
        isOwner={isOwner}
        reelId={reel.id}
        username={reel.user?.username}
        onClose={() => setMenuOpen(false)}
        onReport={() => {
          setMenuOpen(false);
          setReportOpen(true);
        }}
        onMute={() =>
          reelsState.handleMute(reel.user.id)
        }
        onBlock={() => {
          reelsState.handleBlock(
            reel.user.id,
            reel.user.username
          );
        }}
        onDelete={() =>
          reelsState.handleDelete(reel.id)
        }
        onEdit={() =>
          reelsState.handleEdit(reel.id)
        }
      />

      {/* Progress Bar */}
      <View className="absolute bottom-0 left-0 right-0 z-40 h-1 bg-white/30">
        <View
          className="h-full bg-white"
          style={{
            width: `${progress}%`,
          }}
        />
      </View>

      {/* Top Navigation */}
      {showTopBar && (
        <View className="absolute left-3 right-3 top-4 z-50 flex-row items-center justify-between">
          {/* Back Button */}
          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              back();
            }}
            className="flex-row items-center gap-3 rounded-full bg-black/40 px-3 py-2"
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft
              size={16}
              color="#6B7280"
            />

            <Text className="text-sm font-medium text-white">
              Entertainment Reels
            </Text>
          </Pressable>

          {/* Refresh Button */}
          <Pressable
            onPress={(event) => {
              event.stopPropagation();

              if (!reelsState.refreshingFeed) {
                void reelsState.refreshReels();
              }
            }}
            disabled={reelsState.refreshingFeed}
            accessibilityRole="button"
            accessibilityLabel={
              reelsState.refreshingFeed
                ? "Refreshing reels"
                : "Refresh reels"
            }
            className="h-11 w-11 items-center justify-center rounded-full bg-black/40"
          >
            <RefreshCw
              size={18}
              color="#FFFFFF"
            />
          </Pressable>
        </View>
      )}

      {/* Double Tap Heart */}
      {showHeart[reel.id] && (
        <View className="absolute inset-0 z-50 items-center justify-center">
          <Heart
            size={80}
            color="#EF4444"
            fill="#EF4444"
          />
        </View>
      )}

      {/* Buffer Spinner */}
      {!loaded && showSpinner && isOnline && (
        <View className="absolute inset-0 z-50 items-center justify-center">
          <ReelSpinner show={showSpinner} />
        </View>
      )}
    </Pressable>
  );
}