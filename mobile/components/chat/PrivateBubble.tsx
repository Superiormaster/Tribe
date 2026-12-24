import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import { GestureDetector } from "react-native-gesture-handler";

import MediaGrid from "@/components/chat/MediaGridBubble";
import { getMessageKey } from "@/utils/chat/messageMerger";
import useMediaPreview from "@/utils/chat/useMediaPreview";
import useBubbleGestures from "@/utils/chat/useBubbleGestures";

import ReplyPreview from "@/components/Com-Pri-Chat/ReplyPreview";
import MessageFooter from "@/components/Com-Pri-Chat/MessageFooter";
import ReactionPicker from "@/components/Com-Pri-Chat/ReactionPicker";
import ReplyIcon from "@/components/Com-Pri-Chat/ReplyIcon";
import FileAttachment from "@/components/Com-Pri-Chat/FileAttachment";
import ForwardButton from "@/components/Com-Pri-Chat/ForwardButton";
import MediaContainer from "@/components/Com-Pri-Chat/MediaContainer";
import ProgressiveImage from "@/components/chat/ProgressiveImage";
import AudioBubble from "@/components/chat/AudioBubble";

import {
  Play,
  Video,
} from "lucide-react-native";

type MediaItem = {
  url: string | null;
  thumbnail?: string;
  mediaType?:
    | "image"
    | "video"
    | "gif"
    | "sticker"
    | "audio";
  duration?: number;
  blob?: any;
};

function getOriginalMessageId(reply: any): number | null {
  if (!reply) return null;

  const candidates = [
    reply.server_id,
    reply.id,
    reply.message_id,
    reply.original_message_id,
  ];

  for (const candidate of candidates) {
    const id = Number(candidate);

    if (
      Number.isSafeInteger(id) &&
      id > 0
    ) {
      return id;
    }
  }

  return null;
}

