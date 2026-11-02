import {
  Heart,
  MessageCircle,
  Eye,
  Volume2,
  MoreVertical,
  VolumeX,
  Bookmark,
} from "lucide-react-native";

import { DeviceEventEmitter, Pressable, Text, View } from "react-native";

import ShareButton from "@/components/share/ShareButton";
import { useShareSheet } from "@/components/share/ShareContext";
import { formatCount } from "@/utils/formatCount";

interface ReelActionsProps {
  reel: any;
  muted: boolean;
  videoRefs: React.MutableRefObject<
    Map<number, any>
  >;
  handleLike: (reel: any) => void;
  handleBookmark: (reel: any) => void;
  setOpenCommentsPostId: (
    id: number
  ) => void;
  onMenuClick: () => void;
}

export default function ReelActions({
  reel,
  muted,
  videoRefs,
  handleLike,
  handleBookmark,
  setOpenCommentsPostId,
  onMenuClick,
}: ReelActionsProps) {
  const { showShare } = useShareSheet();

  const toggleMute = () => {
    const newMuted = !muted;

    videoRefs.current.forEach((video) => {
      if (video) {
        // Supports native video refs that expose a muted property.
        if ("muted" in video) {
          video.muted = newMuted;
        }

        // Supports expo-video players.
        if (video.player && "muted" in video.player) {
          video.player.muted = newMuted;
        }
      }
    });

    DeviceEventEmitter.emit(
      "toggle-reel-mute",
      newMuted
    );
  };

  return (
    <>
      {/* Right-side gradient */}
      <View className="absolute inset-y-0 right-0 z-40 w-24 bg-black/10" />

      {/* Action buttons */}
      <View className="absolute bottom-6 right-3 z-50 flex-col items-center gap-4">
        {/* Like */}
        <Pressable
          onPress={() => handleLike(reel)}
          className="items-center"
        >
          <View className="items-center">
            <View
              className={`rounded-full bg-black/25 p-2 ${
                reel.is_liked ? "bg-black/35" : ""
              }`}
            >
              <Heart
                size={28}
                color={
                  reel.is_liked
                    ? "#dc2626"
                    : "#ffffff"
                }
                fill={
                  reel.is_liked
                    ? "#dc2626"
                    : "transparent"
                }
              />
            </View>

            {reel.likes_count > 0 && (
              <Text className="mt-1 text-xs font-medium text-white">
                {formatCount(reel.likes_count)}
              </Text>
            )}
          </View>
        </Pressable>

        {/* Comments */}
        <Pressable
          onPress={() =>
            setOpenCommentsPostId(reel.id)
          }
          className="items-center"
        >
          <View className="items-center">
            <View className="rounded-full bg-black/25 p-2">
              <MessageCircle
                size={28}
                color="#ffffff"
              />
            </View>

            {reel.comments_count > 0 && (
              <Text className="mt-1 text-xs font-medium text-white">
                {formatCount(reel.comments_count)}
              </Text>
            )}
          </View>
        </Pressable>

        {/* Views */}
        <View className="items-center">
          <View className="rounded-full bg-black/25 p-2">
            <Eye
              size={28}
              color="#ffffff"
            />
          </View>

          {reel.views_count > 0 && (
            <Text className="mt-1 text-xs font-medium text-white">
              {formatCount(reel.views_count)}
            </Text>
          )}
        </View>

        {/* Share */}
        <ShareButton
          post={reel}
          vertical
          dark
          onOpen={showShare}
          sharesCount={reel.shares_count}
        />

        {/* Bookmark */}
        <Pressable
          onPress={() => handleBookmark(reel)}
          className="items-center"
        >
          <View className="rounded-full bg-black/25 p-2">
            <Bookmark
              size={28}
              color={
                reel.bookmarked
                  ? "#2563eb"
                  : "#ffffff"
              }
              fill={
                reel.bookmarked
                  ? "#2563eb"
                  : "transparent"
              }
            />
          </View>
        </Pressable>

        {/* Mute */}
        <Pressable
          onPress={toggleMute}
          className="items-center"
        >
          <View className="rounded-full bg-black/25 p-2">
            {muted ? (
              <VolumeX
                size={28}
                color="#ffffff"
              />
            ) : (
              <Volume2
                size={28}
                color="#ffffff"
              />
            )}
          </View>
        </Pressable>

        {/* Menu */}
        <Pressable
          onPress={onMenuClick}
          className="rounded-full bg-black/25 p-2"
        >
          <MoreVertical
            size={22}
            color="#ffffff"
          />
        </Pressable>
      </View>
    </>
  );
}