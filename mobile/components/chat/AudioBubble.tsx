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
} from "react-native";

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
  const [playing, setPlaying] =
    useState(false);

  const [current, setCurrent] =
    useState(0);

  const [total, setTotal] =
    useState(duration ?? 0);

  /*
   * Every AudioBubble gets its own ID
   * so it can ignore its own global
   * playback event.
   */
  const audioIdRef = useRef(
    `tribe-audio-${Math.random()
      .toString(36)
      .slice(2)}`
  );

  /*
   * expo-audio player.
   */
  const player = useAudioPlayer(
    {
      uri: url,
    },
    {
      updateInterval: 250,
      downloadFirst: priority,
    }
  );

  const playerStatus =
    useAudioPlayerStatus(player);

  /*
   * Keep React state synchronized with
   * native audio playback.
   */
  useEffect(() => {
    if (!playerStatus) return;

    const currentTime =
      playerStatus.currentTime ?? 0;

    const durationValue =
      playerStatus.duration ?? 0;

    setCurrent(currentTime);

    if (
      !duration &&
      Number.isFinite(durationValue) &&
      durationValue > 0
    ) {
      setTotal(Math.floor(durationValue));
    }

    setPlaying(
      Boolean(playerStatus.playing)
    );

    if (
      playerStatus.didJustFinish ||
      (durationValue > 0 &&
        currentTime >= durationValue)
    ) {
      setPlaying(false);
      setCurrent(0);
    }
  }, [
    playerStatus,
    duration,
  ]);

  /*
   * Global single-player coordination.
   *
   * When another AudioBubble starts,
   * pause this one.
   */
  useEffect(() => {
    const subscription =
      DeviceEventEmitter.addListener(
        AUDIO_PLAY_EVENT,
        (event: { id?: string }) => {
          if (
            event?.id ===
            audioIdRef.current
          ) {
            return;
          }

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
   * Keep supplied duration as the initial
   * fallback.
   */
  useEffect(() => {
    if (
      duration !== undefined &&
      duration !== null
    ) {
      setTotal(duration);
    }
  }, [duration]);

  /*
   * Reset audio state when the URL changes.
   */
  useEffect(() => {
    setCurrent(0);
    setPlaying(false);

    if (
      duration !== undefined &&
      duration !== null
    ) {
      setTotal(duration);
    } else {
      setTotal(0);
    }
  }, [url, duration]);

  /*
   * Play / pause.
   */
  const toggle = async () => {
    try {
      /*
       * Pause current audio.
       */
      if (player.playing) {
        player.pause();
        setPlaying(false);
        return;
      }

      /*
       * Tell every other AudioBubble to pause.
       */
      DeviceEventEmitter.emit(
        AUDIO_PLAY_EVENT,
        {
          id: audioIdRef.current,
        }
      );

      /*
       * If playback reached the end,
       * start again from the beginning.
       */
      const durationValue =
        playerStatus?.duration ?? total;

      if (
        durationValue > 0 &&
        playerStatus.currentTime >=
          durationValue
      ) {
        player.seekTo(0);
      }

      player.play();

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
  const format = (
    sec: number
  ) => {
    if (
      !Number.isFinite(sec) ||
      sec < 0
    ) {
      return "0:00";
    }

    const m = Math.floor(
      sec / 60
    );

    const s = Math.floor(
      sec % 60
    );

    return `${m}:${s
      .toString()
      .padStart(2, "0")}`;
  };

  const progress =
    total > 0
      ? Math.min(
          1,
          Math.max(
            0,
            current / total
          )
        )
      : 0;

  return (
    <View
      className={`
        flex-row
        items-center
        gap-1
        rounded-2xl
        px-3
        py-2
        min-w-[100px]
        max-w-[320px]
        ${
          isMe
            ? "bg-gray-400 dark:bg-indigo-700"
            : "bg-gray-200 dark:bg-indigo-500/5"
        }
      `}
    >
      {/* CONTROLS */}
      <View className="shrink-0 flex-row items-center gap-2">
        <Pressable
          onPress={toggle}
          accessibilityRole="button"
          accessibilityLabel={
            playing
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
            bg-white/15
          "
        >
          {playing ? (
            <Pause
              size={18}
              color="#ffffff"
            />
          ) : (
            <View className="ml-0.5">
              <Play
                size={18}
                color="#ffffff"
              />
            </View>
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
          {playing ? (
            <Text className="text-[11px] text-gray-500 dark:text-gray-300">
              {format(current)}
            </Text>
          ) : (
            <Text className="text-[11px] text-gray-300">
              {format(total)}
            </Text>
          )}

          <Mic
            size={14}
            color="#22d3ee"
          />
        </View>
      </View>
    </View>
  );
}