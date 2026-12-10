import {
  uploadMedia,
} from "./uploadMedia";

import {
  uploadMediaResumable,
} from "./uploadMediaResumable";

import {
  uploadDocument,
  isDocumentFile,
  type DocumentUploadResponse,
} from "./uploadDocument";

import type {
  CompleteResponse,
} from "./uploadMedia";

import {
  normalizeNativeMediaFile,
  type NativeMediaFile,
} from "@/utils/chat/nativeMediaFile";

const DIRECT_UPLOAD_MAX =
  8 * 1024 * 1024;

function createAbortError(): Error {
  const error = new Error("Upload cancelled.");
  error.name = "AbortError";
  return error;
}

export type NativeUploadFile = NativeMediaFile;

export type UploadFileResponse =
  | DocumentUploadResponse
  | CompleteResponse;

export async function uploadFile({
  file,
  duration,
  onProgress,
  signal,
}: {
  file: NativeUploadFile;
  duration?: number | null;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}): Promise<UploadFileResponse> {
  if (!file?.uri) {
    throw new Error("No file provided.");
  }

  if (signal?.aborted) {
    throw createAbortError();
  }

  const normalized =
    await normalizeNativeMediaFile(file);

  if (signal?.aborted) {
    throw createAbortError();
  }

  // ==========================================
  // 1. DOCUMENT UPLOAD — DJANGO
  // ==========================================

  if (isDocumentFile(normalized)) {
    console.log(
      "📄 [DOCUMENT UPLOAD ROUTER]",
      {
        name: normalized.name,
        type: normalized.type,
        size: normalized.size,
        strategy: "DJANGO_DOCUMENT_UPLOAD",
      }
    );

    return uploadDocument(
      normalized,
      onProgress,
      signal
    );
  }

  // ==========================================
  // 2. EXISTING MEDIA UPLOAD — R2
  // ==========================================

  const isVideo =
    normalized.type.startsWith("video/");

  const isAudio =
    normalized.type.startsWith("audio/");

  const isLarge =
    normalized.size > DIRECT_UPLOAD_MAX;

  const useMultipart =
    isVideo || isAudio || isLarge;

  console.log(
    "🚦 [MEDIA UPLOAD ROUTER]",
    {
      name: normalized.name,
      type: normalized.type,
      size: normalized.size,
      strategy: useMultipart
        ? "MULTIPART"
        : "DIRECT",
    }
  );

  if (signal?.aborted) {
    throw createAbortError();
  }

  if (useMultipart) {
    return uploadMediaResumable({
      file: normalized,
      duration,
      onProgress,
      signal,
    });
  }

  return uploadMedia(
    normalized,
    onProgress,
    signal
  );
}