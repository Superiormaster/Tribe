import { Pause, Play } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

interface Props {
  show: boolean;
  video: any;
  playing: boolean;
  setPlaying: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function ReelControls({
  show,
  video,
  playing,
  setPlaying,
}: Props) {
  if (!show) return null;

  const seek = (seconds: number) => {
    if (!video) return;

    // Supports expo-video player refs.
    const player = video?.player ?? video;

    if (!player) return;

    const currentTime =
      typeof player.currentTime === "number"
        ? player.currentTime
        : 0;

    const duration =
      typeof player.duration === "number" &&
      Number.isFinite(player.duration)
        ? player.duration
        : 0;

    const nextTime = Math.max(
      0,
      Math.min(
        duration || currentTime + seconds,
        currentTime + seconds
      )
    );

    if ("currentTime" in player) {
      player.currentTime = nextTime;
    }
  };

  const togglePlayback = () => {
    if (!video) return;

    const player = video?.player ?? video;

    if (!player) return;

    if (playing) {
      player.pause?.();
      setPlaying(false);
    } else {
      player.play?.();
      setPlaying(true);
    }
  };

  return (
    <View className="absolute inset-0 z-30 items-center justify-center">
      <View className="flex-row items-center gap-10">
        {/* Rewind */}
        <Pressable
          className="rounded-full bg-black/50 px-3 py-2"
          onPress={(e) => {
            e.stopPropagation();
            seek(-10);
          }}
        >
          <Text className="font-medium text-white">
            -10s
          </Text>
        </Pressable>

        {/* Play / Pause */}
        <Pressable
          className="items-center justify-center rounded-full bg-black/60 p-4"
          onPress={(e) => {
            e.stopPropagation();
            togglePlayback();
          }}
        >
          {playing ? (
            <Pause
              size={32}
              color="#ffffff"
              fill="#ffffff"
            />
          ) : (
            <Play
              size={32}
              color="#ffffff"
              fill="#ffffff"
            />
          )}
        </Pressable>

        {/* Forward */}
        <Pressable
          className="rounded-full bg-black/50 px-3 py-2"
          onPress={(e) => {
            e.stopPropagation();
            seek(10);
          }}
        >
          <Text className="font-medium text-white">
            +10s
          </Text>
        </Pressable>
      </View>
    </View>
  );
}