import {
  getDB,
  MESSAGE_STORE,
  COMMUNITY_DRAFT_STORE,
  COMMUNITY_STORE,
  CHAT_READ,
  resetDatabase,
} from "./db";
import type { Message } from "@/utils/chat/messageContract";

function parseJSON<T = any>(
  value: string | null | undefined,
  fallback: T
): T {
  if (value === null || value === undefined) {
    return fallback;
  }

  if (typeof value !== "string") {
    return value as T;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function serializeJSON(value: any): string {
  return JSON.stringify(value ?? null);
}

function hydrateMessage(row: any): any {
  if (!row) return row;

  return {
    ...row,

    hidden_for: parseJSON(
      row.hidden_for,
      []
    ),

    reactions: parseJSON(
      row.reactions,
      []
    ),

    files: parseJSON(
      row.files,
      []
    ),

    media_assets: parseJSON(
      row.media_assets,
      []
    ),
    media_asset_ids: parseJSON(
      row.media_asset_ids,
      []
    ),
    documents: parseJSON(
      row.documents,
      []
    ),

    media_url: parseJSON(
      row.media_url,
      []
    ),

    thumbnail: parseJSON(
      row.thumbnail,
      []
    ),

    duration: parseJSON(
      row.duration,
      []
    ),

    waveform: parseJSON(
      row.waveform,
      []
    ),

    delivered_to: parseJSON(
      row.delivered_to,
      []
    ),

    seen_by: parseJSON(
      row.seen_by,
      []
    ),

    read_by: parseJSON(
      row.read_by,
      []
    ),

    reply_to: parseJSON(
      row.reply_to,
      null
    ),

    mentions: parseJSON(
      row.mentions,
      []
    ),

    mention_user_ids: normalizeMentionUserIds({
      mention_user_ids: parseJSON(
        row.mention_user_ids,
        []
      ),
      mentions: parseJSON(
        row.mentions,
        []
      ),
    }),

    mention_all: Boolean(row.mention_all),

    is_deleted:
      Boolean(row.is_deleted),

    retryable:
      Boolean(row.retryable),
  };
}

function normalizeMentionUserIds(
  message: any
): number[] {
  const explicitIds = Array.isArray(
    message?.mention_user_ids
  )
    ? message.mention_user_ids
    : [];

  const mentionIds = Array.isArray(
    message?.mentions
  )
    ? message.mentions.map(
        (mention: any) => mention?.id
      )
    : [];

  return [
    ...new Set(
      [...explicitIds, ...mentionIds]
        .map(Number)
        .filter(
          (id: number) =>
            Number.isInteger(id) && id > 0
        )
    ),
  ];
}

function prepareMessageForDB(
  message: any
) {
  return {
    ...message,

    hidden_for:
      serializeJSON(
        message.hidden_for ?? []
      ),

    reactions:
      serializeJSON(
        message.reactions ?? []
      ),

    files:
      serializeJSON(
        message.files ?? []
      ),

    media_assets:
      serializeJSON(
        message.media_assets ?? []
      ),

    media_asset_ids:
      serializeJSON(
        message.media_asset_ids ?? []
      ),

    documents:
      serializeJSON(
        message.documents ?? []
      ),

    media_url:
      serializeJSON(
        message.media_url ?? []
      ),

    thumbnail:
      serializeJSON(
        message.thumbnail ?? []
      ),

    duration:
      serializeJSON(
        message.duration ?? []
      ),

    waveform:
      serializeJSON(
        message.waveform ?? []
      ),

    delivered_to:
      serializeJSON(
        message.delivered_to ?? []
      ),

    seen_by:
      serializeJSON(
        message.seen_by ?? []
      ),

    read_by:
      serializeJSON(
        message.read_by ?? []
      ),

    reply_to:
      serializeJSON(
        message.reply_to ?? null
      ),

    mentions:
      serializeJSON(
        message.mentions ?? []
      ),

    mention_user_ids: serializeJSON(
      normalizeMentionUserIds(message)
    ),

    mention_all: message.mention_all ? 1 : 0,

    is_deleted:
      message.is_deleted ? 1 : 0,

    retryable:
      message.retryable ? 1 : 0,
  };
}

// --------------------------------------------------
// MESSAGE SQL
// --------------------------------------------------

const MESSAGE_COLUMNS = [
  "account_message_key",
  "client_id",
  "id",
  "server_id",
  "ownerId",
  "client_sequence",
  "sender",
  "chat",
  "community",
  "communityId",
  "chat_type",
  "encrypted_text",
  "caption",
  "media_type",
  "media_source",
  "media_url",
  "thumbnail",
  "duration",
  "waveform",
  "status",
  "media_status",
  "upload_progress",
  "created_at",
  "updated_at",
  "server_created_at",
  "client_created_at",
  "files",
  "media_assets",
  "media_asset_ids",
  "documents",
  "reactions",
  "hidden_for",
  "is_deleted",
  "delivered_to",
  "seen_by",
  "read_by",
  "reply_to",
  "reply_to_id",
  "reply_to_client_id",
  "mentions",
  "mention_user_ids",
  "mention_all",
  "retryable",
  "error_type",
  "error_message",
  "retry_count",
  "last_retry_at",
  "next_retry_at",
] as const;

async function upsertCommunityMessage(
  db: any,
  message: any
) {
  const prepared =
    prepareMessageForDB(message);

  const values = MESSAGE_COLUMNS.map(
    (column) =>
      (prepared as any)[column] !== undefined
        ? (prepared as any)[column]
        : null
  );

  const placeholders =
    MESSAGE_COLUMNS.map(() => "?").join(", ");

  await db.runAsync(
    `
      INSERT OR REPLACE INTO messages (
        ${MESSAGE_COLUMNS.join(", ")}
      )
      VALUES (${placeholders})
    `,
    ...values
  );
}

// --------------------------------------------------
// MESSAGES
// --------------------------------------------------

export async function saveCommunityMessage(
  msg: Message,
  ownerId?: number
) {
  const db = await getDB();

  if (!db) return;

  const effectiveOwnerId =
    Number(msg.ownerId ?? ownerId);

  const clientId =
    msg.client_id ??
    `server-${msg.id}`;

  const accountMessageKey =
    `${effectiveOwnerId}:${clientId}`;

  const clean = {
    ...msg,

    client_id: clientId,
    ownerId: effectiveOwnerId,
    account_message_key: accountMessageKey,
    chat_type: "community",

    hidden_for: msg.hidden_for || [],
    is_deleted: msg.is_deleted || false,
    reactions: msg.reactions || [],
    documents: msg.documents ?? [],
    mentions: Array.isArray(msg.mentions)
      ? msg.mentions
      : [],
  
    mention_user_ids:
      normalizeMentionUserIds(msg),
  
    mention_all:
      Boolean(msg.mention_all),

    files: (msg.files || []).map(
      (file: any) => ({
        blob: file.blob ?? file,
        name: file.name,
        type: file.type,
        size: file.size,
        media_url: file.media_url,
        thumbnail: file.thumbnail,
        duration: file.duration,
        media_id: file.media_id,
        media_type: file.media_type,
      })
    ),
  };

  await upsertCommunityMessage(
    db,
    clean
  );
}

function normalizeMessageFiles(
  msg: any,
  existing?: any
) {
  const incomingFiles =
    Array.isArray(msg.files)
      ? msg.files
      : [];

  const existingFiles =
    Array.isArray(existing?.files)
      ? existing.files
      : [];

  const mediaAssets =
    Array.isArray(msg.media_assets)
      ? msg.media_assets
      : Array.isArray(
          existing?.media_assets
        )
        ? existing.media_assets
        : [];

  const hasUsableFile = (
    file: any
  ) =>
    !!file?.blob ||
    !!file?.media_url ||
    !!file?.preview;

  const usableIncomingFiles =
    incomingFiles.filter(
      hasUsableFile
    );

  if (
    usableIncomingFiles.length > 0
  ) {
    return usableIncomingFiles.map(
      (file: any) => ({
        blob:
          file?.blob ?? null,

        name:
          file?.name ?? null,

        type:
          file?.type ??
          file?.content_type ??
          file?.media_type ??
          "image",

        size:
          file?.size ?? null,

        media_url:
          file?.media_url ??
          file?.preview ??
          file?.original_url ??
          file?.url ??
          null,

        thumbnail:
          file?.thumbnail ??
          file?.thumbnail_url ??
          null,

        duration:
          file?.duration ?? null,

        media_id:
          file?.media_id ?? null,

        media_type:
          file?.media_type ?? null,
      })
    );
  }

  const usableExistingFiles =
    existingFiles.filter(
      hasUsableFile
    );

  if (
    usableExistingFiles.length > 0
  ) {
    return usableExistingFiles;
  }

  if (mediaAssets.length > 0) {
    return mediaAssets.map(
      (asset: any) => ({
        blob:
          asset?.blob ?? null,

        name:
          asset?.name ??
          asset?.filename ??
          null,

        type:
          asset?.content_type ??
          asset?.type ??
          asset?.media_type ??
          "image",

        size:
          asset?.size ?? null,

        media_url:
          Array.isArray(
            asset?.original_url
          )
            ? asset.original_url[0] ??
              null
            : asset?.original_url ??
              asset?.media_url ??
              asset?.url ??
              null,

        thumbnail:
          Array.isArray(
            asset?.thumbnail_url
          )
            ? asset.thumbnail_url[0] ??
              null
            : asset?.thumbnail_url ??
              asset?.thumbnail ??
              null,

        duration:
          asset?.duration ?? null,

        media_id:
          asset?.media_id ?? null,

        media_type:
          asset?.media_type ?? null,
      })
    );
  }

  const externalUrls =
    Array.isArray(
      msg.external_media_urls
    )
      ? msg.external_media_urls
      : [];

  if (externalUrls.length > 0) {
    return externalUrls.map(
      (url: string) => ({
        blob: null,
        name: null,
        type:
          msg.media_type ??
          "image",
        size: null,
        media_url: url,
        thumbnail: null,
        duration: null,
        media_id: null,
        media_type:
          msg.media_type ?? null,
      })
    );
  }

  return [];
}

// --------------------------------------------------
// SAVE MULTIPLE COMMUNITY MESSAGES
// --------------------------------------------------

export async function saveCommunityMessages(
  messages: Message[],
  ownerId?: number
) {
  if (
    !Array.isArray(messages) ||
    messages.length === 0
  ) {
    return;
  }

  if (
    ownerId === undefined ||
    ownerId === null ||
    !Number.isFinite(
      Number(ownerId)
    )
  ) {
    console.error(
      "❌ [SQLITE SAVE] INVALID OWNER ID:",
      ownerId
    );
    return;
  }

  const effectiveOwnerId =
    Number(ownerId);

  const db = await getDB();

  console.log(
    `💾 [SQLITE SAVE] Saving ${messages.length} messages for owner ${effectiveOwnerId}`
  );

  for (const msg of messages) {
    try {
      const clientId =
        msg.client_id ??
        (
          msg.id != null
            ? `server-${msg.id}`
            : `${Date.now()}-${Math.random()
                .toString(36)
                .slice(2)}`
        );

      const accountMessageKey =
        `${effectiveOwnerId}:${clientId}`;

      const existingRow =
        await db.getFirstAsync<any>(
          `
            SELECT *
            FROM messages
            WHERE account_message_key = ?
          `,
          accountMessageKey
        );

      const existing =
        hydrateMessage(
          existingRow
        );

      const isOwnExisting =
        !!existing &&
        Number(existing.sender) ===
          effectiveOwnerId;

      void isOwnExisting;

      const replyTo =
        msg.reply_to !== undefined &&
        msg.reply_to !== null
          ? msg.reply_to
          : existing?.reply_to ??
            null;

      const replyToId =
        msg.reply_to_id !== undefined &&
        msg.reply_to_id !== null
          ? msg.reply_to_id
          : existing?.reply_to_id ??
            null;

      const replyToClientId =
        msg.reply_to_client_id !==
          undefined &&
        msg.reply_to_client_id !==
          null
          ? msg.reply_to_client_id
          : existing?.reply_to_client_id ??
            null;

      const files =
        normalizeMessageFiles(
          msg,
          existing
        );

      const mediaAssets =
        Array.isArray(
          (msg as any).media_assets
        )
          ? (msg as any).media_assets
          : Array.isArray(
              existing?.media_assets
            )
            ? existing.media_assets
            : [];

      const normalizedMediaUrl =
        Array.isArray(
          msg.media_url
        ) &&
        msg.media_url.length > 0
          ? msg.media_url
          : mediaAssets.flatMap(
              (asset: any) => {
                const url =
                  asset?.original_url ??
                  asset?.media_url ??
                  asset?.url;

                if (
                  Array.isArray(url)
                ) {
                  return url;
                }

                return url
                  ? [url]
                  : [];
              }
            );

      const normalizedThumbnail =
        Array.isArray(
          msg.thumbnail
        ) &&
        msg.thumbnail.length > 0
          ? msg.thumbnail.flat()
          : mediaAssets.flatMap(
              (asset: any) => {
                const thumbnail =
                  asset?.thumbnail_url;

                if (
                  Array.isArray(
                    thumbnail
                  )
                ) {
                  return thumbnail;
                }

                return thumbnail
                  ? [thumbnail]
                  : [];
              }
            );

      const normalizedDuration =
        Array.isArray(
          msg.duration
        ) &&
        msg.duration.length > 0
          ? msg.duration
          : mediaAssets
              .map(
                (asset: any) =>
                  asset?.duration
              )
              .filter(
                (duration: any) =>
                  duration !== null &&
                  duration !== undefined
              );

      const isOwnMessage =
        Number(msg.sender) ===
        effectiveOwnerId;

      const authoritativeCreatedAt =
        isOwnMessage
          ? (
              msg.client_created_at ??
              existing?.client_created_at ??
              existing?.created_at ??
              msg.created_at
            )
          : (
              msg.created_at ??
              existing?.created_at
            );

      const record = {
        ...(existing ?? {}),
        ...msg,

        account_message_key:
          accountMessageKey,

        client_id:
          clientId,

        ownerId:
          existing?.ownerId ??
          msg.ownerId ??
          effectiveOwnerId,

        id:
          msg.id ??
          existing?.id ??
          msg.server_id ??
          existing?.server_id,

        server_id:
          msg.server_id ??
          msg.id ??
          existing?.server_id ??
          existing?.id,

        chat_type:
          (msg as any).chat_type ??
          existing?.chat_type ??
          "community",

        hidden_for:
          msg.hidden_for ??
          existing?.hidden_for ??
          [],

        is_deleted:
          msg.is_deleted ??
          existing?.is_deleted ??
          false,

        reactions:
          msg.reactions ??
          existing?.reactions ??
          [],

        reply_to:
          replyTo,

        reply_to_id:
          replyToId,

        reply_to_client_id:
          replyToClientId,

        mentions:
          Array.isArray(msg.mentions)
            ? msg.mentions
            : existing?.mentions ?? [],
        
        mention_user_ids:
          normalizeMentionUserIds({
            mention_user_ids:
              msg.mention_user_ids ??
              existing?.mention_user_ids ??
              [],
        
            mentions:
              msg.mentions ??
              existing?.mentions ??
              [],
          }),
        
        mention_all:
          msg.mention_all ??
          existing?.mention_all ??
          false,
  
        created_at:
          authoritativeCreatedAt,

        server_created_at:
          (msg as any)
            .server_created_at ??
          (
            isOwnMessage
              ? existing?.server_created_at ??
                msg.created_at
              : msg.created_at
          ),

        client_created_at:
          msg.client_created_at ??
          existing?.client_created_at ??
          null,

        client_sequence:
          existing?.client_sequence ??
          msg.client_sequence,

        files:
          files.map(
            (file: any) => ({
              blob:
                file?.blob ?? null,
        
              name:
                file?.name ?? null,
        
              type:
                file?.type ?? null,
        
              size:
                file?.size ?? null,
        
              media_url:
                file?.media_url ?? null,
        
              thumbnail:
                file?.thumbnail ?? null,
        
              duration:
                file?.duration ?? null,
        
              media_id:
                file?.media_id ?? null,
        
              media_type:
                file?.media_type ?? null,
            })
          ),

        media_assets:
          (msg as any)
            .media_assets ??
          existing?.media_assets ??
          [],

        documents:
          Array.isArray((msg as any).documents)
            ? (msg as any).documents
            : Array.isArray(existing?.documents)
              ? existing.documents
              : [],
  
        media_url:
          normalizedMediaUrl,

        thumbnail:
          normalizedThumbnail,

        duration:
          normalizedDuration,
      };

      await upsertCommunityMessage(
        db,
        record
      );
    } catch (error) {
      console.error(
        "❌ [SQLITE SAVE] Failed to save message:",
        {
          id: msg.id,
          client_id:
            msg.client_id,
          error,
        }
      );
    }
  }

  console.log(
    "✅ [SQLITE SAVE] COMPLETE"
  );
}

// --------------------------------------------------
// HIDDEN
// --------------------------------------------------

export const isHiddenForUser = (
  msg: any,
  userId: number
) => {
  return (
    Array.isArray(
      msg.hidden_for
    ) &&
    msg.hidden_for.includes(
      userId
    )
  );
};

// --------------------------------------------------
// GET COMMUNITY MESSAGES
// --------------------------------------------------

export async function getCommunityMessagesByChat(
  communityId: number,
  ownerId: number
) {
  const db = await getDB();

  const rows =
    await db.getAllAsync<any>(
      `
        SELECT *
        FROM messages
        WHERE communityId = ?
          AND ownerId = ?
          AND chat_type = ?
        ORDER BY id ASC
      `,
      communityId,
      ownerId,
      "community"
    );

  return rows
    .map(hydrateMessage)
    .filter(
      (m: any) =>
        m.chat_type ===
          "community" &&
        !isHiddenForUser(
          m,
          ownerId
        )
    );
}

// --------------------------------------------------
// GET ONE COMMUNITY MESSAGE
// --------------------------------------------------

export async function getCommunityMessage(
  communityId: number,
  ownerId: number,
  messageId: number
) {
  const db = await getDB();

  const row =
    await db.getFirstAsync<any>(
      `
        SELECT *
        FROM messages
        WHERE communityId = ?
          AND ownerId = ?
          AND chat_type = ?
          AND id = ?
        LIMIT 1
      `,
      communityId,
      ownerId,
      "community",
      messageId
    );

  if (!row) return null;

  return hydrateMessage(row);
}

// --------------------------------------------------
// LATEST
// --------------------------------------------------

export async function getCommunityLatestMessages(
  communityId: number,
  ownerId: number,
  limit = 50
) {
  const db = await getDB();

  const rows =
    await db.getAllAsync<any>(
      `
        SELECT *
        FROM messages
        WHERE communityId = ?
          AND ownerId = ?
          AND chat_type = ?
        ORDER BY id DESC
        LIMIT ?
      `,
      communityId,
      ownerId,
      "community",
      limit
    );

  const result =
    rows
      .map(hydrateMessage)
      .filter(
        (m: any) =>
          !isHiddenForUser(
            m,
            ownerId
          )
      );

  return result.reverse();
}

// --------------------------------------------------
// BEFORE
// --------------------------------------------------

export async function getCommunityMessagesBefore(
  communityId: number,
  ownerId: number,
  anchorId: number,
  limit = 25
) {
  const db = await getDB();

  const rows =
    await db.getAllAsync<any>(
      `
        SELECT *
        FROM messages
        WHERE communityId = ?
          AND ownerId = ?
          AND chat_type = ?
          AND id < ?
        ORDER BY id DESC
        LIMIT ?
      `,
      communityId,
      ownerId,
      "community",
      anchorId,
      limit
    );

  return rows
    .map(hydrateMessage)
    .filter(
      (m: any) =>
        !isHiddenForUser(
          m,
          ownerId
        )
    )
    .reverse();
}

// --------------------------------------------------
// AFTER
// --------------------------------------------------

export async function getCommunityMessagesAfter(
  communityId: number,
  ownerId: number,
  anchorId: number,
  limit = 25
) {
  const db = await getDB();

  const rows =
    await db.getAllAsync<any>(
      `
        SELECT *
        FROM messages
        WHERE communityId = ?
          AND ownerId = ?
          AND chat_type = ?
          AND id > ?
        ORDER BY id ASC
        LIMIT ?
      `,
      communityId,
      ownerId,
      "community",
      anchorId,
      limit
    );

  return rows
    .map(hydrateMessage)
    .filter(
      (m: any) =>
        !isHiddenForUser(
          m,
          ownerId
        )
    );
}

// --------------------------------------------------
// WINDOW
// --------------------------------------------------

export async function getCommunityMessagesWindow(
  communityId: number,
  ownerId: number,
  anchorId: number,
  before = 25,
  after = 25
) {
  const [
    older,
    newer,
    anchor,
  ] = await Promise.all([
    getCommunityMessagesBefore(
      communityId,
      ownerId,
      anchorId,
      before
    ),
    getCommunityMessagesAfter(
      communityId,
      ownerId,
      anchorId,
      after
    ),
    getCommunityMessage(
      communityId,
      ownerId,
      anchorId
    ),
  ]);

  return [
    ...older,
    ...(anchor
      ? [anchor]
      : []),
    ...newer,
  ];
}

export function deleteCommunityMessagesOutsideWindow(
  messages: Message[],
  anchorId: number,
  keepBefore = 40,
  keepAfter = 40
) {
  const anchorIndex =
    messages.findIndex(
      (m) =>
        m.id === anchorId
    );

  if (anchorIndex === -1) {
    return messages;
  }

  const start =
    Math.max(
      0,
      anchorIndex -
        keepBefore
    );

  const end =
    Math.min(
      messages.length,
      anchorIndex +
        keepAfter +
        1
    );

  return messages.slice(
    start,
    end
  );
}

export async function updateCommunityMessage(
  client_id: string,
  ownerId: number,
  patch: any
) {
  const db = await getDB();

  const accountMessageKey =
    `${ownerId}:${client_id}`;

  const row =
    await db.getFirstAsync<any>(
      `
        SELECT *
        FROM messages
        WHERE account_message_key = ?
        LIMIT 1
      `,
      accountMessageKey
    );

  if (!row) return;

  const msg =
    hydrateMessage(row);

  if (
    Number(msg.ownerId) !==
    Number(ownerId)
  ) {
    return;
  }

  const normalizedPatch = {
    ...patch,

    ...(patch.media_url !==
      undefined && {
      media_url:
        Array.isArray(
          patch.media_url
        )
          ? patch.media_url
          : patch.media_url
            ? [patch.media_url]
            : [],
    }),

    hidden_for:
      patch.hidden_for ??
      msg.hidden_for ??
      [],

    is_deleted:
      patch.is_deleted ??
      msg.is_deleted ??
      false,

    ...(patch.thumbnail !==
      undefined && {
      thumbnail:
        Array.isArray(
          patch.thumbnail
        )
          ? patch.thumbnail
          : patch.thumbnail
            ? [patch.thumbnail]
            : [],
    }),

    ...(patch.duration !==
      undefined && {
      duration:
        Array.isArray(
          patch.duration
        )
          ? patch.duration
          : patch.duration != null
            ? [patch.duration]
            : [],
    }),
  };

  const merged = {
    ...msg,
    ...normalizedPatch,

    account_message_key:
      accountMessageKey,
  };

  const prepared =
    prepareMessageForDB(
      merged
    );

  const fields = MESSAGE_COLUMNS.filter(
    (column) =>
      column !== "account_message_key" &&
      (prepared as any)[column] !== undefined
  );
  
  const values = fields.map(
    (field) =>
      (prepared as any)[field]
  );
  
  const assignments = fields
    .map(
      (field) =>
        `"${field}" = ?`
    )
    .join(", ");
  
  await db.runAsync(
    `
      UPDATE messages
      SET ${assignments}
      WHERE account_message_key = ?
    `,
    ...values,
    accountMessageKey
  );
}

export async function syncCommunityServerMessage(
  client_id: string,
  ownerId: number,
  server: Partial<Message>
) {
  const db = await getDB();

  const effectiveOwnerId =
    Number(ownerId);

  const accountMessageKey =
    `${effectiveOwnerId}:${client_id}`;

  const row =
    await db.getFirstAsync<any>(
      `
        SELECT *
        FROM messages
        WHERE account_message_key = ?
        LIMIT 1
      `,
      accountMessageKey
    );

  if (!row) {
    console.warn(
      "[COMMUNITY SYNC] Local message not found:",
      {
        client_id,
        ownerId:
          effectiveOwnerId,
        accountMessageKey,
      }
    );

    return;
  }

  const local =
    hydrateMessage(row);

  if (
    Number(local.ownerId) !==
    effectiveOwnerId
  ) {
    console.warn(
      "[COMMUNITY SYNC] Owner mismatch:",
      {
        client_id,
        localOwnerId:
          local.ownerId,
        ownerId:
          effectiveOwnerId,
      }
    );

    return;
  }

  const isOwnMessage =
    Number(local.sender) ===
    effectiveOwnerId;

  const clientCreatedAt =
    local.client_created_at ??
    server.client_created_at ??
    null;

  const serverCreatedAt =
    server.created_at ??
    local.server_created_at ??
    null;

  const merged = {
    ...local,

    ...server,

    client_id,

    server_id:
      server.server_id ??
      server.id ??
      local.server_id,

    account_message_key:
      accountMessageKey,

    ownerId:
      effectiveOwnerId,

    created_at:
      isOwnMessage
        ? (
            clientCreatedAt ??
            local.created_at ??
            serverCreatedAt
          )
        : (
            serverCreatedAt ??
            local.created_at
          ),

    server_created_at:
      serverCreatedAt,

    client_created_at:
      clientCreatedAt,

    client_sequence:
      local.client_sequence ??
      server.client_sequence,

    chat_type:
      local.chat_type ??
      (server as any)
        .chat_type ??
      "community",

    status:
      server.status ??
      "sent",

    mentions:
      Array.isArray(server.mentions) &&
      server.mentions.length > 0
        ? server.mentions
        : local.mentions ?? [],

    mention_user_ids:
      normalizeMentionUserIds({
        mention_user_ids:
          Array.isArray(server.mention_user_ids) &&
          server.mention_user_ids.length > 0
            ? server.mention_user_ids
            : local.mention_user_ids ?? [],

        mentions:
          Array.isArray(server.mentions) &&
          server.mentions.length > 0
            ? server.mentions
            : local.mentions ?? [],
      }),

    mention_all:
      server.mention_all ??
      local.mention_all ??
      false,
  
    retryable:
      false,
  };

  const prepared =
    prepareMessageForDB(
      merged
    );

  const fields = Object.keys(
    prepared
  ).filter(
    (key) =>
      key !==
      "account_message_key"
  );

  const values =
    fields.map(
      (field) =>
        (prepared as any)[field]
    );

  const assignments =
    fields
      .map(
        (field) =>
          `"${field}" = ?`
      )
      .join(", ");

  await db.runAsync(
    `
      UPDATE messages
      SET ${assignments}
      WHERE account_message_key = ?
    `,
    ...values,
    accountMessageKey
  );

  const savedRow =
    await db.getFirstAsync<any>(
      `
        SELECT *
        FROM messages
        WHERE account_message_key = ?
      `,
      accountMessageKey
    );

  const saved =
    hydrateMessage(
      savedRow
    );

  console.log(
    "✅ [COMMUNITY SYNC] SERVER ACK SAVED TO SQLITE:",
    {
      accountMessageKey,
      client_id,
      isOwnMessage,
      serverCreatedAt,
      finalCreatedAt:
        saved?.created_at,
      client_created_at:
        saved?.client_created_at,
      server_created_at:
        saved?.server_created_at,
      localId:
        local.id,
      serverId:
        saved?.server_id,
      status:
        saved?.status,
    }
  );

  return saved;
}

export async function getCommunityPendingMessages(
  ownerId: number
) {
  const db = await getDB();

  const rows =
    await db.getAllAsync<any>(
      `
        SELECT *
        FROM messages
        WHERE ownerId = ?
          AND chat_type = ?
          AND (
            server_id IS NULL
            OR server_id = ''
          )
          AND is_deleted = 0
        ORDER BY
          COALESCE(
            client_sequence,
            0
          ) ASC,
          created_at ASC
      `,
      ownerId,
      "community"
    );

  const pending =
    rows
      .map(hydrateMessage)
      .filter(
        (m: any) =>
          !isHiddenForUser(
            m,
            ownerId
          ) &&
          (
            m.status ===
              "pending" ||
            (
              m.status ===
                "failed" &&
              m.retryable ===
                true
            ) ||
            m.status ===
              "uploading" ||
            m.status ===
              "sending"
          )
      );

  console.log(
    "[getCommunityPendingMessages]",
    pending.map(
      (m: any) => ({
        client_id:
          m.client_id,
        status:
          m.status,
        media_type:
          m.media_type,
        media_url:
          m.media_url,
        files:
          m.files?.map(
            (f: any) => ({
              name:
                f.name,
              type:
                f.type,
              hasBlob:
                !!f.blob,
              blobType:
                f.blob?.type,
              thumbnail:
                f.thumbnail,
              duration:
                f.duration,
              media_url:
                f.media_url,
            })
          ) || [],
      })
    )
  );

  return pending;
}

export async function deleteCommunityChatData(
  communityId: number,
  ownerId: number
) {
  const db = await getDB();

  await db.withTransactionAsync(
    async () => {
      await db.runAsync(
        `
          DELETE FROM messages
          WHERE communityId = ?
            AND ownerId = ?
            AND chat_type = ?
        `,
        communityId,
        ownerId,
        "community"
      );

      await db.runAsync(
        `
          DELETE FROM drafts
          WHERE chatId = ?
        `,
        communityId
      );

      await db.runAsync(
        `
          DELETE FROM community_drafts
          WHERE communityId = ?
        `,
        communityId
      );

      await db.runAsync(
        `
          DELETE FROM chat_scroll
          WHERE communityId = ?
            AND userId = ?
        `,
        communityId,
        ownerId
      );

      await db.runAsync(
        `
          DELETE FROM chat_read
          WHERE communityId = ?
            AND userId = ?
        `,
        communityId,
        ownerId
      );
    }
  );
}

export const saveCommunityDraft =
  async ({
    communityId,
    text,
    updated_at,
  }: {
    communityId: number;
    text: string;
    updated_at?: string;
  }) => {
    if (
      communityId ===
        undefined ||
      communityId === null ||
      Number.isNaN(
        communityId
      )
    ) {
      console.error(
        "Invalid communityId",
        communityId
      );

      return;
    }

    const db =
      await getDB();

    await db.runAsync(
      `
        INSERT OR REPLACE INTO community_drafts (
          communityId,
          text,
          updated_at
        )
        VALUES (?, ?, ?)
      `,
      communityId,
      text,
      updated_at ??
        new Date().toISOString()
    );
  };
  
export const getCommunityDraft =
  async (
    communityId: number
  ) => {
    const db =
      await getDB();

    return db.getFirstAsync<any>(
      `
        SELECT *
        FROM community_drafts
        WHERE communityId = ?
        LIMIT 1
      `,
      communityId
    );
  };

export const deleteCommunityDraft =
  async (
    communityId: number
  ) => {
    const db =
      await getDB();

    return db.runAsync(
      `
        DELETE FROM community_drafts
        WHERE communityId = ?
      `,
      communityId
    );
  };

export const getAllCommunityDrafts =
  async () => {
    const db =
      await getDB();

    return db.getAllAsync<any>(
      `
        SELECT *
        FROM community_drafts
        ORDER BY updated_at DESC
      `
    );
  };

export async function saveCommunityChatScroll({
  communityId,
  userId,
  messageId,
  clientId,
  offset,
}: {
  communityId: number;
  userId: number;
  messageId?: number | string;
  clientId?: number | string;
  offset: number;
}) {
  const db =
    await getDB();

  return db.runAsync(
    `
      INSERT OR REPLACE INTO chat_scroll (
        id,
        chatId,
        communityId,
        userId,
        messageId,
        clientId,
        offset,
        updatedAt
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    `${userId}-${communityId}`,
    communityId,
    communityId,
    userId,
    messageId ?? null,
    clientId ?? null,
    offset,
    Date.now()
  );
}

export async function getCommunityChatScroll(
  communityId: number,
  userId: number
) {
  const db =
    await getDB();

  return db.getFirstAsync<any>(
    `
      SELECT *
      FROM chat_scroll
      WHERE id = ?
      LIMIT 1
    `,
    `${userId}-${communityId}`
  );
}

export async function getCommunityMeta(
  communityId: number
) {
  const db =
    await getDB();

  return db.getFirstAsync<any>(
    `
      SELECT *
      FROM communities
      WHERE communityId = ?
      LIMIT 1
    `,
    communityId
  );
}

export async function getAllCommunityMeta() {
  const db =
    await getDB();

  return db.getAllAsync<any>(
    `
      SELECT *
      FROM communities
      ORDER BY name ASC
    `
  );
}

export async function saveCommunityMeta(
  communityId: number,
  name: string,
  cover_image_url: string | null
) {
  const db =
    await getDB();

  await db.runAsync(
    `
      INSERT OR REPLACE INTO communities (
        communityId,
        name,
        cover_image_url
      )
      VALUES (?, ?, ?)
    `,
    communityId,
    name,
    cover_image_url
  );
}

// --------------------------------------------------
// COMMUNITY READ
// --------------------------------------------------

export async function saveCommunityRead({
  communityId,
  userId,
  messageId,
  clientId,
}: {
  communityId: number;
  userId: number;
  messageId?: number | string;
  clientId?: number | string;
}) {
  const db =
    await getDB();

  return db.runAsync(
    `
      INSERT OR REPLACE INTO chat_read (
        id,
        chatId,
        communityId,
        userId,
        messageId,
        clientId,
        updatedAt
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    `${userId}-${communityId}`,
    communityId,
    communityId,
    userId,
    messageId ?? null,
    clientId ?? null,
    Date.now()
  );
}

// --------------------------------------------------
// GET COMMUNITY READ
// --------------------------------------------------

export async function getCommunityRead(
  communityId: number,
  userId: number
) {
  const db =
    await getDB();

  return db.getFirstAsync<any>(
    `
      SELECT *
      FROM chat_read
      WHERE id = ?
      LIMIT 1
    `,
    `${userId}-${communityId}`
  );
}