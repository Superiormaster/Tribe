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

  disabled?: boolean;
  replyingTo?: ReplyMessage | null;
  onCancelReply?: () => void;

  // 🎤 Voice recording
  isRecording?: boolean;
  micPressed?: boolean;
  isLocked?: boolean;
  voiceState?: string;
  duration?: number;

  onMicStart?: (e: any) => void;
  onMicMove?: (e: any) => void;
  onMicEnd?: () => void;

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
  replyingTo,
  onCancelReply,
  drag,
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
}: Props) {
  const GIPHY_KEY =
    process.env.EXPO_PUBLIC_GIPHY_KEY ??
    process.env.NEXT_PUBLIC_GIPHY_KEY ??
    "";

  const textRef = useRef<TextInput | null>(null);

  const media = useChatInputState();

  const [showCamera, setShowCamera] =
    useState(false);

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
      setShowDrawer(false);
      setDrawerMode(null);
    }

    setDragY(0);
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
    setInputMode("keyboard");

    requestAnimationFrame(() => {
      textRef.current?.focus();
    });
  };

  /*
   * Native preview items.
   */
  const previewItems = useMemo(() => {
    return selectedFiles.map(
      (file: MediaFile) => ({
        file,
        url:
          file.preview ??
          file.uri ??
          file.thumbnail ??
          "",
        type: file.type?.startsWith(
          "video/"
        )
          ? "video"
          : "image",
      })
    );
  }, [selectedFiles]);

  /*
   * Reply preview.
   */
  const getReplyPreview = (reply: any) => {
    if (reply.encrypted_text) {
      return {
        type: "text",
        text: reply.encrypted_text,
      };
    }

    switch (reply.media_type) {
      case "image":
        return {
          type: "image",
          thumb: reply.media_url,
          text:
            reply.caption || "Photo",
        };

      case "video":
        return {
          type: "video",
          thumb:
            reply.thumbnail ||
            reply.media_url,
          text:
            reply.caption || "Video",
        };

      case "gif":
        return {
          type: "gif",
          thumb: reply.media_url,
          text: "GIF",
        };

      case "sticker":
        return {
          type: "sticker",
          thumb: reply.media_url,
          text: "Sticker",
        };

      case "audio":
        return {
          type: "audio",
          text: "Voice message",
        };

      case "gallery": {
        const assets =
          Array.isArray(
            reply.media_assets
          )
            ? reply.media_assets
            : [];

        const media =
          Array.isArray(
            reply.media_url
          )
            ? reply.media_url
            : [];

        const items = assets.length
          ? assets
          : media.map(
              (
                url: string,
                index: number
              ) => ({
                original_url: url,
                media_type:
                  reply.media_type ===
                  "video"
                    ? "video"
                    : reply.media_type ===
                        "audio"
                      ? "audio"
                      : "image",
              })
            );

        const images = items.filter(
          (item: any) =>
            item.content_type?.startsWith(
              "image/"
            ) ||
            item.media_type === "image" ||
            !item.media_type
        ).length;

        const videos = items.filter(
          (item: any) =>
            item.content_type?.startsWith(
              "video/"
            ) ||
            item.media_type === "video"
        ).length;

        let text = "Media";

        if (
          images > 0 &&
          videos > 0
        ) {
          text = `${images} photo${
            images > 1 ? "s" : ""
          }, ${videos} video${
            videos > 1 ? "s" : ""
          }`;
        } else if (images > 0) {
          text = `${images} photo${
            images > 1 ? "s" : ""
          }`;
        } else if (videos > 0) {
          text = `${videos} video${
            videos > 1 ? "s" : ""
          }`;
        }

        return {
          type: "gallery",
          thumb:
            assets[0]?.thumbnail_url ||
            assets[0]?.original_url ||
            media[0],
          text,
        };
      }

      default:
        return {
          type: "file",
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
        fileRef={undefined}
        setShowCamera={setShowCamera}
      />

      {/* Input area */}
      <View className="border-t border-gray-800 bg-gray-300 dark:bg-[#111b21]">
        <View className="flex-row items-end gap-2 px-3 py-2">
          {/* Attachment / drawer button */}
          <Pressable
            className="items-center justify-center rounded-full px-2 py-4"
            onPress={() => {
              if (showDrawer) {
                closeDrawer();
              } else {
                setDrawerMode("plus");
                setShowDrawer(true);
                setInputMode("plus");
              }
            }}
          >
            {selectedFiles.length > 0 ? (
              <Pressable
                onPress={() =>
                  setPreviewIndex(0)
                }
                className="relative h-8 w-8 overflow-hidden rounded-md bg-gray-700"
              >
                {previewItems[0]?.url ? (
                  <Image
                    source={{
                      uri:
                        previewItems[0].url,
                    }}
                    resizeMode="cover"
                    className="h-8 w-8"
                  />
                ) : null}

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
                        Replying to{" "}
                        {replyingTo.sender_username ??
                          replyingTo
                            .sender_info
                            ?.username ??
                          "Unknown"}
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
                textAlignVertical="top"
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
                    color="#9ca3af"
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
              <Pressable
                onPressIn={(event) =>
                  onMicStart?.(event)
                }
                onTouchMove={(event) =>
                  onMicMove?.(event)
                }
                onPressOut={() =>
                  onMicEnd?.()
                }
                className={`z-50 items-center justify-center rounded-full border shadow-xl ${
                  micPressed
                    ? "h-14 w-14 bg-gray-500"
                    : "h-10 w-10 bg-transparent"
                }`}
                style={{
                  transform: [
                    {
                      translateX:
                        drag.x,
                    },
                    {
                      translateY:
                        drag.y,
                    },
                    {
                      scale:
                        1 - 0.4 * p,
                    },
                  ],
                  opacity: 1 - p,
                }}
              >
                <Mic
                  size={
                    micPressed ? 30 : 20
                  }
                  color={
                    micPressed
                      ? "#d1d5db"
                      : "#d1d5db"
                  }
                />
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {/* Camera */}
      {showCamera && (
        <CameraCaptureModal
          onClose={() => {
            setShowCamera(false);
            setCapturedImage(null);
          }}
          onCapture={(file) => {
            handleFileSelect(file);
            setShowCamera(false);
          }}
        />
      )}

      {/* Media picker */}
      {media.showMediaPicker && (
        <MediaPickerSheet {...media} />
      )}

      {/* Preview viewer */}
      {previewIndex !== null && (
        <PreviewViewer
          files={selectedFiles}
          index={previewIndex}
          setIndex={setPreviewIndex}
          onClose={() =>
            setPreviewIndex(null)
          }
          onAddFiles={(
            newFiles: MediaFile[]
          ) => {
            setSelectedFiles(
              (prev) => [
                ...prev,
                ...newFiles,
              ]
            );
          }}
          onDelete={(index: number) => {
            setSelectedFiles(
              (prev) => {
                const next =
                  prev.filter(
                    (_, i) =>
                      i !== index
                  );

                if (next.length === 0) {
                  setPreviewIndex(null);
                } else if (
                  previewIndex !==
                    null &&
                  previewIndex >=
                    next.length
                ) {
                  setPreviewIndex(
                    next.length - 1
                  );
                }

                return next;
              }
            );
          }}
        />
      )}
    </View>
  );
}