import {
  getDB,
  MESSAGE_STORE,
} from "@/lib/db";

import type {
  Message,
} from "@/utils/chat/messageContract";

function parseJsonField(value: any) {
  if (typeof value !== "string") {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export async function getMessageForOutbox(
  clientId: string,
  ownerId: number
): Promise<Message | null> {
  const db = await getDB();

  const accountMessageKey =
    `${Number(ownerId)}:${clientId}`;

  const row = await db.getFirstAsync<any>(
    `SELECT *
     FROM ${MESSAGE_STORE}
     WHERE account_message_key = ?
     AND ownerId = ?
     AND client_id = ?
     LIMIT 1`,
    accountMessageKey,
    Number(ownerId),
    clientId
  );

  if (!row) {
    console.warn(
      "[OUTBOX] Message missing:",
      {
        clientId,
        ownerId,
        accountMessageKey,
      }
    );

    return null;
  }

  if (
    Number(row.ownerId) !== Number(ownerId)
  ) {
    console.warn(
      "[OUTBOX] Owner mismatch:",
      {
        clientId,
        ownerId,
        actualOwnerId: row.ownerId,
      }
    );

    return null;
  }

  if (row.server_id) {
    console.log(
      "[OUTBOX] Message already synced:",
      clientId
    );

    return null;
  }

  if (Number(row.is_deleted) === 1) {
    console.log(
      "[OUTBOX] Message deleted:",
      clientId
    );

    return null;
  }

  // Restore JSON fields saved in SQLite.
  const message = {
    ...row,

    media_assets: parseJsonField(row.media_assets),
    media_url: parseJsonField(row.media_url),
    thumbnail: parseJsonField(row.thumbnail),
    duration: parseJsonField(row.duration),
    waveform: parseJsonField(row.waveform),
    files: parseJsonField(row.files),
    reactions: parseJsonField(row.reactions),
    hidden_for: parseJsonField(row.hidden_for),
    delivered_to: parseJsonField(row.delivered_to),
    seen_by: parseJsonField(row.seen_by),
    read_by: parseJsonField(row.read_by),
    reply_to: parseJsonField(row.reply_to),
    mentions: parseJsonField(row.mentions),

    is_deleted: Boolean(row.is_deleted),
  };

  console.log(
    "[OUTBOX] SQLite message retrieved:",
    {
      clientId,
      ownerId: message.ownerId,
      chat: message.chat,
      communityId: message.communityId,
      chat_type: message.chat_type,
    }
  );

  return message as Message;
}