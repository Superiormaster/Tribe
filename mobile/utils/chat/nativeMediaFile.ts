import { File } from "expo-file-system";

export type NativeMediaFile = {
  uri: string;
  name: string;
  type: string;
  size: number;

  lastModified?: number;

  preview?: string;
  media_url?: string | null;
  thumbnail?: string | null;
  duration?: number | null;

  mediaType?: "image" | "video" | "audio" | "file";

  [key: string]: any;
};

export async function getNativeFileSize(
  uri: string
): Promise<number> {
  if (!uri) {
    throw new Error("File URI is missing.");
  }

  try {
    const file = new File(uri);

    const size = file.size;

    if (
      typeof size !== "number" ||
      !Number.isFinite(size) ||
      size <= 0
    ) {
      throw new Error(
        "Unable to determine native file size."
      );
    }

    return size;
  } catch (error) {
    console.error(
      "[NativeMedia] Failed to read file size:",
      {
        uri,
        error,
      }
    );

    throw error;
  }
}

export async function normalizeNativeMediaFile(
  file: Partial<NativeMediaFile>
): Promise<NativeMediaFile> {
  if (
    !file.uri ||
    typeof file.uri !== "string"
  ) {
    throw new Error(
      "Invalid native media URI."
    );
  }

  const type =
    file.type || "application/octet-stream";

  const name =
    file.name ||
    `media-${Date.now()}`;

  let size = file.size;

  if (
    typeof size !== "number" ||
    !Number.isFinite(size) ||
    size <= 0
  ) {
    size = await getNativeFileSize(
      file.uri
    );
  }

  return {
    ...file,

    uri: file.uri,
    name,
    type,
    size,

    preview:
      file.preview || file.uri,

    mediaType:
      type.startsWith("video/")
        ? "video"
        : type.startsWith("image/")
        ? "image"
        : type.startsWith("audio/")
        ? "audio"
        : undefined,
  };
}