import type { Message } from "@/utils/chat/messageContract";

export const getMessageKey = (m: any) => {
  if (m.account_message_key) {
    return `account-${m.account_message_key}`;
  }

  if (m.client_id) {
    return `client-${m.client_id}`;
  }

  if (m.server_id != null) {
    return `server-${m.server_id}`;
  }

  if (m.id != null) {
    return `id-${m.id}`;
  }

  return null;
};

export function sortMessages(
  msgs: any[],
  currentUserId?: number
) {
  return [...msgs].sort((a, b) => {

    const aMine =
      Number(a.sender) === Number(currentUserId);

    const bMine =
      Number(b.sender) === Number(currentUserId);

    const aTime = new Date(
      aMine
        ? (
            a.client_created_at ??
            a.created_at ??
            a.server_created_at ??
            0
          )
        : (
            a.created_at ??
            a.server_created_at ??
            a.client_created_at ??
            0
          )
    ).getTime();

    const bTime = new Date(
      bMine
        ? (
            b.client_created_at ??
            b.created_at ??
            b.server_created_at ??
            0
          )
        : (
            b.created_at ??
            b.server_created_at ??
            b.client_created_at ??
            0
          )
    ).getTime();

    if (aTime !== bTime) {
      return aTime - bTime;
    }

    if (
      aMine &&
      bMine &&
      typeof a.client_sequence === "number" &&
      typeof b.client_sequence === "number"
    ) {
      return (
        a.client_sequence -
        b.client_sequence
      );
    }

    // Stable fallback
    return String(
      a.client_id ?? ""
    ).localeCompare(
      String(b.client_id ?? "")
    );
  });
}

export function mergeMessages(
  prev: any[] = [],
  incoming: any[] = [],
  currentUserId?: number
) {
  const map = new Map<string, any>();

  const getIdentity = (message: any) => {
    if (message.client_id) {
      return `client:${message.client_id}`;
    }

    const serverId =
      message.server_id ?? message.id;

    if (serverId != null) {
      return `server:${serverId}`;
    }

    return null;
  };

  const validArray = (value: any) =>
    Array.isArray(value) && value.length > 0;

  const mergeMessage = (
    existing: any,
    incomingMessage: any
  ) => {
    const merged = {
      ...existing,
      ...incomingMessage,
    };

    // Preserve the original client identity.
    merged.client_id =
      incomingMessage.client_id ??
      existing.client_id;

    // Preserve server identity.
    merged.id =
      incomingMessage.id ??
      existing.id;

    merged.server_id =
      incomingMessage.server_id ??
      existing.server_id ??
      incomingMessage.id ??
      existing.id;

    // Preserve the original client timestamp.
    merged.client_created_at =
      existing.client_created_at ??
      incomingMessage.client_created_at;

    // Keep a valid audio duration.
    const existingDuration =
      existing.duration;

    const incomingDuration =
      incomingMessage.duration;

    merged.duration = validArray(incomingDuration) &&
      incomingDuration.some(
        (value: any) => Number(value) > 0
      )
        ? incomingDuration
        : validArray(existingDuration)
          ? existingDuration
          : incomingDuration ?? existingDuration ?? [];

    // Keep the waveform if the incoming message
    // does not contain one.
    merged.waveform = validArray(
      incomingMessage.waveform
    )
      ? incomingMessage.waveform
      : existing.waveform ?? [];

    // Preserve local files when the server response
    // does not contain them.
    merged.files = validArray(incomingMessage.files)
      ? incomingMessage.files
      : existing.files ?? [];

    // Preserve media URLs when the incoming message
    // has no usable URLs.
    merged.media_url = validArray(
      incomingMessage.media_url
    )
      ? incomingMessage.media_url
      : existing.media_url ?? [];

    // Merge media assets without losing a valid
    // duration from the existing message.
    const incomingAssets =
      incomingMessage.media_assets ?? [];

    const existingAssets =
      existing.media_assets ?? [];

    merged.media_assets = incomingAssets.length
      ? incomingAssets.map((asset: any, index: number) => {
          const previousAsset =
            existingAssets.find(
              (item: any) =>
                item.media_id === asset.media_id
            ) ?? existingAssets[index];

          return {
            ...previousAsset,
            ...asset,
            duration:
              Number(asset.duration) > 0
                ? asset.duration
                : previousAsset?.duration ?? asset.duration ?? 0,
          };
        })
      : existingAssets;

    // Preserve uploaded documents during message merging.
    const incomingDocuments =
      Array.isArray(incomingMessage.documents)
        ? incomingMessage.documents
        : [];
    
    const existingDocuments =
      Array.isArray(existing.documents)
        ? existing.documents
        : [];
    
    merged.documents = incomingDocuments.length
      ? incomingDocuments
      : existingDocuments;
  
    // Preserve a completed upload state.
    if (
      existing.status === "sent" &&
      incomingMessage.status !== "failed"
    ) {
      merged.status = "sent";
    }

    merged.upload_progress = Math.max(
      existing.upload_progress ?? 0,
      incomingMessage.upload_progress ?? 0
    );

    return merged;
  };

  for (const message of [
    ...(Array.isArray(prev) ? prev : []),
    ...(Array.isArray(incoming) ? incoming : []),
  ]) {
    const identity = getIdentity(message);

    if (!identity) {
      console.warn(
        "[MERGE] Message without identity:",
        message
      );
      continue;
    }

    const existing = map.get(identity);

    if (!existing) {
      map.set(identity, message);
    } else {
      map.set(
        identity,
        mergeMessage(existing, message)
      );
    }
  }

  return sortMessages(
    Array.from(map.values()),
    currentUserId
  );
}

export function inferMediaType(
  msg: Message
) {
  if (msg.files?.length) {
    const f = msg.files[0];

    if (
      f.type?.startsWith("video")
    ) {
      return "video";
    }

    if (
      f.type?.startsWith("audio")
    ) {
      return "audio";
    }

    return "image";
  }

  const url =
    msg.media_url?.[0];

  if (url?.includes(".mp4")) {
    return "video";
  }

  return "text";
}