import type { Message } from "@/utils/chat/messageContract";

export function isRenderableMessage(
  message: Message | null | undefined
): message is Message {

  if (!message) {
    return false;
  }

  // Deleted messages must remain visible.
  if (message.is_deleted === true) {
    return true;
  }

  const text =
    typeof message.encrypted_text === "string"
      ? message.encrypted_text.trim()
      : "";

  const caption =
    typeof message.caption === "string"
      ? message.caption.trim()
      : "";

  const hasText =
    text.length > 0 ||
    caption.length > 0;

  const hasMedia =
    Array.isArray(message.media_url) &&
    message.media_url.some(
      value =>
        typeof value === "string" &&
        value.trim().length > 0
    );

  const hasFiles =
    Array.isArray(message.files) &&
    message.files.some((file: any) =>
      Boolean(
        file?.uri ||
        file?.preview ||
        file?.media_url ||
        file?.blob?.uri ||
        file?.blob?.preview ||
        file?.blob?.media_url ||
        file?.name
      )
    );

  const hasThumbnail =
    Array.isArray(message.thumbnail) &&
    message.thumbnail.some(
      value =>
        typeof value === "string" &&
        value.trim().length > 0
    );

  const hasMediaAssets =
    Array.isArray((message as any).media_assets) &&
    (message as any).media_assets.some(
      (asset: any) =>
        Boolean(
          asset?.url ||
          asset?.media_url ||
          asset?.uri ||
          asset?.thumbnail ||
          asset?.preview
        )
    );

  // Preserve and recognize uploaded Django documents.
  const hasDocuments =
    Array.isArray((message as any).documents) &&
    (message as any).documents.some(
      (document: any) =>
        Boolean(
          document?.url ||
          document?.file_url ||
          document?.download_url ||
          document?.name ||
          document?.id ||
          document?.document_id
        )
    );

  const hasVoice =
    message.media_type === "audio" &&
    (
      hasMedia ||
      hasFiles ||
      hasMediaAssets
    );

  const hasGif =
    message.media_type === "gif" &&
    (
      hasMedia ||
      hasFiles ||
      hasMediaAssets
    );

  const hasSticker =
    message.media_type === "sticker" &&
    (
      hasMedia ||
      hasFiles ||
      hasMediaAssets
    );

  return (
    hasText ||
    hasMedia ||
    hasFiles ||
    hasThumbnail ||
    hasMediaAssets ||
    hasDocuments ||
    hasVoice ||
    hasGif ||
    hasSticker
  );
}

export function hasSendableCommunityContent(
  message: Partial<Message> | null | undefined
): message is Message {

  if (!message || message.is_deleted === true) {
    return false;
  }

  const text =
    typeof message.encrypted_text === "string"
      ? message.encrypted_text.trim()
      : "";

  const caption =
    typeof message.caption === "string"
      ? message.caption.trim()
      : "";

  if (text.length > 0 || caption.length > 0) {
    return true;
  }

  if (
    Array.isArray(message.media_url) &&
    message.media_url.some(
      value =>
        typeof value === "string" &&
        value.trim().length > 0
    )
  ) {
    return true;
  }

  if (
    Array.isArray(message.files) &&
    message.files.some((file: any) =>
      Boolean(
        file?.uri ||
        file?.preview ||
        file?.media_url ||
        file?.name
      )
    )
  ) {
    return true;
  }

  if (
    Array.isArray(message.thumbnail) &&
    message.thumbnail.some(
      value =>
        typeof value === "string" &&
        value.trim().length > 0
    )
  ) {
    return true;
  }

  // Uploaded documents are valid sendable content.
  if (
    Array.isArray((message as any).documents) &&
    (message as any).documents.some(
      (document: any) =>
        Boolean(
          document?.url ||
          document?.file_url ||
          document?.download_url ||
          document?.name ||
          document?.id ||
          document?.document_id
        )
    )
  ) {
    return true;
  }

  if (
    message.media_type === "audio" ||
    message.media_type === "gif" ||
    message.media_type === "sticker"
  ) {
    return true;
  }

  return false;
}