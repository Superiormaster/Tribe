// utils/mediaUpload/uploadFile.ts

import { uploadMedia } from "./uploadMedia";
import { uploadMediaResumable } from "./uploadMediaResumable";

import {
  uploadDocument,
  isDocumentFile,
  type DocumentUploadResponse,
} from "./uploadDocument";

import type {
  CompleteResponse,
} from "./uploadMedia";

const DIRECT_UPLOAD_MAX = 8 * 1024 * 1024; // 8 MB

function createAbortError(): Error {
  const error = new Error("Upload cancelled.");
  error.name = "AbortError";
  return error;
}

export type UploadFileResponse =
  | DocumentUploadResponse
  | CompleteResponse;

export async function uploadFile({
  file,
  duration,
  onProgress,
  signal,
}: {
  file: File;
  duration?: number | null;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}): Promise<UploadFileResponse> {

  if (!(file instanceof File)) {
    throw new Error("Invalid file provided.");
  }

  if (signal?.aborted) {
    throw createAbortError();
  }

  // ==========================================
  // 1. DOCUMENT UPLOAD — DJANGO
  // ==========================================

  if (isDocumentFile(file)) {
    console.log(
      "📄 [DOCUMENT UPLOAD ROUTER]",
      {
        name: file.name,
        type: file.type,
        size: file.size,
        sizeMB: (
          file.size /
          1024 /
          1024
        ).toFixed(2),
        strategy: "DJANGO_DOCUMENT_UPLOAD",
      }
    );

    return uploadDocument(
      file,
      onProgress,
      signal
    );
  }

  // ==========================================
  // 2. EXISTING MEDIA UPLOAD — R2
  // ==========================================

  const isVideo =
    file.type.startsWith("video/");

  const isAudio =
    file.type.startsWith("audio/");

  const isLarge =
    file.size > DIRECT_UPLOAD_MAX;

  const useMultipart =
    isVideo ||
    isAudio ||
    isLarge;

  console.log(
    "🚦 [MEDIA UPLOAD ROUTER]",
    {
      name: file.name,
      type: file.type,
      size: file.size,
      sizeMB: (
        file.size /
        1024 /
        1024
      ).toFixed(2),

      isVideo,
      isAudio,
      isLarge,

      thresholdMB: 8,

      strategy: useMultipart
        ? "MULTIPART"
        : "DIRECT",
    }
  );

  if (signal?.aborted) {
    throw createAbortError();
  }

  if (useMultipart) {
    console.log(
      "🧩 [UPLOAD ROUTER] Using multipart upload"
    );

    return uploadMediaResumable({
      file,
      duration,
      onProgress,
      signal,
    });
  }

  console.log(
    "⚡ [UPLOAD ROUTER] Using direct upload"
  );

  return uploadMedia(
    file,
    onProgress,
    signal
  );
}