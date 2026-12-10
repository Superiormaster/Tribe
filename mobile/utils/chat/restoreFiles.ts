import type { LocalFile } from "@/utils/chat/messageContract";
import type { NativeMediaFile } from "@/utils/chat/nativeMediaFile";

import { getMediaType } from "@/utils/chat/getMediaType";

type RestoredLocalFile = LocalFile & {
  mediaType?: NativeMediaFile["mediaType"];
};

export function restoreFiles(
  files: unknown[] = []
): RestoredLocalFile[] {
  return files
    .filter(
      (file): file is Record<string, any> =>
        typeof file === "object" && file !== null
    )
    .map((file, index): RestoredLocalFile | null => {
      const blob =
        typeof file.blob === "object" && file.blob !== null
          ? file.blob
          : {};

      const uri =
        file.uri ||
        file.preview ||
        file.media_url ||
        blob.uri ||
        blob.preview ||
        blob.media_url;

      if (typeof uri !== "string" || !uri.trim()) {
        console.warn("[restoreFiles] Missing media URI:", file);
        return null;
      }

      const type =
        file.type ||
        file.mimeType ||
        blob.type ||
        blob.mimeType ||
        "application/octet-stream";

      const name =
        file.name ||
        blob.name ||
        `media-${Date.now()}-${index}`;

      const detectedMediaType = getMediaType({
        name,
        type,
        mimeType: type,
        uri,
      });
  
      const mediaType:
        NativeMediaFile["mediaType"] =
          detectedMediaType === "image" ||
          detectedMediaType === "video" ||
          detectedMediaType === "audio" ||
          detectedMediaType === "file"
            ? detectedMediaType
            : undefined;

      const size =
        typeof file.size === "number" && Number.isFinite(file.size)
          ? file.size
          : typeof blob.size === "number" && Number.isFinite(blob.size)
            ? blob.size
            : 0;

      const mediaUrl =
        file.media_url ?? blob.media_url ?? undefined;

      const thumbnail =
        file.thumbnail ?? blob.thumbnail ?? undefined;

      return {
        uri,
        name,
        type,
        size,

        preview:
          file.preview ||
          blob.preview ||
          uri,

        media_url:
          typeof mediaUrl === "string" ? mediaUrl : undefined,

        thumbnail:
          typeof thumbnail === "string" ? thumbnail : undefined,

        duration:
          typeof (file.duration ?? blob.duration) === "number"
            ? (file.duration ?? blob.duration)
            : undefined,

        mediaType,
      };
    })
    .filter(
      (file): file is RestoredLocalFile =>
        file !== null
    );
}