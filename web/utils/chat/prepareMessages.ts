import type { Message } from "@/utils/chat/messageContract";

import { restoreFiles } from "@/utils/chat/restoreFiles";
import { isRenderableMessage } from "@/utils/chat/isRenderableMessage";
import { sortMessages } from "@/utils/chat/messageMerger";

export function prepareMessages(
  messages: Message[],
  currentUserId: number
): Message[] {
  if (!Array.isArray(messages)) {
    return [];
  }

  const prepared = messages
    .filter(Boolean)
    .map((message): Message => ({
      ...message,

      // Restore locally uploaded files.
      files: restoreFiles(
        Array.isArray(message.files)
          ? message.files
          : []
      ),

      // Preserve server-uploaded Django documents.
      documents: Array.isArray(
        (message as any).documents
      )
        ? (message as any).documents
        : [],
    }))
    .filter(isRenderableMessage);

  return sortMessages(
    prepared,
    currentUserId
  );
}