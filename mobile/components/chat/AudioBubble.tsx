import React, {
useEffect,
useRef,
useState,
} from "react";

import {
ActivityIndicator,
Pressable,
Text,
View,
DeviceEventEmitter,
} from "react-native";
import { useColorScheme } from "nativewind";

import {
Play,
Upload,
Pause,
Mic,
} from "lucide-react-native";

import {
useAudioPlayer,
useAudioPlayerStatus,
} from "expo-audio";

import AudioWaveform from "@/components/AudioWaveform";

type Props = {
url: string;
waveform?: number[];
duration?: number;
isMe?: boolean;
priority?: boolean;
status?: string;
onRetry?: () => void;
};

const AUDIO_PLAY_EVENT = "tribe-audio-play";

export default function AudioBubble({
url,
waveform = [],
duration,
isMe,
priority,
status,
onRetry,
}: Props) {
const [playing, setPlaying] = useState(false);
const [current, setCurrent] = useState(0);
const [total, setTotal] = useState(duration ?? 0);
const { colorScheme } = useColorScheme();
const isDark = colorScheme === "dark";

const audioIdRef = useRef(
`tribe-audio-${Math.random() .toString(36) .slice(2)}`
);

const player = useAudioPlayer(
{ uri: url },
{
updateInterval: 250,
downloadFirst: priority,
}
);

const playerStatus = useAudioPlayerStatus(player);

const isPlaying = Boolean(
  playerStatus?.playing
);

/*

* Synchronize native playback state.
  */
  useEffect(() => {
  if (!playerStatus) return;

const currentTime = playerStatus.currentTime ?? 0;
const durationValue = playerStatus.duration ?? 0;

if (playerStatus.didJustFinish) {
  setPlaying(false);
  setCurrent(0);
  return;
}

setCurrent(currentTime);
setPlaying(Boolean(playerStatus.playing));

if (
  !duration &&
  Number.isFinite(durationValue) &&
  durationValue > 0
) {
  setTotal(Math.floor(durationValue));
}

}, [playerStatus, duration]);

/*

* Single-player coordination.
  */
  useEffect(() => {
  const subscription = DeviceEventEmitter.addListener(
  AUDIO_PLAY_EVENT,
  (event: { id?: string }) => {
  if (event?.id === audioIdRef.current) return;
  
  try {
  player.pause();
  } catch (error) {
  console.error(
  "[AudioBubble] Pause failed:",
  error
  );
  }
  
  setPlaying(false);
  }
  );

return () => {
  subscription.remove();
};

}, [player]);

/*

* Synchronize supplied duration.
  */
  useEffect(() => {
  if (duration !== undefined && duration !== null) {
  setTotal(duration);
  }
  }, [duration]);

/*

* Reset when the audio URL changes.
  */
  useEffect(() => {
  setCurrent(0);
  setPlaying(false);

setTotal(duration ?? 0);

}, [url, duration]);

/*

* Play / pause.
  */
  const toggle = async () => {
  try {
  if (player.playing) {
  player.pause();
  setPlaying(false);
  return;
  }
  
  DeviceEventEmitter.emit(
  AUDIO_PLAY_EVENT,
  {
  id: audioIdRef.current,
  }
  );
  
  const durationValue =
  playerStatus?.duration ?? total;
  
  const currentTime =
  playerStatus?.currentTime ?? 0;
  
  if (
  durationValue > 0 &&
  currentTime >= durationValue
  ) {
  await player.seekTo(0);
  }
  
  await player.play();
  
  setPlaying(true);
  } catch (error) {
  console.error(
  "[AudioBubble] Playback failed:",
  error
  );
  
  setPlaying(false);
  }
  };

/*

* Format duration.
  */
  const format = (sec: number) => {
  if (!Number.isFinite(sec) || sec < 0) {
  return "0:00";
  }

const m = Math.floor(sec / 60);
const s = Math.floor(sec % 60);

return `${m}:${s.toString().padStart(2, "0")}`;

};

const progress =
total > 0
? Math.min(1, Math.max(0, current / total))
: 0;

return (
<View
className={`flex-row items-center gap-1 rounded-2xl px-3 py-2 min-w-[200px] max-w-[320px] ${ isMe ? "bg-gray-400 dark:bg-indigo-700" : "bg-gray-300 dark:bg-indigo-500/5" }`}
>
{/* CONTROLS */}
<View className="shrink-0 flex-row items-center gap-2">
<Pressable
onPress={toggle}
accessibilityRole="button"
accessibilityLabel={
  isPlaying
    ? "Pause voice message"
    : "Play voice message"
}
className="
h-11
w-11
shrink-0
items-center
justify-center
rounded-full
bg-indigo-500/10
dark:bg-white/15
"
>
  {isPlaying ? (
    <Pause
      size={18}
      color={isDark ? "#ffffff" : "#374151"}
    />
  ) : (
    <Play
      size={18}
      color={isDark ? "#ffffff" : "#374151"}
    />
  )}
</Pressable>
</View>

  {/* UPLOAD STATUS */}
  {(status === "uploading" ||
    status === "sending") && (
    <View
      accessibilityLabel="Uploading"
      className="
        h-11
        w-11
        shrink-0
        items-center
        justify-center
        rounded-full
      "
    >
      <ActivityIndicator
        size="small"
        color="#ffffff"
      />
    </View>
  )}

  {/* RETRY */}
  {(status === "pending" ||
    status === "failed") && (
    <Pressable
      onPress={onRetry}
      accessibilityRole="button"
      accessibilityLabel="Retry upload"
      className="
        h-11
        w-11
        shrink-0
        items-center
        justify-center
        rounded-full
        active:opacity-70
      "
    >
      <Upload
        size={18}
        color="#ef4444"
      />
    </Pressable>
  )}

  {/* WAVEFORM */}
  <View className="min-w-0 flex-1">
    <AudioWaveform
      waveform={waveform}
      progress={progress}
    />

    <View className="mt-1 flex-row items-center justify-between">
      {isPlaying ? (
        <Text className="text-[11px] text-gray-500 dark:text-gray-300">
          {format(current)}
        </Text>
      ) : (
        <Text className="text-[11px] text-gray-500 dark:text-gray-300">
          {format(total)}
        </Text>
      )}

      <Mic
        size={14}
        color={isDark ? "#22d3ee" : "#0891b2"}
      />
    </View>
  </View>
</View>

);
}