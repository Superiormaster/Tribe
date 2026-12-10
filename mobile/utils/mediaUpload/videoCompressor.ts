import {
  Video,
} from "react-native-compressor";

import {
  normalizeNativeMediaFile,
  type NativeMediaFile,
} from "@/utils/chat/nativeMediaFile";

import type {
  NetworkStatus,
  ConnectionType,
} from "@/components/networkConnection/NetworkContext";

export type VideoCompressionQuality =
  | "720p"
  | "1080p";

interface CompressVideoOptions {
  file: NativeMediaFile;

  networkStatus: NetworkStatus;

  connectionType: ConnectionType;

  onProgress?: (
    percent: number
  ) => void;

  signal?: AbortSignal;
}

function createAbortError(): Error {
  const error =
    new Error(
      "Video compression cancelled."
    );

  error.name = "AbortError";

  return error;
}

function throwIfAborted(
  signal?: AbortSignal
) {
  if (signal?.aborted) {
    throw createAbortError();
  }
}

export function getVideoQuality(
  networkStatus: NetworkStatus,
  connectionType: ConnectionType
): VideoCompressionQuality {
  if (
    networkStatus === "poor" ||
    networkStatus === "slow"
  ) {
    return "720p";
  }

  if (
    networkStatus === "good" &&
    connectionType === "wifi"
  ) {
    return "1080p";
  }

  return "720p";
}

export async function compressVideo({
  file,
  networkStatus,
  connectionType,
  onProgress,
  signal,
}: CompressVideoOptions): Promise<NativeMediaFile> {
  const original =
    await normalizeNativeMediaFile(file);

  if (
    !original.type.startsWith("video/")
  ) {
    throw new Error(
      "The selected file is not a video."
    );
  }

  throwIfAborted(signal);

  const quality =
    getVideoQuality(
      networkStatus,
      connectionType
    );

  const is720p =
    quality === "720p";

  onProgress?.(0);

  let cancellationId:
    string | null = null;

  try {
    console.log(
      "🎥 [VIDEO COMPRESSION] START",
      {
        name: original.name,
        size: original.size,
        quality,
      }
    );

    const compressedUri =
      await Video.compress(
        original.uri,
        {
          compressionMethod:
            "manual",

          maxSize:
            is720p
              ? 1280
              : 1920,

          bitrate:
            is720p
              ? 2_500_000
              : 5_000_000,

          minimumFileSizeForCompress: 0,

          getCancellationId:
            (id: string) => {
              cancellationId = id;

              if (signal?.aborted) {
                Video.cancelCompression(id);
              }
            },
        },
        (progress: number) => {
          if (signal?.aborted) {
            if (cancellationId) {
              try {
                Video.cancelCompression(
                  cancellationId
                );
              } catch {}
            }

            return;
          }

          onProgress?.(
            Math.min(
              99,
              Math.max(
                0,
                Math.round(
                  progress * 100
                )
              )
            )
          );
        }
      );

    throwIfAborted(signal);

    if (!compressedUri) {
      throw new Error(
        "Video compression returned an empty URI."
      );
    }

    const compressed =
      await normalizeNativeMediaFile({
        uri: compressedUri,

        name:
          `${original.name.replace(
            /\.[^/.]+$/,
            ""
          )}-${quality}.mp4`,

        type: "video/mp4",

        size: 0,

        lastModified: Date.now(),
      });

    if (compressed.size <= 0) {
      throw new Error(
        "Video compression produced an empty file."
      );
    }

    console.log(
      "🎥 [VIDEO COMPRESSION] COMPLETE",
      {
        originalName:
          original.name,

        originalSize:
          original.size,

        compressedName:
          compressed.name,

        compressedSize:
          compressed.size,

        quality,
      }
    );

    onProgress?.(100);

    return compressed;

  } catch (error) {
    if (
      signal?.aborted ||
      (
        error instanceof Error &&
        error.name === "AbortError"
      )
    ) {
      if (cancellationId) {
        try {
          Video.cancelCompression(
            cancellationId
          );
        } catch {}
      }

      throw createAbortError();
    }

    console.error(
      "[VideoCompression] Failed:",
      error
    );

    throw error;
  }
}