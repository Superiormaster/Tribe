import { File } from "expo-file-system";
import { apiRequest } from "@/utils/api";

export type DocumentUploadFile = {
  uri: string;
  name: string;
  type: string;
  size: number;
  lastModified?: number;
};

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

function createAbortError(): Error {
  const error = new Error("Document upload cancelled.");
  error.name = "AbortError";
  return error;
}

export function isDocumentFile(
  file: DocumentUploadFile
): boolean {
  const mime =
    file.type?.toLowerCase().trim() || "";

  const extension =
    file.name
      ?.split(".")
      .pop()
      ?.toLowerCase()
      .trim() || "";

  return (
    DOCUMENT_MIME_TYPES.includes(mime) ||
    [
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
    ].includes(extension)
  );
}

export async function uploadDocument(
file: DocumentUploadFile,
onProgress?: (percent: number) => void,
signal?: AbortSignal
): Promise<DocumentUploadResponse> {

if (!file?.uri) {
throw new Error("Document URI is missing.");
}

if (!file.name) {
throw new Error("Document filename is missing.");
}

if (signal?.aborted) {
throw createAbortError();
}

const nativeFile = new File(file.uri);

if (!nativeFile.exists || nativeFile.size <= 0) {
throw new Error("Selected document is missing or empty.");
}

const formData = new FormData();

formData.append(
"file",
{
uri: file.uri,
name: file.name,
type: file.type || "application/octet-stream",
} as any
);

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