import React, { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import {
  Pin,
  PanelTopOpen,
  PanelTopClose,
  Play,
  Sticker,
  Images,
  FileImage,
  Mic,
  FileText,
  MessageCircle,
} from "lucide-react-native";

import type { Message } from "@/utils/chat/messageContract";

type Props = {
  pinnedMessages: Message[];
  onJumpToMessage?: (id: number) => void;
};

type Preview = {
  type: string;
  thumb?: string;
  text: string;
};

const getPinnedPreview = (msg: Message): Preview => {
  if (msg.encrypted_text) {
    return {
      type: "text",
      text: msg.encrypted_text,
    };
  }

  switch (msg.media_type) {
    case "image":
      return {
        type: "image",
        thumb: msg.media_url?.[0],
        text: msg.caption || "Photo",
      };

    case "video":
      return {
        type: "video",
        thumb:
          msg.thumbnail?.[0] ??
          msg.media_url?.[0],
        text: msg.caption || "Video",
      };

    case "gif":
      return {
        type: "gif",
        thumb: msg.media_url?.[0],
        text: "GIF",
      };

    case "sticker":
      return {
        type: "sticker",
        thumb: msg.media_url?.[0],
        text: "Sticker",
      };

    case "audio":
      return {
        type: "audio",
        text: "Voice message",
      };

    case "gallery": {
      const media = msg.media_url ?? [];

      const images = media.filter(
        (url) =>
          !url.includes(".mp4") &&
          !url.includes(".mov") &&
          !url.includes(".webm")
      ).length;

      const videos = media.length - images;

      return {
        type: "gallery",
        thumb: media[0],
        text:
          images && videos
            ? `${media.length} media`
            : images
            ? `${images} photo${images > 1 ? "s" : ""}`
            : `${videos} video${videos > 1 ? "s" : ""}`,
      };
    }

    default:
      return {
        type: "file",
        text: msg.caption || "Attachment",
      };
  }
};

export default function CommunityPinnedBar({
  pinnedMessages,
  onJumpToMessage,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [expandedAll, setExpandedAll] = useState(false);

  if (!pinnedMessages.length) {
    return null;
  }

  const newest = pinnedMessages[0];

  const previewMessages = expandedAll
    ? pinnedMessages
    : pinnedMessages.slice(0, 3);

  const newestPreview = getPinnedPreview(newest);

  const handleJump = (message: Message) => {
    if (message.id == null) {
      console.warn(
        "[PINNED] Message has no backend ID:",
        message
      );
      return;
    }

    console.log(
      "[PINNED] Jumping to message:",
      message.id
    );

    onJumpToMessage?.(Number(message.id));
  };

  const renderPreviewIcon = (preview: Preview) => {
    const color = "#4b5563";

    switch (preview.type) {
      case "gallery":
        return <Images size={22} color={color} />;

      case "audio":
        return <Mic size={22} color={color} />;

      case "gif":
        return <FileImage size={22} color={color} />;

      case "sticker":
        return <Sticker size={22} color={color} />;

      case "file":
        return <FileText size={22} color={color} />;

      default:
        return <MessageCircle size={22} color={color} />;
    }
  };

  return (
    <View className="w-full mt-20 border-b border-gray-200 bg-gray-200 dark:border-gray-800 dark:bg-[#0f1720]">
      {/* =========================
          HEADER
      ========================== */}

      <Pressable
        onPress={() => {
          if (pinnedMessages.length === 1) {
            handleJump(newest);
            return;
          }

          if (pinnedMessages.length > 1) {
            setExpanded((prev) => !prev);
          }
        }}
        className="w-full flex-row items-center justify-between px-3 py-2 active:bg-gray-50 dark:active:bg-gray-800/40"
      >
        <View className="flex-1 flex-row items-center gap-3">
          <Pin
            size={16}
            color="#6366f1"
          />

          <View className="min-w-0 flex-1">
            {pinnedMessages.length > 1 && (
              <Text className="text-xs text-gray-500">
                1 of {pinnedMessages.length}
              </Text>
            )}

            <View className="mt-1 flex-row items-center gap-2">
              {newestPreview.thumb && (
                <View className="relative shrink-0">
                  <Image
                    source={{
                      uri: newestPreview.thumb,
                    }}
                    resizeMode="cover"
                    className="h-10 w-10 rounded"
                  />

                  {newestPreview.type === "video" && (
                    <View className="absolute inset-0 items-center justify-center">
                      <Play
                        size={12}
                        color="#ffffff"
                        fill="#ffffff"
                      />
                    </View>
                  )}
                </View>
              )}

              <View className="min-w-0 flex-1">
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  className="text-sm font-medium text-gray-600 dark:text-gray-200"
                >
                  {newestPreview.text}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {pinnedMessages.length > 1 &&
          (expanded ? (
            <PanelTopClose
              size={18}
              color="#374151"
            />
          ) : (
            <PanelTopOpen
              size={18}
              color="#374151"
            />
          ))}
      </Pressable>

      {/* =========================
          PINNED MESSAGE LIST
      ========================== */}

      {expanded && pinnedMessages.length > 1 && (
        <View className="border-t border-gray-300 dark:border-gray-800">
          {previewMessages.map((msg) => {
            const preview = getPinnedPreview(msg);

            return (
              <Pressable
                key={String(msg.id ?? msg.client_id)}
                onPress={() => handleJump(msg)}
                className="w-full flex-row items-center gap-3 px-3 py-2 active:bg-gray-50 dark:active:bg-gray-800/40"
              >
                {/* Thumbnail */}

                {preview.thumb ? (
                  <View className="relative shrink-0">
                    <Image
                      source={{
                        uri: preview.thumb,
                      }}
                      resizeMode="cover"
                      className="h-12 w-12 rounded-md"
                    />

                    {preview.type === "video" && (
                      <View className="absolute inset-0 items-center justify-center">
                        <Play
                          size={16}
                          color="#ffffff"
                          fill="#ffffff"
                        />
                      </View>
                    )}
                  </View>
                ) : (
                  <View className="h-12 w-12 shrink-0 items-center justify-center rounded-md bg-gray-300 dark:bg-gray-700">
                    {renderPreviewIcon(preview)}
                  </View>
                )}

                {/* Text */}

                <View className="min-w-0 flex-1">
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    className="text-sm font-medium text-gray-700 dark:text-gray-100"
                  >
                    {preview.text}
                  </Text>
                </View>
              </Pressable>
            );
          })}

          {/* Show More */}

          {pinnedMessages.length > 3 && !expandedAll && (
            <Pressable
              onPress={() => setExpandedAll(true)}
              className="w-full items-center py-2 active:bg-gray-50 dark:active:bg-gray-800"
            >
              <Text className="text-sm text-indigo-600">
                Show All ({pinnedMessages.length})
              </Text>
            </Pressable>
          )}

          {/* Show Less */}

          {expandedAll && (
            <Pressable
              onPress={() => setExpandedAll(false)}
              className="w-full items-center py-2 active:bg-gray-50 dark:active:bg-gray-800"
            >
              <Text className="text-sm text-indigo-600">
                Show Less
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}