// utils/mediaUpload/uploadDocument.ts

import { apiRequest } from "@/utils/api";

export type DocumentUploadResponse = {
  id: number;
  document_id: string;
  name: string;
  extension: string;
  content_type: string;
  document_type: string;
  size: number;
  url: string;
  status: string;
};

const DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
  "application/rtf",
  "application/zip",
];

const DOCUMENT_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "txt",
  "rtf",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "zip",
  "csv",
];

function createAbortError(): Error {
  const error = new Error("Document upload cancelled.");
  error.name = "AbortError";
  return error;
}

export function isDocumentFile(file: File): boolean {
  if (!(file instanceof File)) {
    return false;
  }

  const mime = file.type?.toLowerCase().trim() || "";

  const extension =
    file.name
      ?.split(".")
      .pop()
      ?.toLowerCase()
      .trim() || "";

  return (
    DOCUMENT_MIME_TYPES.includes(mime) ||
    DOCUMENT_EXTENSIONS.includes(extension)
  );
}

export async function uploadDocument(
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<DocumentUploadResponse> {
  if (!(file instanceof File)) {
    throw new Error("Invalid document file.");
  }

  if (!file.name) {
    throw new Error("Document filename is missing.");
  }

  if (file.size <= 0) {
    throw new Error("Selected document is empty.");
  }

  if (signal?.aborted) {
    throw createAbortError();
  }

  const formData = new FormData();

  formData.append("file", file, file.name);

  onProgress?.(0);

  const response = await apiRequest(
    "api/media/documents/upload/",
    {
      method: "POST",
      data: formData,
      signal,
    }
  );

  if (signal?.aborted) {
    throw createAbortError();
  }

  if (!response?.success || !response?.document) {
    throw new Error(
      "Document upload could not be completed."
    );
  }

  onProgress?.(100);

  return response.document as DocumentUploadResponse;
}