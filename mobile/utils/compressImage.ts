import {
  manipulateAsync,
  SaveFormat,
} from "expo-image-manipulator";

import {
  normalizeNativeMediaFile,
  type NativeMediaFile,
} from "@/utils/chat/nativeMediaFile";

export type {
  NativeMediaFile as NativeImageFile,
};

export async function compressImage(
  file: NativeMediaFile,
  maxSizeMB: number
): Promise<NativeMediaFile> {
  const maxBytes =
    maxSizeMB * 1024 * 1024;

  const normalized =
    await normalizeNativeMediaFile(file);

  if (
    normalized.size <= maxBytes
  ) {
    return normalized;
  }

  try {
    console.log(
      "🖼️ [IMAGE COMPRESSION] START",
      {
        name: normalized.name,
        size: normalized.size,
        sizeMB: (
          normalized.size /
          1024 /
          1024
        ).toFixed(2),
      }
    );

    const result =
      await manipulateAsync(
        normalized.uri,
        [
          {
            resize: {
              width: 1920,
            },
          },
        ],
        {
          compress: 0.85,
          format: SaveFormat.WEBP,
        }
      );

    const compressed =
      await normalizeNativeMediaFile({
        uri: result.uri,

        name:
          normalized.name.replace(
            /\.[^/.]+$/,
            ".webp"
          ),

        type: "image/webp",

        size: 0,

        lastModified:
          Date.now(),
      });

    console.log(
      "🖼️ [IMAGE COMPRESSION] COMPLETE",
      {
        originalSize:
          normalized.size,

        compressedSize:
          compressed.size,

        originalMB:
          (
            normalized.size /
            1024 /
            1024
          ).toFixed(2),

        compressedMB:
          (
            compressed.size /
            1024 /
            1024
          ).toFixed(2),
      }
    );

    return compressed;

  } catch (error) {
    console.error(
      "[IMAGE COMPRESSION] Failed:",
      error
    );

    // Preserve the original media if
    // compression fails.
    return normalized;
  }
}