export default function PrivateBubble({
  msg,
  isCurrentUser,
  sameUser,
  resendPendingMessage,
  retryFailedMessage,
  resendMedia,
  priority = false,

  selectedMessages,
  toggleSelectMessage,
  clearSelection,

  previewState,
  setPreviewState,
  onReaction,
  onOpenDrawer,
  replyingTo,
  setReplyingTo,
  onForward,

  activeReaction,
  closeReactionPicker,
  setActiveReaction,

  jumpToMessage,
  highlightedMessageId,
}: any) {
  const messageKey = getMessageKey(msg);

  if (!messageKey) {
    return null;
  }

  const id = String(messageKey);

  const highlightedId = String(
    highlightedMessageId ?? ""
  );

  const isHighlighted =
    highlightedId !== "" &&
    (
      highlightedId === String(msg.id) ||
      highlightedId === String(msg.server_id)
    );

  const isSelected =
    selectedMessages?.has?.(id) ?? false;

  const bubbleRef = useRef<View | null>(null);

  const [videoFailed, setVideoFailed] =
    useState(false);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${mins}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const isVisualMedia = [
    "image",
    "video",
    "gif",
    "sticker",
    "gallery",
  ].includes(msg.media_type);

  const canOpenMediaPreview =
    selectedMessages?.size === 0 &&
    ["image", "video", "gallery"].includes(
      msg.media_type
    );

  const {
    mediaItems,
    mediaSrc,
    files,
    canPreview,
    openPreview,
  } = useMediaPreview({
    msg,
    isCurrentUser,
    setPreviewState,
    setReplyingTo,
  });

  const firstMedia = mediaItems?.[0];

  const handleMediaPreview = (
    previewIndex = 0
  ) => {
    if (selectedMessages?.size > 0) return;
    if (!canPreview) return;

    openPreview(previewIndex);
  };

  const isMediaMessage = !!(
    msg.media_type ||
    msg.media_url?.length ||
    msg.media_assets?.length ||
    msg.external_media_urls?.length
  );

  const showReactions =
    activeReaction === id;

  const reactionMessageId =
    msg.server_id != null
      ? String(msg.server_id)
      : msg.id != null
        ? String(msg.id)
        : null;

  const replyMessage = msg.reply_to ?? null;

  const hasValidReply = Boolean(replyMessage);

  const {
    dragX,
    dragging,
    gesture,
    TRIGGER,
    canReply,
  } = useBubbleGestures({
    id,
    msg,
    isCurrentUser,
    isMediaMessage,
    selectedMessages,
    toggleSelectMessage,
    setReplyingTo,
    setActiveReaction,
    openPreview: canOpenMediaPreview
      ? () => handleMediaPreview(0)
      : () => {},
  });

  useEffect(() => {
    setVideoFailed(false);
  }, [msg.id, msg.media_url]);

  const stickerSize =
    msg.reply_to
      ? "max-w-[110px] max-h-[110px]"
      : "max-w-[150px] max-h-[150px]";

  const gifSize =
    msg.reply_to
      ? "max-w-[130px]"
      : "max-w-[180px]";

  // ====================================
  // REPLY JUMP
  // ====================================

  const handleReplyJump = () => {
    const originalId = getOriginalMessageId(
      msg.reply_to
    );

    if (!originalId) {
      console.warn(
        "[REPLY JUMP] Original message has no valid server ID",
        msg.reply_to
      );

      return;
    }

    console.log(
      "[REPLY JUMP] Requesting original message:",
      originalId
    );

    jumpToMessage?.(originalId);
  };

  // ====================================
  // MEDIA RENDERING
  // ====================================

  const renderMedia = () => {
    switch (msg.media_type) {
      case "image": {
        const item = mediaItems?.[0];

        const imageSrc = item?.url || null;

        const localPreview =
          msg.files?.[0]?.preview ||
          msg.files?.[0]?.uri ||
          null;

        const imageThumb =
          item?.thumbnail ||
          imageSrc ||
          localPreview ||
          null;

        if (!imageSrc && !localPreview) {
          return null;
        }

        return (
          <Pressable
            onPress={() => handleMediaPreview(0)}
          >
            <ProgressiveImage
              src={imageSrc || localPreview}
              thumb={imageThumb}
              priority={priority}
              className="aspect-[4/5] h-full w-full"
            />
          </Pressable>
        );
      }

      case "video": {
        const video = mediaItems?.[0];

        const videoSrc =
          typeof video?.url === "string"
            ? video.url
            : null;

        const thumbnail =
          typeof video?.thumbnail === "string"
            ? video.thumbnail
            : null;

        const duration = Number(
          video?.duration || 0
        );

        const localVideo =
          msg.files?.[0]?.preview ||
          msg.files?.[0]?.uri ||
          null;

        const uploaded = [
          "sent",
          "delivered",
          "seen",
        ].includes(msg.status);

        const source = uploaded
          ? videoSrc
          : localVideo || videoSrc;

        if (!source) {
          return (
            <View className="aspect-[4/5] w-full items-center justify-center bg-black">
              <Play size={32} color="#fff" />
            </View>
          );
        }

        return (
          <Pressable
            onPress={() => handleMediaPreview(0)}
            className="relative aspect-[4/5] w-full overflow-hidden bg-black"
          >
            {uploaded && thumbnail && !videoFailed ? (
              <ProgressiveImage
                priority={priority}
                src={thumbnail}
                thumb={thumbnail}
                className="absolute inset-0 h-full w-full"
              />
            ) : (
              <Image
                source={{
                  uri: thumbnail || source,
                }}
                resizeMode="cover"
                className="absolute inset-0 h-full w-full"
                onError={() => setVideoFailed(true)}
              />
            )}

            <View
              pointerEvents="none"
              className="absolute inset-0 items-center justify-center"
            >
              <View className="h-16 w-16 items-center justify-center rounded-full bg-black/50">
                <Play
                  size={32}
                  color="#fff"
                  fill="#fff"
                />
              </View>
            </View>

            <View
              pointerEvents="none"
              className="absolute bottom-3 left-3 flex-row items-center gap-1 rounded-full bg-black/60 px-2 py-1"
            >
              <Video size={14} color="#fff" />

              <Text className="text-xs text-white">
                {formatDuration(duration)}
              </Text>
            </View>
          </Pressable>
        );
      }

      case "file": {
        const file =
          msg.files?.[0] ||
          files?.[0] ||
          {};

        return <FileAttachment file={file} />;
      }

      case "gallery": {
        const galleryItems = mediaItems.filter(
          (item) =>
            typeof item.url === "string" &&
            item.url.length > 0
        );

        return (
          <MediaGrid
            items={galleryItems.map((item) => ({
              url: item.url!,
              thumb: item.thumbnail ?? item.url!,
              mediaType:
                item.mediaType === "video" ||
                item.mediaType === "audio"
                  ? item.mediaType
                  : "image",
              duration: item.duration,
            }))}
            onOpen={handleMediaPreview}
          />
        );
      }

      case "gif": {
        const item = mediaItems?.[0];

        if (!item?.url) return null;

        return (
          <Pressable
            onPress={() => handleMediaPreview(0)}
          >
            <ProgressiveImage
              priority={priority}
              src={item.url}
              thumb={item.thumbnail || item.url}
              className={`max-w-[180px] ${gifSize} max-h-[180px] rounded-xl`}
            />
          </Pressable>
        );
      }

      case "sticker": {
        const item = mediaItems?.[0];

        if (!item?.url) return null;

        return (
          <Pressable
            onPress={() => handleMediaPreview(0)}
          >
            <ProgressiveImage
              priority={priority}
              src={item.url}
              thumb={item.thumbnail || item.url}
              className={`max-w-[140px] ${stickerSize} max-h-[140px] rounded-xl`}
            />
          </Pressable>
        );
      }

      default:
        return null;
    }
  };

  // ====================================
  // FORWARD
  // ====================================

  const isDeleted = Boolean(
    msg.is_deleted || msg.deleted_at
  );
  
  const canForward =
    !isDeleted &&
    isVisualMedia &&
    [
      "sent",
      "delivered",
      "seen",
    ].includes(msg.status);

  const handleForwardClick = () => {
    setActiveReaction(null);
    onForward?.([msg]);
  };

  const bubbleTranslate =
    isCurrentUser ? -dragX : dragX;

  // ====================================
  // RENDER
  // ====================================

  return (
    <View
      className={`
        relative
        z-20
        flex-row
        px-2
        py-[2px]
        ${isCurrentUser ? "justify-end" : "justify-start"}
        ${isSelected ? "bg-indigo-900/30" : ""}
      `}
    >
      {showReactions &&
        canReply &&
        reactionMessageId && (
          <View
            pointerEvents="box-none"
            className="absolute bottom-full left-2 right-2 z-50 mb-2"
          >
            <ReactionPicker
              visible={showReactions}
              top={0}
              left={0}
              messageId={reactionMessageId}
              onReact={onReaction}
              onClose={() => {
                setActiveReaction(null);
                closeReactionPicker();
                clearSelection();
              }}
              onClearSelection={clearSelection}
              isCurrentUser={isCurrentUser}
              onOpenEmojiDrawer={() => {
                clearSelection?.();
                closeReactionPicker?.();

                onOpenDrawer?.(
                  "emoji",
                  reactionMessageId
                );
              }}
            />
          </View>
        )}

      <GestureDetector gesture={gesture}>
        <View
          ref={bubbleRef}
          className={`
            relative
            min-w-[80px]
            max-w-[78%]
            rounded-2xl
            px-3
            py-2
            shadow-sm
            ${
              isHighlighted
                ? "border-2 border-cyan-400 bg-cyan-100 dark:border-cyan-300 dark:bg-cyan-900/70"
                : ["sticker", "gif"].includes(msg.media_type)
                  ? "bg-transparent p-0 shadow-none"
                  : isCurrentUser
                    ? "rounded-br-md bg-gray-100 dark:bg-indigo-900"
                    : "rounded-bl-md bg-gray-400 dark:bg-indigo-500/5"
            }
          `}
          style={{
            transform: [
              {
                translateX: bubbleTranslate,
              },
            ],
          }}
        >
          {canForward && (
            <View
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
            >
              <ForwardButton
                isCurrentUser={isCurrentUser}
                onClick={handleForwardClick}
              />
            </View>
          )}

          {dragging && dragX > 8 && canReply && (
            <ReplyIcon
              dragging={dragging}
              dragX={dragX}
              trigger={TRIGGER}
              isCurrentUser={isCurrentUser}
            />
          )}

          {Boolean(msg.is_deleted || msg.deleted_at) ? (
            <Text className="text-xs italic text-gray-900 dark:text-gray-400">
              {msg.deleted_by_admin
                ? "This message was deleted by an admin"
                : "This message was deleted"}
            </Text>
          ) : (
            <>
              {hasValidReply && (
                <View className="self-start w-full">
                  <ReplyPreview
                    reply={msg.reply_to}
                    isCurrentUser={isCurrentUser}
                    onClick={handleReplyJump}
                  />
                </View>
              )}

              {isVisualMedia && (
                <MediaContainer
                  status={msg.status}
                  progress={msg.upload_progress}
                  onRetry={() => resendMedia?.(msg)}
                  fixedAspect={
                    !["gif", "sticker"].includes(msg.media_type)
                  }
                  msg={msg}
                >
                  {renderMedia()}
                </MediaContainer>
              )}

              {/* DOCUMENT ATTACHMENTS */}
              {msg.media_type === "file" && (
                <View className="mt-1">
                  {(() => {
                    const documents = Array.isArray(msg.documents)
                      ? msg.documents
                      : [];
              
                    const localFiles = Array.isArray(msg.files)
                      ? msg.files
                      : Array.isArray(files)
                        ? files
                        : [];
              
                    const attachments =
                      documents.length > 0
                        ? documents
                        : localFiles;
              
                    console.log("[PRIVATE DOCUMENT RENDER]", {
                      messageId: msg.id,
                      documentCount: documents.length,
                      localFileCount: localFiles.length,
                      attachmentCount: attachments.length,
                      documents,
                    });
              
                    return attachments.map(
                      (file: any, index: number) => (
                        <FileAttachment
                          key={`document-${file.document_id || file.id || file.name || index}`}
                          isMe={isCurrentUser}
                          file={file}
                        />
                      )
                    );
                  })()}
                </View>
              )}

              {msg.media_type === "audio" && mediaSrc && (
                <AudioBubble
                  url={mediaSrc}
                  waveform={msg.waveform}
                  duration={
                    firstMedia?.duration ??
                    msg.duration?.[0] ??
                    undefined
                  }
                  isMe={isCurrentUser}
                  status={msg.status}
                  onRetry={() => resendMedia?.(msg)}
                />
              )}

              {msg.encrypted_text && (
                <Text className="text-sm text-gray-700 dark:text-white">
                  {msg.encrypted_text}
                </Text>
              )}
            </>
          )}

          <MessageFooter
            msg={msg}
            isCurrentUser={isCurrentUser}
            isMediaMessage={isMediaMessage}
            retryFailedMessage={retryFailedMessage}
            resendPendingMessage={resendPendingMessage}
          />

          {msg.reactions?.length > 0 && (
            <View
              className={`
                mt-2
                flex-row
                flex-wrap
                gap-1
                ${isCurrentUser ? "justify-end" : "justify-start"}
              `}
            >
              {msg.reactions.map((reaction: any) => (
                <Pressable
                  key={reaction.emoji}
                  onPress={() =>
                    onReaction?.(
                      msg.server_id ?? msg.id,
                      reaction.emoji
                    )
                  }
                  className={`
                    rounded-full
                    px-2
                    py-[3px]
                    ${isCurrentUser
                      ? "bg-gray-300 dark:bg-indigo-800"
                      : "bg-gray-300 dark:bg-indigo-500/5"
                    }
                  `}
                >
                  <Text className="text-xs text-white">
                    {reaction.emoji}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </GestureDetector>
    </View>
  );
}