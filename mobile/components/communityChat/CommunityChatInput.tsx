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
  TextInput,
  View,
} from "react-native";

import {
  Send,
  Paperclip,
  Mic,
  X,
  Keyboard,
  Camera,
  Reply,
  Lock,
} from "lucide-react-native";

import ChatDrawer from "@/components/chat/ChatDrawer";
import { getVideoDuration } from "@/utils/chat/videoThumbnail";
import MediaPickerSheet from "@/components/chat/MediaPickerSheet";
import PreviewViewer from "@/components/chat/PreviewViewer";
import { useCommunityMentions } from "@/utils/chat/mention/useCommunityMentions";
import { normalizeImageUri } from "@/utils/normalizeImageUri";
import MentionDropdown from "@/components/chat/MentionDropdown";
import {
  insertMention,
} from "@/utils/chat/mention/mentionUtils";
import { useChatInputState } from "@/utils/chat/useChatInputState";
import CameraCaptureModal from "@/components/CameraCaptureModal";
import {
  Message,
  ReplyMessage,
} from "@/utils/chat/messageContract";

type Props = {
  value: string;

  onChange: (v: string) => void;
  handleTyping?: (v: string) => void;
  saveDraftLocal: (v: string) => void;
  communityId: number;
  onSend: (payload?: any) => Promise<void>;

  onFileSelect: (file: MediaFile) => void;
  setShowCamera: React.Dispatch<
    React.SetStateAction<boolean>
  >;

  disabled?: boolean;
  replyingTo?: ReplyMessage | null;
  onCancelReply?: () => void;

  // 🎤 Voice recording
  isRecording?: boolean;
  micPressed?: boolean;
  isLocked?: boolean;
  voiceState?: string;
  duration?: number;
  currentUserId: string | number;
  currentUsername?: string;

  onMicStart?: (e: any) => void;
  onMicMove?: (
    dx: number,
    dy: number
  ) => void;
  onMicEnd?: () => void;
  panHandlers?: any;

  drag: {
    x: number;
    y: number;
  };

  showDrawer: boolean;
  setShowDrawer: (v: boolean) => void;

  drawerMode:
    | "plus"
    | "emoji"
    | "gif"
    | "stickers"
    | null;

  setDrawerMode: (
    v:
      | "plus"
      | "emoji"
      | "gif"
      | "stickers"
      | null
  ) => void;

  showMediaPicker?: boolean;
  showCaptionBar?: boolean;
  previewIndex: number | null;

  selectedFiles: MediaFile[];
  files: MediaFile[];

  setSelectedFiles: React.Dispatch<
    React.SetStateAction<MediaFile[]>
  >;

  index?: number;
  setIndex?: React.Dispatch<
    React.SetStateAction<number>
  >;
  emojiReactionMessageId: string | null;
  setEmojiReactionMessageId: React.Dispatch<
    React.SetStateAction<string | null>
  >;

  onReactionEmojiSelect: (
    messageId: string,
    emoji: string
  ) => void;

  onClose?: () => void;

  setPreviewIndex: React.Dispatch<
    React.SetStateAction<number | null>
  >;
};

type InputMode =
  | "keyboard"
  | "emoji"
  | "gif"
  | "stickers"
  | "plus";

export interface MediaFile {
  uri?: string;
  name?: string;
  type: string;
  size?: number;
  thumbnail?: string;
  duration?: number;
  preview?: string;
  file?: any;
  [key: string]: any;
  mimeType?: string;
  format?: "image" | "video" | "file";
  width?: number;
  height?: number;
}

