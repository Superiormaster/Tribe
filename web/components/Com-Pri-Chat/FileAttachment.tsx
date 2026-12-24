"use client";

import React, { useState } from "react";

import {
FileText,
File,
Download,
Loader2,
} from "lucide-react";

import { apiRequest } from "@/utils/api";

type Props = {
file: any;
onPress?: () => void;
isMe?: boolean;
};

type DocumentDownloadResponse = {
success: boolean;
document_id: string;
filename: string;
content_type: string;
size: number;
download_url: string;
expires_in: number;
};

export default function FileAttachment({
file,
isMe,
}: Props) {
const [downloading, setDownloading] = useState(false);

const blob = file?.blob || {};

const name =
file?.original_name ||
file?.name ||
file?.filename ||
blob?.name ||
blob?.filename ||
"Document";

const documentId =
file?.document_id ||
file?.documentId ||
blob?.document_id ||
"";

const mime =
file?.content_type ||
file?.mimeType ||
file?.type ||
blob?.mimeType ||
blob?.type ||
"application/octet-stream";

const size = Number(
file?.size ??
file?.file_size ??
blob?.size ??
0
);

const extension = (  
file?.extension ||  
name.split(".").pop() ||  
"FILE"  
)  
.replace(/^./, "")  
.toUpperCase();  

const formattedSize =
size >= 1024 * 1024
? `${(size / (1024 * 1024)).toFixed(1)} MB`
: size > 0
? `${(size / 1024).toFixed(1)} KB`
: "Unknown size";

const isDocument =
mime.includes("word") ||
mime.includes("pdf") ||
mime.includes("text") ||
mime.includes("document") ||
[
"DOC",
"DOCX",
"PDF",
"TXT",
"RTF",
"ODT",
"XLS",
"XLSX",
"PPT",
"PPTX",
"CSV",
"ZIP",
].includes(extension);

const handleDownload = async () => {
if (downloading) return;

if (!documentId) {
  window.alert(
    "This document cannot be downloaded because its document ID is missing."
  );
  return;
}

if (file?.status && file.status !== "ready") {
  window.alert(
    "This document is not ready for download yet."
  );
  return;
}

setDownloading(true);

try {
  const safeName =
    name.replace(/[<>:"/\\|?*\x00-\x1F]/g, "_").trim() ||
    "Document";

  console.log("[TRIBE DOCUMENT DOWNLOAD]", {
    documentId,
    filename: safeName,
  });

  // Request an authenticated temporary download URL.
  const response =
    await apiRequest<DocumentDownloadResponse>(
      `api/media/documents/${encodeURIComponent(
        documentId
      )}/download/`,
      {
        method: "GET",
      }
    );

  if (
    !response?.success ||
    !response?.download_url
  ) {
    throw new Error(
      "The document download link could not be generated."
    );
  }

  const finalName = (
    response.filename || safeName
  ).replace(/[<>:"/\\|?*\x00-\x1F]/g, "_");

  console.log("[TRIBE DOWNLOAD URL RECEIVED]", {
    filename: finalName,
    contentType: response.content_type,
  });

  // Fetch the document from its temporary URL.
  const downloadResponse = await fetch(
    response.download_url
  );

  if (!downloadResponse.ok) {
    throw new Error(
      `Document download failed: ${downloadResponse.status}`
    );
  }

  // Convert downloaded document into a browser Blob.
  const documentBlob =
    await downloadResponse.blob();

  if (!documentBlob.size) {
    throw new Error(
      "The downloaded document is empty."
    );
  }

  // Create a temporary browser download URL.
  const objectUrl = URL.createObjectURL(
    new Blob([documentBlob], {
      type:
        response.content_type ||
        mime ||
        "application/octet-stream",
    })
  );

  // Trigger the browser's native download.
  const link = document.createElement("a");

  link.href = objectUrl;
  link.download = finalName;
  link.style.display = "none";

  document.body.appendChild(link);
  link.click();

  document.body.removeChild(link);

  // Revoke temporary URL after browser has initiated download.
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 60_000);

  console.log("[TRIBE DOCUMENT DOWNLOAD SUCCESS]", {
    filename: finalName,
    size: documentBlob.size,
  });

} catch (error: any) {
  console.error(
    "[TRIBE DOCUMENT DOWNLOAD ERROR]",
    error?.response?.data || error
  );

  window.alert(
    "We couldn't download this document. Please check your connection and try again."
  );

} finally {
  setDownloading(false);
}

};

return (
<button
type="button"
onClick={handleDownload}
disabled={downloading || !documentId}
className="flex w-[280px] max-w-full flex-row items-center rounded-xl bg-gray-700 p-3 text-left transition-opacity hover:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-60"
>
<div className="mr-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-indigo-500/20">
{isDocument ? (
<FileText
size={25}
color="#818cf8"
/>
) : (
<File
size={25}
color="#818cf8"
/>
)}
</div>

  <div className="min-w-0 flex-1 shrink">
    <p className="truncate text-sm font-semibold text-white">
      {name}
    </p>

    <p className="mt-[5px] text-xs text-gray-300">
      {extension} · {formattedSize}
    </p>
  </div>

  {!isMe && (
    downloading ? (
      <Loader2
        size={19}
        color="#818cf8"
        className="ml-2 shrink-0 animate-spin"
      />
    ) : (
      <Download
        size={19}
        color="#818cf8"
        className="ml-2 shrink-0"
      />
    )
  )}
</button>

);
}