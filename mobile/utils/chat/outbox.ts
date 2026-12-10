import {
getDB,
OUTBOX_STORE,
} from "@/lib/db";

export type OutboxStatus =
| "pending"
| "processing"
| "failed";

export interface OutboxItem {
client_id: string;
ownerId: number;
chat_id: number;
chat_type: "private" | "community";
status: OutboxStatus;
attempts: number;
next_attempt_at: number;
created_at: number;
processing_at?: number | null;
last_error?: string | null;
}

export async function removeFromOutbox(
clientId: string
) {
const db = await getDB();

await db.runAsync(
`DELETE FROM ${OUTBOX_STORE} WHERE client_id = ?`,
clientId
);

console.log("[OUTBOX] Removed:", clientId);
}

export async function deleteOutboxMessagesForChat(
  chatId: number,
  ownerId: number,
  chatType: "private" | "community"
) {
  const db = await getDB();

  const result = await db.runAsync(
    `DELETE FROM ${OUTBOX_STORE}
     WHERE ownerId = ? AND chat_id = ? AND chat_type = ?`,
    Number(ownerId),
    Number(chatId),
    chatType
  );

  console.log(
    "[OUTBOX] Deleted chat pending messages:",
    {
      chatId,
      ownerId,
      chatType,
      count: result.changes,
    }
  );
}

export async function getOutboxItem(
clientId: string
): Promise<OutboxItem | null> {
const db = await getDB();

const item = await db.getFirstAsync<OutboxItem>(
`SELECT * FROM ${OUTBOX_STORE} WHERE client_id = ?`,
clientId
);

return item ?? null;
}

export async function getOutboxMessages(
ownerId: number
): Promise<OutboxItem[]> {
const db = await getDB();

return db.getAllAsync<OutboxItem>(
`SELECT * FROM ${OUTBOX_STORE} WHERE ownerId = ? ORDER BY created_at ASC`,
Number(ownerId)
);
}

export async function getPendingOutbox(
ownerId: number
): Promise<OutboxItem[]> {
const db = await getDB();

return db.getAllAsync<OutboxItem>(
`SELECT * FROM ${OUTBOX_STORE} WHERE ownerId = ? AND ( status = 'pending' OR status = 'failed' ) AND next_attempt_at <= ? ORDER BY created_at ASC`,
Number(ownerId),
Date.now()
);
}

export async function markOutboxProcessing(
clientId: string
): Promise<OutboxItem | null> {
const db = await getDB();

const item = await getOutboxItem(clientId);

if (!item) return null;

const updated: OutboxItem = {
...item,
status: "processing",
attempts: Number(item.attempts) + 1,
processing_at: Date.now(),
last_error: null,
};

await db.runAsync(
`UPDATE ${OUTBOX_STORE} SET status = ?, attempts = ?, processing_at = ?, last_error = ? WHERE client_id = ?`,
updated.status,
updated.attempts,
updated.processing_at!,
null,
clientId
);

return updated;
}

export async function getNextOutboxMessage(
ownerId: number
): Promise<OutboxItem | null> {
const db = await getDB();

const item = await db.getFirstAsync<OutboxItem>(
`SELECT * FROM ${OUTBOX_STORE} WHERE ownerId = ? AND ( status = 'pending' OR status = 'failed' ) AND next_attempt_at <= ? ORDER BY created_at ASC LIMIT 1`,
Number(ownerId),
Date.now()
);

return item ?? null;
}

export async function markOutboxPending(
clientId: string,
error?: unknown,
delay = 0
): Promise<OutboxItem | null> {
const db = await getDB();

const item = await getOutboxItem(clientId);

if (!item) return null;

const lastError =
error instanceof Error
? error.message
: String(error ?? "");

const nextAttemptAt = Date.now() + delay;

await db.runAsync(
`UPDATE ${OUTBOX_STORE} SET status = ?, next_attempt_at = ?, last_error = ?, processing_at = NULL WHERE client_id = ?`,
"pending",
nextAttemptAt,
lastError,
clientId
);

return {
...item,
status: "pending",
next_attempt_at: nextAttemptAt,
last_error: lastError,
processing_at: null,
};
}

export async function markOutboxFailed(
clientId: string,
error?: unknown
): Promise<OutboxItem | null> {
const db = await getDB();

const item = await getOutboxItem(clientId);

if (!item) return null;

const lastError =
error instanceof Error
? error.message
: String(error ?? "");

await db.runAsync(
`UPDATE ${OUTBOX_STORE} SET status = ?, last_error = ?, processing_at = NULL WHERE client_id = ?`,
"failed",
lastError,
clientId
);

  return {
    ...item,
    status: "failed",
    last_error: lastError,
    processing_at: null,
  };
}