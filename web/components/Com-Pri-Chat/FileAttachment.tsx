"use client";

import React from "react";

import {
  FileText,
  File,
  Download,
} from "lucide-react";

type Props = {
  file: any;
  onPress?: () => void;
  isMe?: boolean;
};

export default function FileAttachment({
  file,
  onPress,
  isMe,
}: Props) {
  const blob = file?.blob || {};

  const name =
    file?.name ||
    file?.filename ||
    blob?.name ||
    blob?.filename ||
    "Document";

  const mime =
    file?.mimeType ||
    file?.type ||
    blob?.mimeType ||
    blob?.type ||
    "";

  const size = Number(
    file?.size ?? blob?.size ?? 0
  );

  const extension = name.includes(".")
    ? name.split(".").pop()?.toUpperCase() || "FILE"
    : "FILE";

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
    ["DOC", "DOCX", "PDF", "TXT", "RTF", "ODT"]
      .includes(extension);

  console.log("[FileAttachment render]", {
    name,
    size,
    mime,
    extension,
    file,
  });

  return (
    <button
      type="button"
      onClick={onPress}
      disabled={!onPress}
      className="flex w-[280px] max-w-full flex-row items-center rounded-xl bg-gray-700 p-3 text-left disabled:cursor-default"
    >
      <div className="mr-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-indigo-500/20">
        {isDocument ? (
          <FileText size={25} color="#818cf8" />
        ) : (
          <File size={25} color="#818cf8" />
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
        <Download
          size={19}
          color="#818cf8"
          className="ml-2 shrink-0"
        />
      )}
    </button>
  );
}