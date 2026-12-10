import type { MessageType } from "@/utils/chat/messageContract";

type FileInput = {
  type?: string;
  mimeType?: string;
  name?: string;
  format?: string;
  uri?: string;
  preview?: string;
};

export function getMediaType(file: FileInput): MessageType {
  const mime = (
    file.mimeType ||
    file.type ||
    ""
  ).toLowerCase();

  const name = (
    file.name ||
    file.uri ||
    file.preview ||
    ""
  ).toLowerCase();

  const extension = name.includes(".")
    ? name.split("?")[0].split(".").pop()
    : "";

  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";

  const imageExtensions = [
    "jpg", "jpeg", "png", "webp", "gif",
    "bmp", "heic", "heif",
  ];

  const videoExtensions = [
    "mp4", "mov", "m4v", "webm", "3gp",
  ];

  const audioExtensions = [
    "mp3", "wav", "aac", "m4a",
    "ogg", "opus", "flac",
  ];

  if (imageExtensions.includes(extension || "")) {
    return "image";
  }

  if (videoExtensions.includes(extension || "")) {
    return "video";
  }

  if (audioExtensions.includes(extension || "")) {
    return "audio";
  }

  return "file";
}