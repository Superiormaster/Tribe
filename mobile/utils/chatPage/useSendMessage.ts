import { useCallback } from "react";

type UploadFile = {
  uri: string;
  name?: string;
  type: string;
  size?: number;
  preview?: string;
  thumbnail?: string;
  duration?: number;
  mimeType?: string;
  format?: string;
};

interface UseSendMessageProps {
  chatIdNum: number | null;
  input: string;
  files: UploadFile[];
  caption: string;
  replyingTo: any;

  sendMessage: (payload: {
    encrypted_text: string;
    mention_user_ids?: number[];
    mention_all?: boolean;
  }) => Promise<void>;

  handleSendMedia: (payload: any) => Promise<void>;
  handleSendExternalMedia: (payload: any) => Promise<void>;

  setSelectedFiles: React.Dispatch<
    React.SetStateAction<UploadFile[]>
  >;

  setReplyingTo: React.Dispatch<
    React.SetStateAction<any>
  >;
}

export function useSendMessage({
  chatIdNum,
  input,
  files,
  caption,
  replyingTo,
  sendMessage,
  handleSendMedia,
  handleSendExternalMedia,
  setSelectedFiles,
  setReplyingTo,
}: UseSendMessageProps) {
  const handleSendMessage = useCallback(
    async (payload?: any) => {
      if (!chatIdNum) return;

      const text =
        payload?.encrypted_text ?? input;

      const mediaCaption =
        payload?.caption ?? caption;

      // Use the exact files selected in ChatInput.
      const mediaFiles: UploadFile[] =
        Array.isArray(payload?.files)
          ? payload.files
          : files;

      const mentionUserIds =
        Array.isArray(payload?.mention_user_ids)
          ? payload.mention_user_ids
          : [];

      const mentionAll =
        payload?.mention_all === true;

      // GIF / STICKER
      if (
        payload?.media_type === "gif" ||
        payload?.media_type === "sticker"
      ) {
        await handleSendExternalMedia({
          ...payload,
          mention_user_ids: mentionUserIds,
          mention_all: mentionAll,
        });

        return;
      }

      // LOCAL MEDIA
      if (mediaFiles.length > 0) {
        await handleSendMedia({
          message: {
            chat: chatIdNum,
            files: mediaFiles,
            caption: mediaCaption,
            encrypted_text: mediaCaption,
            media_source: "upload",
            reply_to: replyingTo,
            mention_user_ids: mentionUserIds,
            mention_all: mentionAll,
          },
        });

        setSelectedFiles([]);
        setReplyingTo(null);

        return;
      }

      // TEXT
      if (text.trim().length > 0) {
        await sendMessage({
          encrypted_text: text,
          mention_user_ids: mentionUserIds,
          mention_all: mentionAll,
        });

        setReplyingTo(null);
      }
    },
    [
      chatIdNum,
      input,
      files,
      caption,
      replyingTo,
      sendMessage,
      handleSendMedia,
      handleSendExternalMedia,
      setSelectedFiles,
      setReplyingTo,
    ]
  );

  return {
    handleSendMessage,
  };
}