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
import {
  useVideoPlayer,
  VideoView,
} from "expo-video";
import { GestureDetector } from "react-native-gesture-handler";

import MediaGrid from "@/components/chat/MediaGridBubble";
import FileAttachment from "@/components/Com-Pri-Chat/FileAttachment";
import { Message } from "@/utils/chat/messageContract";
import { getMessageKey } from "@/utils/chat/messageMerger";
import { formatCount } from "@/utils/formatCount";
import useMediaPreview from "@/utils/chat/useMediaPreview";
import useBubbleGestures from "@/utils/chat/useBubbleGestures";
import ReplyPreview from "@/components/Com-Pri-Chat/ReplyPreview";
import MessageFooter from "@/components/Com-Pri-Chat/MessageFooter";
import ReactionPicker from "@/components/Com-Pri-Chat/ReactionPicker";
import ForwardButton from "@/components/Com-Pri-Chat/ForwardButton";
import MediaContainer from "@/components/Com-Pri-Chat/MediaContainer";
import ReplyIcon from "@/components/Com-Pri-Chat/ReplyIcon";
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
  duration?: number;
  blob?: Blob;
};

type ReactionUser = {
  id: number;
  username: string;
};

type Reaction = {
  emoji: string;
  count: number;
  users: ReactionUser[];
};

