import { File } from "expo-file-system";

import {
  uploadDebug,
} from "@/utils/mediaUpload/uploadDebug";


export async function uploadChunkXHR(
  url: string,
  chunk: File,
  signal?: AbortSignal,
  onProgress?: (loaded: number) => void,
  partNumber?: number,
  attempt?: number,
): Promise<string> {

  if (!chunk || chunk.size <= 0) {
    throw new Error(
      "Upload chunk is empty."
    );
  }

  if (!url) {
    throw new Error(
      "No upload URL provided."
    );
  }

  if (signal?.aborted) {
    throw createAbortError();
  }

  const chunkSize = chunk.size;

  console.log(
    "[UPLOAD DEBUG] CHUNK_METADATA",
    {
      size: chunkSize,
      type: chunk.type,
      partNumber,
      attempt,
      temporaryFile: false,
      transport: "XMLHttpRequest",
    }
  );

  void uploadDebug({
    event: "XHR_UPLOAD_START",
    part_number: partNumber,
    data: {
      chunk_size: chunkSize,
      attempt,
      transport: "XMLHttpRequest",
    },
  });

  const body = await chunk.arrayBuffer();

  if (body.byteLength !== chunkSize) {
    throw new Error(
      `Binary body size mismatch. Expected ${chunkSize}, received ${body.byteLength}.`
    );
  }

  console.log(
    "[UPLOAD DEBUG] BINARY BODY READY",
    {
      file_size: chunkSize,
      body_size: body.byteLength,
      partNumber,
      attempt,
    }
  );
  
  return new Promise(
    (resolve, reject) => {

      const xhr = new XMLHttpRequest();

      let settled = false;

      const cleanup = () => {

        signal?.removeEventListener(
          "abort",
          handleSignalAbort
        );

        xhr.upload.onprogress = null;
        xhr.onload = null;
        xhr.onerror = null;
        xhr.onabort = null;
        xhr.ontimeout = null;
      };

      const finish = (
        callback: () => void
      ) => {

        if (settled) {
          return;
        }

        settled = true;

        cleanup();

        callback();
      };

      const fail = (
        error: Error
      ) => {

        finish(() => {
          reject(error);
        });
      };

      const handleSignalAbort = () => {

        try {
          xhr.abort();
        } catch {
          // Ignore abort cleanup errors.
        }

        fail(
          createAbortError()
        );
      };

      signal?.addEventListener(
        "abort",
        handleSignalAbort,
        {
          once: true,
        }
      );

      /*
       * Actual upload progress.
       */
      xhr.upload.onprogress = (event) => {

        if (settled) {
          return;
        }

        const loaded = Math.min(
          event.loaded,
          chunkSize
        );

        onProgress?.(loaded);
      };

      /*
       * Upload completed.
       */
      xhr.onload = () => {

        if (
          xhr.status < 200 ||
          xhr.status >= 300
        ) {

          const responseText =
            xhr.responseText || "";

          fail(
            new Error(
              `Part upload failed: ${xhr.status} ${xhr.statusText}${
                responseText
                  ? ` - ${responseText.slice(0, 300)}`
                  : ""
              }`
            )
          );

          return;
        }

        const rawEtag =
          xhr.getResponseHeader("ETag");

        if (!rawEtag) {

          fail(
            new Error(
              "R2 did not return an ETag for the uploaded chunk. Check bucket CORS ExposeHeaders."
            )
          );

          return;
        }

        const etag = rawEtag.replace(
          /^"|"$/g,
          ""
        );

        if (!etag) {

          fail(
            new Error(
              `Invalid ETag returned for part ${partNumber}.`
            )
          );

          return;
        }

        /*
         * Ensure the final bytes are reported.
         */
        onProgress?.(chunkSize);

        void uploadDebug({
          event: "XHR_UPLOAD_SUCCESS",
          part_number: partNumber,
          data: {
            chunk_size: chunkSize,
            etag,
            status: xhr.status,
            attempt,
          },
        });

        finish(() => {
          resolve(etag);
        });
      };

      /*
       * Network failure.
       */
      xhr.onerror = () => {

        void uploadDebug({
          event: "XHR_UPLOAD_FAILED",
          level: "error",
          part_number: partNumber,
          data: {
            chunk_size: chunkSize,
            attempt,
            error: "Network request failed.",
          },
        });

        fail(
          new Error(
            "Network error during binary chunk upload."
          )
        );
      };

      /*
       * Request aborted.
       */
      xhr.onabort = () => {

        fail(
          createAbortError()
        );
      };

      /*
       * Request timeout.
       */
      xhr.ontimeout = () => {

        fail(
          new Error(
            "Binary chunk upload timed out."
          )
        );
      };

      try {

        xhr.open(
          "PUT",
          url,
          true
        );

        xhr.setRequestHeader(
          "Content-Type",
          "application/octet-stream"
        );

        xhr.send(body);

      } catch (error) {

        fail(
          error instanceof Error
            ? error
            : new Error(
                "Unable to start binary chunk upload."
              )
        );
      }
    }
  );
}


function createAbortError(): Error {

  const error = new Error(
    "Upload cancelled."
  );

  error.name = "AbortError";

  return error;
}