export default function CommunityChatInput({
  value,
  communityId,
  onChange,
  handleTyping,
  saveDraftLocal,
  onSend,
  onFileSelect,
  disabled,
  emojiReactionMessageId,
  setEmojiReactionMessageId,
  onReactionEmojiSelect,
  setShowCamera,
  replyingTo,
  onCancelReply,
  drag,
  panHandlers,
  selectedFiles,
  setSelectedFiles,
  previewIndex,
  setPreviewIndex,
  setDrawerMode,
  isRecording,
  micPressed,
  isLocked,
  duration,
  voiceState,
  onMicStart,
  onMicMove,
  onMicEnd,
  showDrawer,
  setShowDrawer,
  drawerMode,
  currentUserId,
  currentUsername,
}: Props) {
  const GIPHY_KEY =
    process.env.EXPO_PUBLIC_GIPHY_KEY;

  const textRef = useRef<TextInput | null>(null);

  const media = useChatInputState();

  const [capturedImage, setCapturedImage] =
    useState<string | null>(null);

  const [selectedMentions, setSelectedMentions] =
    useState<
      { id: number; username: string }[]
    >([]);

  const [inputMode, setInputMode] =
    useState<InputMode>("keyboard");

  const cursorRef = useRef(0);

  const [dragY, setDragY] = useState(0);
  const startY = useRef(0);
  const isDragging = useRef(false);

  const [gifQuery, setGifQuery] = useState("");
  const [stickerQuery, setStickerQuery] =
    useState("");

  const [stickers, setStickers] = useState<any[]>(
    []
  );

  const [gifs, setGifs] = useState<any[]>([]);

  const [loadingGifs, setLoadingGifs] =
    useState(false);

  const [cursor, setCursor] = useState(0);

  const {
    members,
    isMentioning,
    isMentioningAll,
    mentionStart,
    mentionEnd,
    loading,
    hasNext,
    loadMore,
  } = useCommunityMentions(
    communityId,
    value,
    cursor
  );

  const activeQuery =
    drawerMode === "gif"
      ? gifQuery
      : drawerMode === "stickers"
        ? stickerQuery
        : "";

  const canSend =
    value?.trim()?.length > 0 ||
    (selectedFiles?.length ?? 0) > 0;

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;

    return `${m}:${s
      .toString()
      .padStart(2, "0")}`;
  };

  const isActiveTab = (tab: string) =>
    drawerMode === tab;

  /*
   * Keep the first selected media available
   * without creating browser object URLs.
   */
  const previewUrl = useMemo(() => {
    const file = selectedFiles?.[0];

    if (!file) return null;

    return (
      file.preview ??
      file.uri ??
      file.thumbnail ??
      null
    );
  }, [selectedFiles]);

  const handleFileSelect = (file: any) => {
    if (typeof onFileSelect === "function") {
      onFileSelect(file);
    } else {
      console.error(
        "onFileSelect is not a function"
      );
    }
  };

  /*
   * GIF search
   */
  useEffect(() => {
    if (drawerMode !== "gif") return;
    if (!GIPHY_KEY) return;

    let cancelled = false;

    const fetchGifsData = async () => {
      try {
        setLoadingGifs(true);

        const res = await fetch(
          `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_KEY}&q=${encodeURIComponent(
            gifQuery
          )}&limit=20`
        );

        if (!res.ok) {
          throw new Error(
            `GIF request failed: ${res.status}`
          );
        }

        const data = await res.json();

        if (!cancelled) {
          setGifs(data.data || []);
        }
      } catch (error) {
        console.error(
          "Failed to load GIFs:",
          error
        );

        if (!cancelled) {
          setGifs([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingGifs(false);
        }
      }
    };

    fetchGifsData();

    return () => {
      cancelled = true;
    };
  }, [gifQuery, drawerMode, GIPHY_KEY]);

  /*
   * Sticker search
   */
  useEffect(() => {
    if (drawerMode !== "stickers") return;
    if (!GIPHY_KEY) return;

    let cancelled = false;

    const fetchStickersData = async () => {
      try {
        const res = await fetch(
          `https://api.giphy.com/v1/stickers/search?api_key=${GIPHY_KEY}&q=${encodeURIComponent(
            stickerQuery
          )}&limit=20`
        );

        if (!res.ok) {
          throw new Error(
            `Sticker request failed: ${res.status}`
          );
        }

        const data = await res.json();

        if (!cancelled) {
          setStickers(data.data || []);
        }
      } catch (error) {
        console.error(
          "Failed to load stickers:",
          error
        );

        if (!cancelled) {
          setStickers([]);
        }
      }
    };

    fetchStickersData();

    return () => {
      cancelled = true;
    };
  }, [
    stickerQuery,
    drawerMode,
    GIPHY_KEY,
  ]);

  /*
   * Native drawer drag handling.
   */
  const onTouchStart = (e: any) => {
    const y =
      e?.nativeEvent?.pageY ??
      e?.nativeEvent?.locationY ??
      0;

    startY.current = y;
    isDragging.current = true;
  };

  const onTouchMove = (e: any) => {
    if (!isDragging.current) return;

    const currentY =
      e?.nativeEvent?.pageY ??
      e?.nativeEvent?.locationY ??
      0;

    const diff =
      currentY - startY.current;

    if (diff > 0) {
      setDragY(diff);
    }
  };

  const onTouchEnd = () => {
    isDragging.current = false;

    if (dragY > 120) {
      closeDrawer();
    }

    setDragY(0);
  };

  const getReplySenderLabel = (
    reply: ReplyMessage
  ): string => {
    const senderId =
      reply.sender ??
      reply.sender_info?.id;
  
    if (
      senderId != null &&
      currentUserId != null &&
      String(senderId) === String(currentUserId)
    ) {
      return "You";
    }
  
    const username =
      reply.sender_username ??
      reply.sender_info?.username;
  
    if (
      typeof username === "string" &&
      username.trim() &&
      username.trim().toLowerCase() !== "unknown"
    ) {
      return username.trim();
    }
  
    return "User";
  };
  
  const getFirstValidImage = (
    ...sources: any[]
  ): string | null => {
    for (const source of sources) {
      const candidates = Array.isArray(source)
        ? source
        : [source];
  
      for (const candidate of candidates) {
        if (typeof candidate !== "string") {
          continue;
        }
  
        const normalized =
          normalizeImageUri(candidate);
  
        if (normalized) {
          return normalized;
        }
      }
    }
  
    return null;
  };
  
  /*
   * Cursor-aware emoji insertion.
   */
  const insertEmoji = (emoji: string) => {
    const start = value.slice(
      0,
      cursorRef.current
    );

    const end = value.slice(
      cursorRef.current
    );

    const newValue =
      start + emoji + end;

    onChange(newValue);

    const pos =
      cursorRef.current + emoji.length;

    cursorRef.current = pos;
    setCursor(pos);

    requestAnimationFrame(() => {
      textRef.current?.focus();

      textRef.current?.setSelection(
        pos,
        pos
      );
    });
  };

  const closeDrawer = () => {
    setShowDrawer(false);
    setDrawerMode(null);
    setEmojiReactionMessageId(null);
    setInputMode("keyboard");

    requestAnimationFrame(() => {
      textRef.current?.focus();
    });
  };

  const getFileUri = (
    file: MediaFile
  ): string | null => {
    return (
      normalizeImageUri(file.preview) ??
      normalizeImageUri(file.uri) ??
      normalizeImageUri(file.thumbnail)
    );
  };
  
  /*
   * Native preview items.
   */
  const previewItems = useMemo(() => {
    return selectedFiles.map((file: MediaFile) => {
      const url = getFileUri(file);
  
      return {
        file,
        url,
        type: file.type?.startsWith("video/")
          ? "video"
          : file.type?.startsWith("image/")
            ? "image"
            : "file",
      };
    });
  }, [selectedFiles]);
  
  /*
   * Reply preview.
   */
  const getReplyPreview = (
    reply: ReplyMessage
  ) => {
    const mediaUrl = getFirstValidImage(
      reply.media_assets?.map(
        (asset) => asset.original_url
      ),
      reply.media_url,
      reply.external_media_urls
    );
  
    const thumbnailUrl = getFirstValidImage(
      reply.media_assets?.map(
        (asset) => asset.thumbnail_url
      ),
      reply.thumbnail,
      mediaUrl
    );
  
    if (reply.encrypted_text) {
      return {
        type: "text",
        text: reply.encrypted_text,
        thumb: null,
      };
    }
  
    switch (reply.media_type) {
      case "image":
        return {
          type: "image",
          thumb: thumbnailUrl,
          text: reply.caption || "Photo",
        };
  
      case "video":
        return {
          type: "video",
          thumb: thumbnailUrl,
          text: reply.caption || "Video",
        };
  
      case "gif":
        return {
          type: "gif",
          thumb: thumbnailUrl,
          text: "GIF",
        };
  
      case "sticker":
        return {
          type: "sticker",
          thumb: thumbnailUrl,
          text: "Sticker",
        };
  
      case "audio":
        return {
          type: "audio",
          thumb: null,
          text: "Voice message",
        };
  
      case "gallery": {
        const assets = reply.media_assets ?? [];
  
        const images = assets.filter(
          (item) => item.media_type === "image"
        );
  
        const videos = assets.filter(
          (item) => item.media_type === "video"
        );
  
        const urls = Array.isArray(reply.media_url)
          ? reply.media_url
          : [];
  
        const imageCount =
          images.length ||
          (assets.length === 0 ? urls.length : 0);
  
        const videoCount = videos.length;
  
        let text = "Media";
  
        if (imageCount && videoCount) {
          text = `${imageCount} photo${imageCount > 1 ? "s" : ""}, ${videoCount} video${videoCount > 1 ? "s" : ""}`;
        } else if (imageCount) {
          text = `${imageCount} photo${imageCount > 1 ? "s" : ""}`;
        } else if (videoCount) {
          text = `${videoCount} video${videoCount > 1 ? "s" : ""}`;
        }
  
        const galleryThumbnail = getFirstValidImage(
          images.map((item) => item.thumbnail_url),
          images.map((item) => item.original_url),
          reply.thumbnail,
          reply.media_url
        );
  
        return {
          type: "gallery",
          thumb: galleryThumbnail,
          text,
        };
      }
  
      default:
        return {
          type: "file",
          thumb: null,
          text: "Attachment",
        };
    }
  };

  /*
   * Send message.
   */
  const handleSend = async () => {
    const mentionUserIds =
      selectedMentions.map(
        (mention) => mention.id
      );

    const mentions =
      selectedMentions.map(
        (mention) => ({
          id: mention.id,
          username: mention.username,
        })
      );

    const mentionAll =
      /@all\b/i.test(value);

    await onSend({
      encrypted_text:
        selectedFiles.length
          ? ""
          : value,

      caption:
        selectedFiles.length
          ? value
          : "",

      mention_user_ids:
        mentionUserIds,

      mention_all:
        mentionAll,

      mentions,

      files: selectedFiles,

      media_source:
        selectedFiles.length
          ? "upload"
          : null,
    });

    setSelectedMentions([]);
    setSelectedFiles([]);
    setPreviewIndex(null);

    onChange("");

    setShowDrawer(false);
    setDrawerMode(null);
    setEmojiReactionMessageId(null);
    setInputMode("keyboard");
  };

  const preview = replyingTo
    ? getReplyPreview(replyingTo)
    : null;

  const lockProgress = Math.min(
    Math.abs(drag.y) / 120,
    1
  );

  const progress =
    Math.max(
      Math.abs(drag.x),
      Math.abs(drag.y)
    ) / 120;

  const p = Math.min(progress, 1);

  const showRecorder =
    voiceState === "recording" ||
    voiceState === "locked";

  const handleTextSelection = (
    event: any
  ) => {
    const position =
      event?.nativeEvent?.selection
        ?.start ?? 0;

    cursorRef.current = position;
    setCursor(position);
  };

  return (
    <View className="absolute bottom-0 left-0 right-0 z-50 flex-col border-t border-gray-800 bg-[#111b21]">
      {/* Drawer */}
      <ChatDrawer
        showDrawer={showDrawer}
        setShowDrawer={setShowDrawer}
        drawerMode={drawerMode}
        setDrawerMode={setDrawerMode}
        dragY={dragY}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        gifQuery={gifQuery}
        stickerQuery={stickerQuery}
        setGifQuery={setGifQuery}
        setStickerQuery={setStickerQuery}
        onSend={onSend}
        onChange={onChange}
        insertEmoji={insertEmoji}
        closeDrawer={closeDrawer}
        isActiveTab={isActiveTab}
        media={media}
        isNative={true}
        emojiReactionMessageId={emojiReactionMessageId}
        onReactionEmojiSelect={onReactionEmojiSelect}
        setShowCamera={setShowCamera}
      />

      {/* Input area */}
      <View className="border-t border-gray-800 bg-gray-100 dark:bg-[#111b21]">
        <View className="flex-row items-end gap-2 px-3 py-2">
          {/* Attachment / drawer button */}
          <Pressable
            className="items-center justify-center rounded-full px-2 py-4"
            onPress={() => {
              if (showDrawer) {
                closeDrawer();
                return;
              }
            
              textRef.current?.blur?.();
            
              setDrawerMode("plus");
              setShowDrawer(true);
              setInputMode("plus");
            }}
          >
            {selectedFiles.length > 0 ? (
              <Pressable
                onPress={() =>
                  setPreviewIndex(0)
                }
                className="relative h-8 w-8 overflow-hidden rounded-md bg-gray-700"
              >
                {previewItems[0]?.url &&
                 previewItems[0]?.type !== "file" ? (
                  <Image
                    source={{
                      uri: previewItems[0].url,
                    }}
                    className="h-8 w-8"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="h-8 w-8 items-center justify-center rounded-md bg-gray-600">
                    <Text className="text-[9px] font-bold text-white">
                      {previewItems[0]?.type === "file"
                        ? "FILE"
                        : "MEDIA"}
                    </Text>
                  </View>
                )}

                {selectedFiles.length >
                  1 && (
                  <View className="absolute inset-0 items-center justify-center bg-black/60">
                    <Text className="text-xs text-white">
                      +{selectedFiles.length}
                    </Text>
                  </View>
                )}
              </Pressable>
            ) : showDrawer ? (
              <Keyboard
                size={20}
                color="#6b7280"
              />
            ) : (
              <Paperclip
                size={20}
                color="#6b7280"
              />
            )}
          </Pressable>

          {/* Input + mentions */}
          <View className="relative flex-1">
            {/* Mention dropdown */}
            {(isMentioning ||
              isMentioningAll) && (
              <View className="absolute bottom-full left-0 right-0 z-[9999] mb-2">
                <MentionDropdown
                  members={members}
                  loading={loading}
                  hasNext={hasNext}
                  mentionAll={
                    isMentioningAll
                  }
                  onLoadMore={loadMore}
                  onSelect={(member) => {
                    if (
                      mentionStart ==
                      null
                    ) {
                      return;
                    }

                    const username =
                      member.username;

                    const userId =
                      Number(member.id);

                    const newValue =
                      insertMention(
                        value,
                        mentionStart,
                        mentionEnd,
                        username
                      );

                    onChange(newValue);

                    setSelectedMentions(
                      (prev) => {
                        const exists =
                          prev.some(
                            (mention) =>
                              mention.id ===
                              userId
                          );

                        if (exists) {
                          return prev;
                        }

                        return [
                          ...prev,
                          {
                            id: userId,
                            username,
                          },
                        ];
                      }
                    );

                    const newCursor =
                      mentionStart +
                      username.length +
                      2;

                    cursorRef.current =
                      newCursor;

                    setCursor(
                      newCursor
                    );

                    requestAnimationFrame(
                      () => {
                        textRef.current?.focus();

                        textRef.current?.setSelection(
                          newCursor,
                          newCursor
                        );
                      }
                    );
                  }}
                />
              </View>
            )}

            {/* Input box */}
            <View className="relative overflow-hidden rounded-2xl bg-gray-200 dark:bg-[#202c33]">
              {/* Reply preview */}
              {replyingTo && (
                <View className="flex-row items-start border-l-4 border-indigo-500 bg-gray-100 px-3 pb-2 pt-3 dark:bg-[#182229]">
                  <View className="flex-1 overflow-hidden">
                    <View className="flex-row items-center">
                      <Reply
                        size={18}
                        color="#6366f1"
                      />

                      <Text className="ml-2 text-xs font-semibold text-gray-900 dark:text-indigo-400">
                        Replying to {getReplySenderLabel(replyingTo)}
                      </Text>
                    </View>

                    {preview?.thumb && (
                      <Image
                        source={{
                          uri: preview.thumb,
                        }}
                        resizeMode="cover"
                        className="mt-2 h-10 w-10 rounded"
                      />
                    )}

                    <Text
                      numberOfLines={1}
                      className="mt-1 text-xs text-gray-600 dark:text-gray-300"
                    >
                      {preview?.text}
                    </Text>
                  </View>

                  <Pressable
                    onPress={
                      onCancelReply
                    }
                    className="p-1"
                  >
                    <X
                      size={16}
                      color="#9ca3af"
                    />
                  </Pressable>
                </View>
              )}

              {/* Voice recorder */}
              {showRecorder && (
                <View className="absolute inset-0 z-20 flex-row items-center overflow-hidden rounded-2xl bg-white px-4 dark:bg-[#202c33]">
                  <View className="min-w-[70px] flex-row items-center gap-2">
                    <View className="h-3 w-3 rounded-full bg-red-500" />

                    <Text className="text-lg text-gray-600 dark:text-white">
                      {formatTime(
                        duration ?? 0
                      )}
                    </Text>
                  </View>

                  {!isLocked && (
                    <View
                      className="flex-1 items-center justify-center"
                      style={{
                        transform: [
                          {
                            translateX:
                              drag.x,
                          },
                        ],
                      }}
                    >
                      <Text className="text-lg text-gray-400">
                        {"< Slide to cancel"}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* Text input */}
              <TextInput
                ref={textRef}
                value={value}
                onChangeText={(val) => {
                  onChange(val);
                  handleTyping?.(val);
                  saveDraftLocal?.(val);
                }}
                onSelectionChange={
                  handleTextSelection
                }
                placeholder={
                  selectedFiles.length >
                  0
                    ? "Add a caption..."
                    : disabled
                      ? "Chat locked"
                      : "Message"
                }
                placeholderTextColor="#9ca3af"
                editable={!disabled}
                multiline
                scrollEnabled
                textAlignVertical="center"
                maxLength={10000}
                className="min-h-[48px] max-h-32 w-full bg-transparent px-4 py-3 pr-12 text-white"
              />

              {/* Camera */}
              {!value.trim() && (
                <Pressable
                  onPress={() =>
                    setShowCamera(true)
                  }
                  className="absolute bottom-3 right-3 p-1"
                >
                  <Camera
                    size={20}
                    color="#6b7280"
                  />
                </Pressable>
              )}
            </View>
          </View>

          {/* Send / Mic */}
          {canSend ? (
            <Pressable
              onPress={handleSend}
              className="h-12 w-12 items-center justify-center rounded-full bg-indigo-600"
            >
              <Send
                size={18}
                color="#fff"
              />
            </Pressable>
          ) : (
            <View className="relative h-14 w-14 items-center justify-center">
              {/* Lock indicator */}
              {voiceState ===
                "recording" && (
                <View className="absolute bottom-20 right-2 z-50 h-28 w-12 items-center rounded-full bg-white p-2 dark:bg-[#202c33]">
                  <View
                    style={{
                      transform: [
                        {
                          translateY:
                            Math.max(
                              drag.y,
                              -80
                            ) + 80,
                        },
                      ],
                    }}
                  >
                    <Lock
                      size={20}
                      color={
                        isLocked
                          ? "#4ade80"
                          : "#9ca3af"
                      }
                    />
                  </View>
                </View>
              )}

              {/* Mic */}
              <View
                {...panHandlers}
                collapsable={false}
                className={`z-50 items-center justify-center rounded-full border shadow-xl ${
                  micPressed
                    ? "h-14 w-14 bg-gray-500"
                    : "h-10 w-10 bg-transparent"
                }`}
                style={{
                  transform: [
                    {
                      translateX: drag.x,
                    },
                    {
                      translateY: drag.y,
                    },
                    {
                      scale: 1 - 0.4 * p,
                    },
                  ],
                  opacity: 1 - p,
                }}
              >
                <Mic
                  size={micPressed ? 30 : 20}
                  color={micPressed ? "#d1d5db" : "#6b7280"}
                />
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Media picker */}
      {media.showMediaPicker && (
        <MediaPickerSheet
          {...media}
          selectedFiles={selectedFiles}
          setSelectedFiles={setSelectedFiles}
        />
      )}

      {/* Preview viewer */}
      {previewIndex !== null && (
        <PreviewViewer
          files={selectedFiles}
          index={previewIndex}
          setIndex={setPreviewIndex}
          onClose={() => setPreviewIndex(null)}
          onAddFiles={(newFiles: MediaFile[]) => {
            setSelectedFiles((prev) => [
              ...prev,
              ...newFiles,
            ]);
          }}
          onDelete={(index: number) => {
            setSelectedFiles((prev) => {
              const next = prev.filter(
                (_, i) => i !== index
              );
        
              if (next.length === 0) {
                setPreviewIndex(null);
              } else if (
                previewIndex !== null &&
                previewIndex >= next.length
              ) {
                setPreviewIndex(next.length - 1);
              }
        
              return next;
            });
          }}
          onOpenMediaPicker={() => {
            media.setShowMediaPicker(true);
          }}
        />
      )}
    </View>
  );
}