export default function CommunityBubbles({
  msg,
  isCurrentUser,
  currentUserId,
  sameUser,
  resendPendingMessage,
  retryFailedMessage,
  resendMedia,
  closeReactionPicker,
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
  setActiveReaction,
  jumpToMessage,
  highlightedMessageId,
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
  const isHighlighted =
    highlightedMessageId != null &&
    String(highlightedMessageId) === String(msg.id);
  const isSelected = selectedMessages.has(id);
  const inSelectionMode = selectedMessages.size > 1;

  const bubbleRef = useRef<View>(null);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${mins}:${secs.toString().padStart(2, "0")}`;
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

  const reactionMessageId =
    msg.id != null
      ? String(msg.id)
      : null;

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

  const firstMedia = mediaItems[0];

  const handleMediaPreview = (index = 0) => {
    if (selectedMessages?.size > 0) {
      return;
    }

    const item = mediaItems[index];

    if (
      !item ||
      typeof item.url !== "string" ||
      !item.url.trim()
    ) {
      console.warn(
        "[MEDIA PREVIEW] Invalid media item",
        {
          messageId: msg.id,
          index,
          mediaItems,
        }
      );

      return;
    }

    openPreview(index);
  };

  const imageSrc =
    firstMedia?.url || null;

  const imageThumb =
    firstMedia?.thumbnail ||
    imageSrc ||
    null;

  const videoSrc =
    firstMedia?.url || null;

  const videoThumb =
    firstMedia?.thumbnail ||
    videoSrc ||
    null;

  const videoDuration =
    firstMedia?.duration || 0;

  const isMediaMessage =
    !!(
      msg.media_type ||
      msg.media_url?.length ||
      msg.media_assets?.length ||
      msg.external_media_urls?.length
    );

  const showReactions =
    activeReaction === id;

  const userReactionEmojis =
    useMemo(() => {
      const userId = Number(currentUserId);

      return new Set(
        (msg.reactions || [])
          .filter((reaction: Reaction) =>
            Array.isArray(reaction.users) &&
            reaction.users.some(
              (user) =>
                Number(user.id) === userId
            )
          )
          .map(
            (reaction: Reaction) =>
              reaction.emoji
          )
      );
    }, [
      msg.reactions,
      currentUserId,
    ]);

  const replyMessage =
    msg.reply_to ?? null;

  const hasValidReply =
    Boolean(replyMessage);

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
      ? () => {
          if (selectedMessages?.size > 0) {
            return;
          }

          handleMediaPreview(0);
        }
      : () => {},
  });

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
        const item = mediaItems[0];

        const imageSrc =
          item?.url || null;

        const localPreview =
          msg.files?.[0]?.preview;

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
              if (selectedMessages?.size > 0) {
                return;
              }

              handleMediaPreview(0);
            }}
            className="w-full overflow-hidden"
          >
            <ProgressiveImage
              src={
                imageSrc ||
                localPreview
              }
              thumb={imageThumb}
              priority={priority}
              className="aspect-[4/5] h-full w-full"
            />
          </Pressable>
        );
      }

      case "video": {
        const video = mediaItems[0];

        const videoSrc =
          typeof video?.url === "string"
            ? video.url
            : null;

        const thumbnail =
          typeof video?.thumbnail === "string" &&
          video.thumbnail.length > 0
            ? video.thumbnail
            : null;

        const duration =
          Number(video?.duration || 0);

        const localVideo =
          msg.files?.[0]?.preview || null;

        const actualVideoSrc =
          localVideo || videoSrc;

        if (!actualVideoSrc) {
          return (
            <View className="aspect-[4/5] w-full items-center justify-center bg-black" />
          );
        }

        const uploaded = [
          "sent",
          "delivered",
          "seen",
        ].includes(msg.status);

        return (
          <VideoBubble
            videoSrc={actualVideoSrc}
            thumbnail={thumbnail}
            uploaded={uploaded}
            duration={duration}
            priority={priority}
            onPress={() => {
              if (selectedMessages?.size > 0) {
                return;
              }

              handleMediaPreview(0);
            }}
          />
        );
      }

      case "gallery": {
        const galleryItems =
          mediaItems.filter(
            (
              item
            ): item is typeof item & {
              url: string;
            } =>
              typeof item.url === "string" &&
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
                mediaType: item.mediaType,
                duration: item.duration,
              })
            )}
            onOpen={(index) => {
              if (
                selectedMessages?.size > 0
              ) {
                return;
              }

              handleMediaPreview(index);
            }}
          />
        );
      }

      case "gif": {
        const item =
          mediaItems[0];

        if (!item?.url) {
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
            className="max-w-[180px]"
          >
            <ProgressiveImage
              priority={priority}
              src={item.url}
              thumb={
                item.thumbnail ||
                item.url
              }
              className={`max-h-[180px] max-w-[180px] rounded-xl ${gifSize}`}
            />
          </Pressable>
        );
      }

      case "sticker": {
        const item =
          mediaItems[0];

        if (!item?.url) {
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
            className="max-w-[150px]"
          >
            <ProgressiveImage
              priority={priority}
              src={item.url}
              thumb={
                item.thumbnail ||
                item.url
              }
              className={`max-h-[150px] max-w-[150px] rounded-xl ${stickerSize}`}
            />
          </Pressable>
        );
      }

      default:
        return null;
    }
  };

  const reactionSummary =
    useMemo<[string, number][]>(() => {
      return (msg.reactions || [])
        .map(
          (
            reaction: Reaction
          ): [string, number] => [
            reaction.emoji,
            Number(
              reaction.count || 0
            ),
          ]
        )
        .filter(
          (
            item: [string, number]
          ) => item[1] > 0
        )
        .sort(
          (
            a: [string, number],
            b: [string, number]
          ) => b[1] - a[1]
        );
    }, [msg.reactions]);

  const visibleReactionSummary =
    reactionSummary.slice(0, 4);

  const hiddenReactionTypes =
    Math.max(
      0,
      reactionSummary.length -
        visibleReactionSummary.length
    );

  const renderMessageText = () => {
    const text =
      msg.encrypted_text || "";

    if (!text) return null;

    const mentions =
      msg.mentions || [];

    const mentionUsernames =
      new Set(
        mentions
          .map((mention: any) => {
            if (mention?.username) {
              return mention.username;
            }

            if (
              mention?.user?.username
            ) {
              return mention.user.username;
            }

            return null;
          })
          .filter(Boolean)
      );

    const parts = text.split(
      /(@[a-zA-Z0-9_]+)\b/g
    );

    return (
      <Text className="text-sm text-gray-700 dark:text-white">
        {parts.map(
          (
            part: string,
            index: number
          ) => {
            if (
              !part.startsWith("@")
            ) {
              return (
                <Text key={index}>
                  {part}
                </Text>
              );
            }

            const value =
              part.slice(1);

            if (
              msg.mention_all &&
              value.toLowerCase() ===
                "all"
            ) {
              return (
                <Text
                  key={index}
                  className="font-semibold text-indigo-600 dark:text-indigo-400"
                >
                  {part}
                </Text>
              );
            }

            if (
              mentionUsernames.has(
                value
              )
            ) {
              return (
                <Text
                  key={index}
                  className="font-semibold text-indigo-600 dark:text-indigo-400"
                >
                  {part}
                </Text>
              );
            }

            return (
              <Text key={index}>
                {part}
              </Text>
            );
          }
        )}
      </Text>
    );
  };

  const showSenderName =
    !isCurrentUser && !sameUser;

  const canForward =
    isVisualMedia &&
    [
      "sent",
      "delivered",
      "seen",
    ].includes(msg.status);

  const handleForwardClick =
    () => {
      setActiveReaction(null);
      onForward?.([msg]);
    };

  return (
    <View
      className={`relative z-20 flex-row px-2 py-[2px] ${
        isCurrentUser
          ? "justify-end"
          : "justify-start"
      } ${
        isSelected
          ? "bg-indigo-900/30"
          : ""
      }`}
    >
      {/* REACTION PICKER */}

      {showReactions &&
        canReply &&
        reactionMessageId && (
          <View
            pointerEvents="box-none"
            className="
              absolute
              bottom-full
              left-2
              right-2
              z-[9999]
              mb-2
            "
          >
            <ReactionPicker
              visible={showReactions}
              top={0}
              left={0}
              messageId={reactionMessageId}
              onReact={onReaction}
              isCurrentUser={isCurrentUser}
              onClose={() => {
                setActiveReaction(null);
                closeReactionPicker?.();
                clearSelection?.();
              }}
              onClearSelection={clearSelection}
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

      {/* AVATAR */}

      {!isCurrentUser && (
        <View className="mr-2 w-8 shrink-0">
          {showSenderName ? (
            <View className="mt-1 h-8 w-8 overflow-hidden rounded-full border border-gray-400 dark:border-indigo-500/5">
              {msg.sender_avatar ? (
                <Image
                  source={{
                    uri: msg.sender_avatar,
                  }}
                  accessibilityLabel={
                    msg.sender_username ||
                    msg.sender_name ||
                    "User"
                  }
                  resizeMode="cover"
                  className="h-8 w-8"
                />
              ) : (
                <View className="h-8 w-8 items-center justify-center rounded-full bg-gray-300 dark:bg-gray-700">
                  <Text className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                    {(
                      msg.sender_username ||
                      msg.sender_name ||
                      "?"
                    )
                      .charAt(0)
                      .toUpperCase()}
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <View className="h-8 w-8" />
          )}
        </View>
      )}

      {/* BUBBLE */}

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
                ? "border-2 border-cyan-400 bg-cyan-100 dark:border-cyan-400 dark:bg-cyan-900/60"
                : [
                    "sticker",
                    "gif",
                  ].includes(msg.media_type)
                    ? "bg-transparent p-0 shadow-none"
                    : isCurrentUser
                    ? "rounded-2xl rounded-br-md bg-gray-100 text-white dark:bg-indigo-900"
                    : "rounded-bl-md rounded-br-2xl rounded-tl-[10px] rounded-tr-2xl bg-gray-400 text-white dark:bg-indigo-500/5"
          }`}
          style={{
            transform: [
              {
                translateX: isCurrentUser
                  ? -dragX
                  : dragX,
              },
            ],
          }}
        >
          {/* SENDER */}
  
          {showSenderName && (
            <Text className="mb-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              {msg.sender_username ||
                msg.sender_name ||
                msg.sender?.username ||
                "Unknown"}
            </Text>
          )}
  
          {/* FORWARD */}
  
          {canForward && (
            <Pressable
              onPress={handleForwardClick}
              className={`absolute top-1/2 z-20 ${
                isCurrentUser
                  ? "-left-10"
                  : "-right-10"
              }`}
              hitSlop={8}
            >
              <Forward
                size={18}
                color="#6b7280"
              />
            </Pressable>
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
  
          {/* MESSAGE CONTENT */}
  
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
                <View className="self-start w-full">
                  <ReplyPreview
                    reply={msg.reply_to}
                    isCurrentUser={
                      isCurrentUser
                    }
                    onClick={() => {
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
                  />
                </View>
              )}
  
              {/* VISUAL MEDIA */}
              {isVisualMedia && (
                <MediaContainer
                  status={msg.status}
                  progress={msg.upload_progress}
                  onRetry={() => resendMedia?.(msg)}
                  fixedAspect={
                    msg.media_type !== "gif" &&
                    msg.media_type !== "sticker"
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
              
                    console.log("[COMMUNITY DOCUMENT RENDER]", {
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
                      status={msg.status}
                      onRetry={() =>
                        resendMedia?.(
                          msg
                        )
                      }
                    />
                  </View>
                )}
  
              {/* TEXT */}
  
              {!!msg.encrypted_text && (
                <View className="overflow-hidden">
                  {renderMessageText()}
                </View>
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
  
          {reactionSummary.length >
            0 && (
            <View
              className={`mt-2 flex-row flex-wrap gap-2 ${
                isCurrentUser
                  ? "justify-end"
                  : "justify-start"
              }`}
            >
              {visibleReactionSummary.map(
                ([emoji, count]) => {
                  const isMine =
                    userReactionEmojis.has(
                      emoji
                    );
  
                  return (
                    <Pressable
                      key={emoji}
                      onPress={() => {
                        if (
                          !reactionMessageId
                        ) {
                          return;
                        }
  
                        onReaction?.(
                          reactionMessageId,
                          emoji
                        );
                      }}
                      className={`flex-row items-center gap-1 rounded-full px-2.5 py-1 ${
                        isMine
                          ? "bg-gray-300 dark:bg-indigo-800"
                          : "bg-gray-300 dark:bg-indigo-500/10"
                      }`}
                    >
                      <Text className="text-xs text-gray-800 dark:text-white">
                        {emoji}
                      </Text>
  
                      {count > 1 && (
                        <Text className="text-[11px] font-medium text-gray-600 opacity-90 dark:text-white">
                          {formatCount(
                            count
                          )}
                        </Text>
                      )}
                    </Pressable>
                  );
                }
              )}
  
              {hiddenReactionTypes >
                0 && (
                <Pressable
                  className={`rounded-full px-2.5 py-1 ${
                    isCurrentUser
                      ? "bg-gray-300 dark:bg-indigo-800"
                      : "bg-gray-300 dark:bg-indigo-500/10"
                  }`}
                >
                  <Text className="text-xs text-gray-800 dark:text-white">
                    +
                    {
                      hiddenReactionTypes
                    }
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </GestureDetector>
    </View>
  );
}

function VideoBubble({
  videoSrc,
  thumbnail,
  uploaded,
  duration,
  priority,
  onPress,
}: {
  videoSrc: string;
  thumbnail: string | null;
  uploaded: boolean;
  duration: number;
  priority?: boolean;
  onPress: () => void;
}) {
  const [thumbnailFailed, setThumbnailFailed] =
    useState(false);

  const [videoFailed, setVideoFailed] =
    useState(false);

  const showThumbnail =
    uploaded &&
    !!thumbnail &&
    !thumbnailFailed;

  const showVideo =
    !showThumbnail &&
    !videoFailed;

  const player = useVideoPlayer(
    videoSrc,
    (player) => {
      player.muted = true;
      player.loop = false;
    }
  );

  return (
    <Pressable
      onPress={onPress}
      className="relative aspect-[4/5] w-full overflow-hidden bg-black"
    >
      {/* THUMBNAIL */}

      {showThumbnail && (
        <Image
          source={{
            uri: thumbnail,
          }}
          resizeMode="cover"
          className="absolute inset-0 h-full w-full"
          onError={() => {
            console.warn(
              "[VIDEO THUMBNAIL] Failed:",
              thumbnail
            );

            setThumbnailFailed(true);
          }}
        />
      )}

      {/* VIDEO */}

      {showVideo && (
        <VideoView
          player={player}
          nativeControls={false}
          contentFit="cover"
          className="absolute inset-0 h-full w-full"
          onFirstFrameRender={() => {
            setVideoFailed(false);
          }}
        />
      )}

      {/* BLACK FALLBACK */}

      {videoFailed && (
        <View className="absolute inset-0 bg-black" />
      )}

      {/* PLAY BUTTON */}

      {!videoFailed && (
        <View className="absolute inset-0 items-center justify-center">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-black/50">
            <Play
              size={32}
              color="#ffffff"
              fill="#ffffff"
            />
          </View>
        </View>
      )}

      {/* DURATION */}

      <View className="absolute bottom-3 left-3 flex-row items-center gap-1 rounded-full bg-black/60 px-2 py-1">
        <Video
          size={14}
          color="#ffffff"
        />

        <Text className="text-xs text-white">
          {formatVideoDuration(
            duration
          )}
        </Text>
      </View>
    </Pressable>
  );
}

function formatVideoDuration(
  seconds: number
) {
  const mins = Math.floor(
    seconds / 60
  );

  const secs = Math.floor(
    seconds % 60
  );

  return `${mins}:${secs
    .toString()
    .padStart(2, "0")}`;
}