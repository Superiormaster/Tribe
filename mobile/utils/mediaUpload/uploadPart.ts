import {
  File,
  Paths,
} from "expo-file-system";

import {
  uploadChunkXHR,
} from "@/utils/mediaUpload/uploadChunkXHR";

import {
  uploadDebug,
} from "@/utils/mediaUpload/uploadDebug";

const MAX_RETRIES = 3;
const RETRY_BASE_DELAY = 1000;

export type NativeUploadFile = {
  uri: string;
  name: string;
  type: string;
  size: number;
};

export type UploadPartOptions = {
  url: string;
  file: NativeUploadFile;
  start: number;
  end: number;
  partNumber: number;
  uploadKey: string;
  signal?: AbortSignal;
  onProgress?: (loaded: number) => void;
};

export async function uploadPart({
  url,
  file,
  start,
  end,
  partNumber,
  uploadKey,
  signal,
  onProgress,
}: UploadPartOptions): Promise<string> {

  if (!file?.uri) {
    throw new Error(
      `No file provided for part ${partNumber}.`
    );
  }

  if (!url) {
    throw new Error(
      `No upload URL provided for part ${partNumber}.`
    );
  }

  if (
    !Number.isInteger(partNumber) ||
    partNumber < 1
  ) {
    throw new Error(
      `Invalid part number: ${partNumber}`
    );
  }

  if (
    !Number.isFinite(file.size) ||
    file.size <= 0 ||
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    end <= start ||
    start >= file.size
  ) {
    throw new Error(
      `Invalid upload range: ${start}-${end}, file size: ${file.size}`
    );
  }

  throwIfAborted(signal);

  const safeEnd = Math.min(
    end,
    file.size
  );

  const chunkSize = safeEnd - start;

  if (chunkSize <= 0) {
    throw new Error(
      `Empty upload chunk for part ${partNumber}.`
    );
  }

  const source = new File(file.uri);

  if (!source.exists || source.size <= 0) {
    throw new Error(
      `Source file is missing or empty: ${file.uri}`
    );
  }

  if (source.size < safeEnd) {
    throw new Error(
      `Source file is smaller than requested range. Actual: ${source.size}, requested: ${safeEnd}`
    );
  }

  let chunkFile: File | null = null;

  try {

    console.log(
      "[PART DIAGNOSTIC] NATIVE READ START",
      {
        uri: file.uri,
        sourceSize: source.size,
        start,
        end: safeEnd,
        chunkSize,
      }
    );

    const handle = source.open();

    let bytes: Uint8Array;

    try {

      handle.offset = start;

      bytes = handle.readBytes(
        chunkSize
      );

    } finally {

      handle.close();

    }

    console.log(
      "[PART DIAGNOSTIC] NATIVE READ RESULT",
      {
        bytesRead: bytes.byteLength,
        expected: chunkSize,
      }
    );

    if (bytes.byteLength !== chunkSize) {
      throw new Error(
        `Incomplete native read: expected ${chunkSize}, received ${bytes.byteLength}.`
      );
    }

    throwIfAborted(signal);

    /*
     * Write the requested bytes into a temporary native file.
     * This avoids the unsupported React Native Blob construction.
     */

    chunkFile = new File(
      Paths.cache,
      `tribe-part-${Date.now()}-${partNumber}.bin`
    );

    chunkFile.create({
      overwrite: true,
    });

    chunkFile.write(bytes);

    console.log(
      "[PART DIAGNOSTIC] TEMP CHUNK READY",
      {
        uri: chunkFile.uri,
        size: chunkFile.size,
        expected: chunkSize,
      }
    );

    if (chunkFile.size !== chunkSize) {
      throw new Error(
        `Temporary chunk size mismatch: expected ${chunkSize}, received ${chunkFile.size}.`
      );
    }

    let attempt = 0;

    while (attempt <= MAX_RETRIES) {

      throwIfAborted(signal);

      void uploadDebug({
        event: "PART_UPLOAD_START",
        part_number: partNumber,
        data: {
          start,
          end: safeEnd,
          chunk_size: chunkSize,
          attempt: attempt + 1,
          transport: "expo/fetch",
          temporary_file: true,
        },
      });

      try {

        const etag = await uploadChunkXHR(
          url,
          chunkFile,
          signal,
          loaded => {
            onProgress?.(
              Math.min(loaded, chunkSize)
            );
          },
          partNumber,
          attempt + 1
        );

        throwIfAborted(signal);

        if (!etag) {
          throw new Error(
            `R2 did not return an ETag for part ${partNumber}.`
          );
        }

        void uploadDebug({
          event: "PART_UPLOAD_SUCCESS",
          part_number: partNumber,
          data: {
            start,
            end: safeEnd,
            chunk_size: chunkSize,
          },
        });

        return etag;

      } catch (error) {

        if (isAbortError(error)) {
          throw error;
        }

        void uploadDebug({
          event: "PART_UPLOAD_FAILED",
          level: "error",
          part_number: partNumber,
          data: {
            attempt: attempt + 1,
            error:
              error instanceof Error
                ? error.message
                : String(error),
          },
        });

        attempt++;

        if (attempt > MAX_RETRIES) {
          throw (
            error instanceof Error
              ? error
              : new Error(
                  `Part ${partNumber} upload failed.`
                )
          );
        }

        await sleep(
          RETRY_BASE_DELAY *
            Math.pow(2, attempt - 1),
          signal
        );
      }
    }

    throw new Error(
      `Part ${partNumber} upload failed.`
    );

  } finally {

    if (chunkFile?.exists) {

      try {

        chunkFile.delete();

        console.log(
          "[PART DIAGNOSTIC] TEMP CHUNK DELETED",
          {
            partNumber,
          }
        );

      } catch (error) {

        console.warn(
          "[PART DIAGNOSTIC] TEMP CHUNK CLEANUP FAILED",
          error
        );

      }
    }
  }
}

function throwIfAborted(
  signal?: AbortSignal
) {
  if (signal?.aborted) {
    throw createAbortError();
  }
}

function createAbortError(): Error {
  const error = new Error(
    "Upload cancelled."
  );

  error.name = "AbortError";

  return error;
}

function isAbortError(
  error: unknown
): boolean {
  return (
    error instanceof Error &&
    error.name === "AbortError"
  );
}

function sleep(
  ms: number,
  signal?: AbortSignal
): Promise<void> {

  return new Promise((resolve, reject) => {

    let settled = false;

    const cleanup = () => {
      signal?.removeEventListener(
        "abort",
        handleAbort
      );

      clearTimeout(timer);
    };

    const finish = () => {
      if (settled) return;

      settled = true;
      cleanup();
      resolve();
    };

    const handleAbort = () => {
      if (settled) return;

      settled = true;
      cleanup();

      reject(createAbortError());
    };

    if (signal?.aborted) {
      reject(createAbortError());
      return;
    }

    const timer = setTimeout(
      finish,
      ms
    );

    signal?.addEventListener(
      "abort",
      handleAbort,
      { once: true }
    );
  });
}