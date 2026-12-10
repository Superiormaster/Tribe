// utils/chat/mediaUpload.ts

import {
  uploadFile,
} from "@/utils/mediaUpload/uploadFile";

import {
  isDocumentFile,
  type DocumentUploadResponse,
} from "@/utils/mediaUpload/uploadDocument";
import {
  getCompressedVideo,
  getCompressedVideoKey,
  saveCompressedVideo,
  deleteCompressedVideo,
} from "@/utils/mediaUpload/compressedVideoStore";

import {
  compressImage,
} from "@/utils/compressImage";

import {
  UploadNetworkError,
} from "@/utils/mediaUpload/errors";

import {
  getVideoDuration,
} from "@/utils/chat/videoThumbnail";

import {
  normalizeNativeMediaFile,
  type NativeMediaFile,
} from "@/utils/chat/nativeMediaFile";

import type {
  MessageType,
} from "@/utils/chat/messageContract";

const isBlobUrl = (
  value: unknown
): boolean =>
  typeof value === "string" &&
  value.startsWith("blob:");

function createAbortError(
  message = "Upload cancelled."
): Error {
  const error =
    new Error(message);

  error.name = "AbortError";

  return error;
}

export type ChatUploadNetwork = {
  networkStatus:
    | "offline"
    | "poor"
    | "slow"
    | "good";

  connectionType:
    | "wifi"
    | "cellular"
    | "unknown";
};

type UploadedChatMedia = {
  media_id: string;

  url: string;

  type:
    | "video"
    | "audio"
    | "image";

  thumbnail: string | null;
};

type UploadedChatDocument = {
  document_id: string;
  id: number;
  name: string;
  extension: string;
  content_type: string;
  document_type: string;
  size: number;
  url: string;
  status: string;
};

