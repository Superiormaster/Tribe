import { File } from "expo-file-system";
import { apiRequest } from "@/utils/api";
import { fetch } from "expo/fetch";

export type NativeMediaFile = {
  uri: string;
  name: string;
  type: string;
  size: number;
  lastModified?: number;
};

type DirectUploadResponse = {
  media_id: string;
  upload_url: string;
  object_key: string;
  original_url: string | string[];
  media_type: string;
  content_type: string;
  status: string;
};

export type CompleteResponse = {
  success: boolean;
  id?: number;
  media_id: string;
  object_key: string;
  original_url: string | string[];
  thumbnail_url?: string | null;
  media_type?: string;
  content_type?: string;
  size: number;
  status: string;
};

function createAbortError() {
  const error = new Error("Media upload cancelled.");
  error.name = "AbortError";
  return error;
}

async function putFileToR2(
  uploadUrl: string,
  file: NativeMediaFile,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<void> {
  if (signal?.aborted) {
    throw createAbortError();
  }

  const nativeFile = new File(file.uri);

  if (!nativeFile.exists || nativeFile.size <= 0) {
    throw new Error(
      "The selected media file is missing or empty."
    );
  }

  if (nativeFile.size !== file.size) {
    throw new Error(
      `Media size mismatch. Expected ${file.size}, found ${nativeFile.size}.`
    );
  }

  onProgress?.(0);

  try {
    const response = await fetch(uploadUrl, {
      method: "PUT",

      headers: {
        "Content-Type":
          file.type || "application/octet-stream",
      },

      body: nativeFile,

      signal,
    });

    if (!response.ok) {
      const responseText = await response.text().catch(
        () => ""
      );

      throw new Error(
        `R2 upload failed: ${response.status} ${response.statusText}${
          responseText
            ? ` - ${responseText.slice(0, 300)}`
            : ""
        }`
      );
    }

    onProgress?.(90);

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

    throw error instanceof Error
      ? error
      : new Error(
          "Network error while uploading media to R2."
        );
  }
}

export async function uploadMedia(
  file: NativeMediaFile,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<CompleteResponse> {
  if (!file?.uri) {
    throw new Error("Media file URI is missing.");
  }

  if (!file.name || !file.type) {
    throw new Error("Media file name or content type is missing.");
  }

  if (!Number.isFinite(file.size) || file.size <= 0) {
    throw new Error("Media file size is invalid.");
  }

  if (signal?.aborted) {
    throw createAbortError();
  }

  const session = await apiRequest(
    "api/media/initialize/",
    {
      method: "POST",
      data: {
        content_type: file.type,
        size: file.size,
        upload_mode: "direct",
      },
    }
  ) as DirectUploadResponse;

  if (!session?.media_id || !session?.upload_url) {
    throw new Error("Invalid direct media upload session.");
  }

  onProgress?.(0);

  await putFileToR2(
    session.upload_url,
    file,
    onProgress,
    signal
  );

  if (signal?.aborted) {
    throw createAbortError();
  }

  const completed = await apiRequest(
    "api/media/complete/",
    {
      method: "POST",
      data: {
        media_id: session.media_id,
      },
    }
  ) as CompleteResponse;

  if (
    !completed?.success ||
    !completed?.media_id ||
    !completed?.original_url
  ) {
    throw new Error(
      "Media upload could not be completed by the server."
    );
  }

  onProgress?.(100);

  return completed;
}