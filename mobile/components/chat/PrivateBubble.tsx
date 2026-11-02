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
import MediaGrid from "@/components/chat/MediaGridBubble";
import { Message } from "@/utils/chat/messageContract";
import { formatCount } from "@/utils/formatCount";
import { getMessageKey } from "@/utils/chat/messageMerger";
import useMediaPreview from "@/utils/chat/useMediaPreview";
import useBubbleGestures from "@/utils/chat/useBubbleGestures";
import ReplyPreview from "@/components/Com-Pri-Chat/ReplyPreview";
import MessageFooter from "@/components/Com-Pri-Chat/MessageFooter";
import ReactionPicker from "@/components/Com-Pri-Chat/ReactionPicker";
import ReplyIcon from "@/components/Com-Pri-Chat/ReplyIcon";
import ForwardButton from "@/components/Com-Pri-Chat/ForwardButton";
import MediaContainer from "@/components/Com-Pri-Chat/MediaContainer";
import ProgressiveImage from "@/components/chat/ProgressiveImage";
import {
  Reply,
  Download,
  Play,
  Video,
  Forward,
} from "lucide-react-native";
import AudioBubble from "@/components/chat/AudioBubble";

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
}: any) {
  const messageKey = getMessageKey(msg);

  if (!messageKey) {
    console.warn(
      "[PrivateBubble] Message has no valid key:",
      msg
    );
    return null;
  }

  const id = messageKey;

  const isSelected =
    selectedMessages?.has?.(id) ?? false;

  const inSelectionMode =
    (selectedMessages?.size ?? 0) > 1;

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
    if (selectedMessages?.size > 0) {
      return;
    }

    if (!canPreview) {
      return;
    }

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
    msg.id != null
      ? String(msg.id)
      : null;

  const replyMessage =
    msg.reply_to ?? null;

  const hasValidReply =
    Boolean(replyMessage);

  const {
    dragX,
    dragging,
    bindBubble,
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
      ? () => {
          if (selectedMessages?.size > 0) {
            return;
          }

          handleMediaPreview(0);
        }
      : () => {},
  });

  useEffect(() => {
    if (!showReactions) {
      return;
    }

    // Native does not need getBoundingClientRect/
    // document.body portal positioning.
  }, [showReactions]);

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

  const renderMedia = () => {
    switch (msg.media_type) {
      case "image": {
        const item = mediaItems?.[0];

        const imageSrc =
          item?.url || null;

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
            onPress={() => {
              if (
                selectedMessages?.size > 0
              ) {
                return;
              }

              handleMediaPreview(0);
            }}
            className="select-none"
          >
            <ProgressiveImage
              src={
                imageSrc ||
                localPreview
              }
              thumb={imageThumb}
              priority={priority}
              className="
                aspect-[4/5]
                h-full
                w-full
              "
            />
          </Pressable>
        );
      }

      case "video": {
        const video =
          mediaItems?.[0];

        const videoSrc =
          typeof video?.url === "string"
            ? video.url
            : null;

        const thumbnail =
          typeof video?.thumbnail ===
          "string"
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
            <View className="relative aspect-[4/5] w-full items-center justify-center bg-black">
              <Play
                size={32}
                color="rgba(255,255,255,0.7)"
              />
            </View>
          );
        }

        return (
          <Pressable
            onPress={() => {
              if (
                selectedMessages?.size > 0
              ) {
                return;
              }

              handleMediaPreview(0);
            }}
            className="
              relative
              aspect-[4/5]
              w-full
              overflow-hidden
              bg-black
            "
          >
            {uploaded &&
            thumbnail &&
            !videoFailed ? (
              <ProgressiveImage
                priority={priority}
                src={thumbnail}
                thumb={thumbnail}
                className="
                  absolute
                  inset-0
                  h-full
                  w-full
                "
              />
            ) : (
              <Image
                source={{
                  uri:
                    thumbnail ||
                    source,
                }}
                resizeMode="cover"
                className="
                  absolute
                  inset-0
                  h-full
                  w-full
                  bg-black
                "
                onError={() =>
                  setVideoFailed(true)
                }
              />
            )}

            <View
              pointerEvents="none"
              className="
                absolute
                inset-0
                items-center
                justify-center
              "
            >
              <View
                className="
                  h-16
                  w-16
                  items-center
                  justify-center
                  rounded-full
                  bg-black/50
                "
              >
                <Play
                  size={32}
                  color="#fff"
                  fill="#fff"
                />
              </View>
            </View>

            <View
              pointerEvents="none"
              className="
                absolute
                bottom-3
                left-3
                flex-row
                items-center
                gap-1
                rounded-full
                bg-black/60
                px-2
                py-1
              "
            >
              <Video
                size={14}
                color="#fff"
              />

              <Text className="text-xs text-white">
                {formatDuration(
                  duration
                )}
              </Text>
            </View>
          </Pressable>
        );
      }

      case "gallery": {
        const galleryItems =
          mediaItems.filter(
            (
              item: MediaItem
            ): item is MediaItem & {
              url: string;
            } =>
              typeof item.url ===
                "string" &&
              item.url.length > 0
          );

        return (
          <MediaGrid
            items={galleryItems.map(
              (item) => ({
                url: item.url,
                thumb:
                  typeof item.thumbnail ===
                  "string"
                    ? item.thumbnail
                    : item.url,
                mediaType:
                  item.mediaType,
                duration:
                  item.duration,
              })
            )}
            onOpen={(previewIndex) => {
              if (
                selectedMessages?.size >
                0
              ) {
                return;
              }

              handleMediaPreview(
                previewIndex
              );
            }}
          />
        );
      }

      case "gif": {
        const item =
          mediaItems?.[0];

        if (!item?.url) {
          return null;
        }

        return (
          <Pressable
            onPress={() => {
              if (
                selectedMessages?.size >
                0
              ) {
                return;
              }

              handleMediaPreview(0);
            }}
            className="select-none"
          >
            <ProgressiveImage
              priority={priority}
              src={item.url}
              thumb={
                item.thumbnail ||
                item.url
              }
              className={`
                max-w-[180px]
                ${gifSize}
                max-h-[180px]
                rounded-xl
              `}
            />
          </Pressable>
        );
      }

      case "sticker": {
        const item =
          mediaItems?.[0];

        if (!item?.url) {
          return null;
        }

        return (
          <Pressable
            onPress={() => {
              if (
                selectedMessages?.size >
                0
              ) {
                return;
              }

              handleMediaPreview(0);
            }}
            className="select-none"
          >
            <ProgressiveImage
              priority={priority}
              src={item.url}
              thumb={
                item.thumbnail ||
                item.url
              }
              className={`
                max-w-[140px]
                ${stickerSize}
                max-h-[140px]
                rounded-xl
              `}
            />
          </Pressable>
        );
      }

      default:
        return null;
    }
  };

  const canForward =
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
    isCurrentUser
      ? -dragX
      : dragX;

  return (
    <View
      className={`
        relative
        z-20
        flex-row
        px-2
        py-[2px]
        ${
          isCurrentUser
            ? "justify-end"
            : "justify-start"
        }
        ${
          isSelected
            ? "bg-indigo-900/30"
            : ""
        }
      `}
      {...bindBubble}
    >
      {/* REACTION PICKER */}

      {showReactions &&
        canReply &&
        reactionMessageId && (
          <View
            className="
              absolute
              bottom-full
              left-2
              right-2
              z-50
              mb-2
            "
          >
            <ReactionPicker
              visible={showReactions}
              top={0}
              left={0}
              messageId={
                reactionMessageId
              }
              onReact={onReaction}
              onClose={() => {
                setActiveReaction(null);
                closeReactionPicker();
                clearSelection();
              }}
              onClearSelection={
                clearSelection
              }
              isCurrentUser={
                isCurrentUser
              }
              onOpenEmojiDrawer={() => {
                clearSelection();
                closeReactionPicker();
                onOpenDrawer?.(
                  "emoji"
                );
              }}
            />
          </View>
        )}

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
            [
              "sticker",
              "gif",
            ].includes(
              msg.media_type
            )
              ? "bg-transparent p-0 shadow-none"
              : isCurrentUser
                ? "rounded-br-md bg-gray-200 dark:bg-indigo-900"
                : "rounded-bl-md bg-gray-400 dark:bg-indigo-500/5"
          }
        `}
        style={{
          transform: [
            {
              translateX:
                bubbleTranslate,
            },
          ],
        }}
      >
        {/* FORWARD */}

        {canForward && (
          <View
            onTouchStart={(e) =>
              e.stopPropagation()
            }
            onTouchEnd={(e) =>
              e.stopPropagation()
            }
          >
            <ForwardButton
              isCurrentUser={
                isCurrentUser
              }
              onClick={
                handleForwardClick
              }
            />
          </View>
        )}

        {/* REPLY ICON */}

        {dragging &&
          dragX > 8 &&
          canReply && (
            <ReplyIcon
              dragging={dragging}
              dragX={dragX}
              trigger={TRIGGER}
              isCurrentUser={
                isCurrentUser
              }
            />
          )}

        {/* MESSAGE */}

        {msg.is_deleted ? (
          <Text className="text-xs italic text-gray-900 dark:text-gray-400">
            {msg.deleted_by_admin
              ? "This message was deleted by an admin"
              : "This message was deleted"}
          </Text>
        ) : (
          <>
            {/* REPLY PREVIEW */}

            {hasValidReply && (
              <Pressable
                onPress={() => {
                  const originalId =
                    Number(
                      msg.reply_to?.id
                    );

                  if (!originalId) {
                    return;
                  }

                  jumpToMessage?.(
                    originalId
                  );
                }}
              >
                <ReplyPreview
                  reply={
                    msg.reply_to
                  }
                  isCurrentUser={
                    isCurrentUser
                  }
                  onClick={() => {
                    const originalId =
                      Number(
                        msg.reply_to
                          ?.id
                      );

                    if (!originalId) {
                      return;
                    }

                    jumpToMessage?.(
                      originalId
                    );
                  }}
                />
              </Pressable>
            )}

            {/* MEDIA */}

            {isVisualMedia && (
              <MediaContainer
                status={msg.status}
                progress={
                  msg.upload_progress
                }
                onRetry={() =>
                  resendMedia?.(msg)
                }
                fixedAspect={
                  msg.media_type !==
                    "gif" &&
                  msg.media_type !==
                    "sticker"
                }
                msg={msg}
              >
                {renderMedia()}
              </MediaContainer>
            )}

            {/* AUDIO */}

            {msg.media_type ===
              "audio" &&
              mediaSrc && (
                <View>
                  <AudioBubble
                    url={mediaSrc}
                    waveform={
                      msg.waveform
                    }
                    duration={
                      firstMedia?.duration ??
                      msg.duration?.[0] ??
                      undefined
                    }
                    isMe={
                      isCurrentUser
                    }
                    status={
                      msg.status
                    }
                    onRetry={() =>
                      resendMedia?.(
                        msg
                      )
                    }
                  />
                </View>
              )}

            {/* TEXT */}

            {msg.encrypted_text && (
              <Text className="text-sm text-gray-700 dark:text-white">
                {msg.encrypted_text}
              </Text>
            )}
          </>
        )}

        {/* FOOTER */}

        <MessageFooter
          msg={msg}
          isCurrentUser={
            isCurrentUser
          }
          isMediaMessage={
            isMediaMessage
          }
          retryFailedMessage={
            retryFailedMessage
          }
          resendPendingMessage={
            resendPendingMessage
          }
        />

        {/* REACTION SUMMARY */}

        {msg.reactions?.length >
          0 && (
          <View
            className={`
              mt-2
              flex-row
              flex-wrap
              gap-1
              ${
                isCurrentUser
                  ? "justify-end"
                  : "justify-start"
              }
            `}
          >
            {msg.reactions.map(
              (reaction: any) => (
                <Pressable
                  key={
                    reaction.emoji
                  }
                  onPress={() =>
                    onReaction?.(
                      msg.server_id ??
                        msg.id,
                      reaction.emoji
                    )
                  }
                  className={`
                    rounded-full
                    px-2
                    py-[3px]
                    ${
                      isCurrentUser
                        ? "bg-gray-300 dark:bg-indigo-800"
                        : "bg-gray-300 dark:bg-indigo-500/5"
                    }
                  `}
                >
                  <Text className="text-xs text-white">
                    {
                      reaction.emoji
                    }
                  </Text>
                </Pressable>
              )
            )}
          </View>
        )}
      </View>
    </View>
  );
}