export async function uploadMediaFiles(
  files: NativeMediaFile[],
  {
    networkStatus,
    connectionType,
    signal,
    onProgress,
    duration,
  }: {
    networkStatus:
      | "offline"
      | "poor"
      | "slow"
      | "good";

    connectionType:
      | "wifi"
      | "cellular"
      | "unknown";

    signal?: AbortSignal;

    duration?: number[];

    onProgress?: (
      percent: number,
      file: NativeMediaFile
    ) => void;
  }
) {
  console.log(
    "🚨 [UPLOAD MEDIA FILES] RECEIVED",
    {
      count: files.length,

      files: files.map(file => ({
        name: file?.name,
        uri: file?.uri,
        type: file?.type,
        size: file?.size,

        isNativeFile:
          typeof file?.uri === "string",
      })),
    }
  );

  const uploaded:
    UploadedChatMedia[] = [];
  const uploadedDocuments: UploadedChatDocument[] = [];

  if (!files.length) {
    return {
      media_type: "text" as MessageType,

      media_url: [],

      thumbnail: [],

      media_asset_ids: [],
    };
  }

  if (networkStatus === "offline") {
    throw new UploadNetworkError(
      "Network connection unavailable."
    );
  }

  for (
    let index = 0;
    index < files.length;
    index++
  ) {
    if (signal?.aborted) {
      throw createAbortError();
    }

    const originalFile =
      await normalizeNativeMediaFile(
        files[index]
      );

    console.log(
      "📄 [UPLOAD FILE]",
      {
        index,

        name: originalFile.name,

        uri: originalFile.uri,

        type: originalFile.type,

        size: originalFile.size,
      }
    );

    let fileToUpload =
      originalFile;

    const isDocument =
      isDocumentFile(originalFile);
    
    const isImage =
      originalFile.type.startsWith("image/");
    
    const isVideo =
      originalFile.type.startsWith("video/");
    
    const isAudio =
      originalFile.type.startsWith("audio/");
    
    if (isDocument) {
      console.log(
        "📄 [CHAT] Document detected",
        {
          name: originalFile.name,
          type: originalFile.type,
          size: originalFile.size,
        }
      );
    
      if (signal?.aborted) {
        throw createAbortError();
      }
    
      try {
        onProgress?.(0, originalFile);
    
        const response =
          await uploadFile({
            file: originalFile,
            signal,
            onProgress: percent => {
              onProgress?.(percent, originalFile);
            },
          });
        
        if (!("document_id" in response)) {
          throw new Error(
            "Expected a document upload response."
          );
        }
    
        console.log(
          "📄 [CHAT] Document upload response",
          response
        );
    
        if (
          !response?.document_id ||
          !response?.url ||
          response.status !== "ready"
        ) {
          throw new Error(
            "Document upload completed but valid document information was not returned."
          );
        }
    
        uploadedDocuments.push({
          id: response.id,
          document_id: response.document_id,
          name: response.name,
          extension: response.extension,
          content_type: response.content_type,
          document_type: response.document_type,
          size: response.size,
          url: response.url,
          status: response.status,
        });
    
        onProgress?.(100, originalFile);
    
        console.log(
          "✅ [CHAT] Document uploaded successfully",
          {
            name: response.name,
            document_id: response.document_id,
            url: response.url,
          }
        );
    
        continue;
    
      } catch (error) {
        if (
          signal?.aborted ||
          (
            error instanceof Error &&
            error.name === "AbortError"
          )
        ) {
          throw createAbortError();
        }
    
        throw error;
      }
    }

    /*
     * IMAGE COMPRESSION
     */
    if (isImage) {
      onProgress?.(
        0,
        originalFile
      );

      fileToUpload =
        await compressImage(
          originalFile,
          1.5
        );

      onProgress?.(
        50,
        originalFile
      );
    }

    /*
     * VIDEO / AUDIO PROCESSING
     */
    let compressedVideoKey:
      string | null = null;

    let mediaDuration: number | null = null;

    if (isAudio) {
      const suppliedDuration = duration?.[index];
    
      mediaDuration =
        typeof suppliedDuration === "number" &&
        Number.isFinite(suppliedDuration) &&
        suppliedDuration > 0
          ? suppliedDuration
          : null;
    
      console.log(
        "[AUDIO] Using recorder duration:",
        {
          name: originalFile.name,
          duration: mediaDuration,
        }
      );
    } else if (isVideo) {
      mediaDuration =
        await getVideoDuration(originalFile);
    }

    /*
     * VIDEO COMPRESSION
     */
    if (isVideo) {
      const shouldCompress =
        mediaDuration! > 3 &&
        originalFile.size >
          8 * 1024 * 1024;

      const targetQuality =
        networkStatus === "poor" ||
        networkStatus === "slow" ||
        connectionType === "cellular"
          ? "720p"
          : "1080p";

      compressedVideoKey =
        getCompressedVideoKey(
          originalFile,
          targetQuality
        );

      const cached =
        await getCompressedVideo(
          compressedVideoKey
        );

      if (cached) {
        try {
          fileToUpload =
            await normalizeNativeMediaFile(
              cached
            );

          console.log(
            "🎥 [CHAT] Using cached compressed video",
            {
              original:
                originalFile.name,

              compressed:
                fileToUpload.name,

              size:
                fileToUpload.size,

              quality:
                targetQuality,
            }
          );

        } catch (error) {
          console.warn(
            "[CHAT] Cached compressed video is unavailable:",
            error
          );

          await deleteCompressedVideo(
            compressedVideoKey
          );
        }
      }

      if (
        !cached ||
        fileToUpload.uri === originalFile.uri
      ) {
        if (shouldCompress) {
          console.log(
            "🎥 [CHAT] Compressing video",
            {
              name: originalFile.name,

              size: originalFile.size,

              quality: targetQuality,
            }
          );

          onProgress?.(
            0,
            originalFile
          );

          const {
            compressVideo,
          } = await import(
            "@/utils/mediaUpload/videoCompressor"
          );

          const compressed =
            await compressVideo({
              file: originalFile,

              networkStatus,

              connectionType,

              signal,

              onProgress: percent => {
                onProgress?.(
                  Math.round(
                    percent / 2
                  ),
                  originalFile
                );
              },
            });

          if (
            !compressed ||
            compressed.size <= 0
          ) {
            throw new Error(
              "Video compression produced an empty file."
            );
          }

          fileToUpload =
            compressed;

          await saveCompressedVideo(
            compressedVideoKey,
            compressed,
            originalFile,
            targetQuality
          );

          console.log(
            "💾 [CHAT] Compressed video persisted",
            {
              name: compressed.name,

              size: compressed.size,

              quality: targetQuality,
            }
          );
        }
      }

      onProgress?.(
        50,
        originalFile
      );
    }

    if (signal?.aborted) {
      throw createAbortError();
    }

    /*
     * NORMALIZE FINAL FILE
     */
    fileToUpload =
      await normalizeNativeMediaFile(
        fileToUpload
      );

    console.log(
      "🚀 [UPLOAD FILE] ABOUT TO SEND ACTUAL NATIVE FILE",
      {
        name: fileToUpload.name,

        uri: fileToUpload.uri,

        type: fileToUpload.type,

        size: fileToUpload.size,

        sizeMB: (
          fileToUpload.size /
          1024 /
          1024
        ).toFixed(2),
      }
    );

    try {
      const response =
        await uploadFile({
          file: fileToUpload,

          signal,

          duration: mediaDuration,

          onProgress: percent => {
            const uploadProgress =
              50 +
              Math.round(
                percent / 2
              );

            onProgress?.(
              uploadProgress,
              originalFile
            );
          },
        });

      if (!("original_url" in response)) {
        throw new Error(
          "Expected a media upload response, but received a document response."
        );
      }

      console.log(
        "📥 [UPLOAD FILE] SERVER RESPONSE",
        {
          response,

          original_url:
            response?.original_url,

          media_id:
            response?.media_id,

          thumbnail_url:
            response?.thumbnail_url,

          originalUrlIsBlob:
            Array.isArray(
              response?.original_url
            )
              ? response.original_url.some(
                  isBlobUrl
                )
              : isBlobUrl(
                  response?.original_url
                ),
        }
      );

      if (
        !response?.original_url ||
        response?.media_id == null ||
        response?.status !== "ready"
      ) {
        throw new Error(
          `Media upload returned invalid or unready media information. Status: ${
            response?.status ?? "unknown"
          }`
        );
      }

      /*
       * Delete compressed video cache
       * only after successful upload.
       */
      if (
        compressedVideoKey
      ) {
        await deleteCompressedVideo(
          compressedVideoKey
        );

        console.log(
          "🗑️ [CHAT] Compressed video cache deleted after successful upload"
        );
      }

      const url =
        Array.isArray(
          response.original_url
        )
          ? response.original_url[0]
          : response.original_url;

      if (
        typeof url !== "string" ||
        !url
      ) {
        throw new Error(
          "Server returned an invalid media URL."
        );
      }

      uploaded.push({
        media_id:
          String(response.media_id),

        url,

        type:
          isVideo
            ? "video"
            : isAudio
            ? "audio"
            : "image",

        thumbnail:
          response.thumbnail_url ??
          null,
      });

      onProgress?.(
        100,
        originalFile
      );

    } catch (error) {
      if (
        error instanceof UploadNetworkError ||
        (
          error instanceof Error &&
          error.name === "UploadNetworkError"
        )
      ) {
        console.warn(
          "⏸️ [CHAT] Upload paused. Cached compressed media preserved."
        );

        throw error;
      }

      if (
        signal?.aborted ||
        (
          error instanceof Error &&
          error.name === "AbortError"
        )
      ) {
        console.warn(
          "⏸️ [CHAT] Upload aborted. Cached compressed media preserved."
        );

        throw createAbortError();
      }

      throw error;
    }
  }

  const media_url =
    uploaded.map(
      media => media.url
    );

  const thumbnail =
    uploaded.map(
      media => media.thumbnail
    );

  const media_type: MessageType =
    uploaded.length > 1
      ? "gallery"
      : uploaded[0]?.type ?? "text";

  const media_asset_ids =
    uploaded.map(
      media => media.media_id
    );

  const hasMedia =
    uploaded.length > 0;
  
  const hasDocuments =
    uploadedDocuments.length > 0;
  
  let finalMediaType: MessageType;
  
  if (hasMedia) {
    finalMediaType =
      uploaded.length > 1
        ? "gallery"
        : uploaded[0].type;
  } else if (hasDocuments) {
    finalMediaType = "file" as MessageType;
  } else {
    finalMediaType = "text";
  }
  
  return {
    media_type: finalMediaType,
  
    // Existing R2 media attachments.
    media_url,
  
    thumbnail,
  
    media_asset_ids,
  
    // Separate Django document attachments.
    documents: uploadedDocuments,
  };
}