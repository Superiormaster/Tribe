import {
  getVideoMetaData,
} from "react-native-compressor";

import type {
  NativeMediaFile,
} from "@/utils/chat/nativeMediaFile";

export const getVideoDuration = async (
  file: NativeMediaFile
): Promise<number> => {
  const isVideo =
    file.type.startsWith("video/");

  const isAudio =
    file.type.startsWith("audio/");

  if (!isVideo && !isAudio) {
    return 0;
  }

  /*
   * Video metadata is supported by
   * react-native-compressor.
   *
   * Do not pass audio files to the
   * video metadata extractor.
   */
  if (isAudio) {
    console.log(
      "🎵 [MEDIA DURATION] Audio duration unavailable through video metadata",
      {
        name: file.name,
        type: file.type,
      }
    );

    return (
      typeof file.duration === "number"
        ? file.duration
        : 0
    );
  }

  try {
    const metadata =
      await getVideoMetaData(
        file.uri
      );

    const rawDuration =
      Number(metadata.duration);

    if (
      !Number.isFinite(rawDuration) ||
      rawDuration <= 0
    ) {
      throw new Error(
        "Video duration is unavailable."
      );
    }

    const duration =
      Math.floor(rawDuration);

    console.log(
      "⏱️ [MEDIA DURATION] VIDEO",
      {
        name: file.name,
        type: file.type,
        rawDuration,
        duration,
      }
    );

    return duration;

  } catch (error) {
    console.error(
      "[MEDIA DURATION] Failed:",
      error
    );

    throw error;
  }
};