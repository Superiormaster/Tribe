import React from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  Search,
  Sticker,
  File as FileIcon,
  X,
} from "lucide-react-native";

import EmojiSection from "@/components/chat/EmojiSection";
import GifSection from "@/components/chat/GifSection";
import StickerSection from "@/components/chat/StickerSection";
import AttachmentSection from "@/components/chat/AttachmentSection";

type Props = {
  showDrawer: boolean;
  setShowDrawer: (v: boolean) => void;

  drawerMode:
    | "emoji"
    | "gif"
    | "stickers"
    | "plus"
    | null;

  setDrawerMode: (v: any) => void;

  dragY: number;
  onTouchStart: (e: any) => void;
  onTouchMove: (e: any) => void;
  onTouchEnd: () => void;

  gifQuery: string;
  stickerQuery: string;

  setGifQuery: (v: string) => void;
  setStickerQuery: (v: string) => void;

  onSend: (payload: any) => void;
  onChange: (v: string) => void;

  insertEmoji: (emoji: string) => void;
  closeDrawer: () => void;

  isActiveTab: (tab: string) => boolean;

  media: any;
  isNative: boolean;
  fileRef?: React.RefObject<any> | null;
  emojiReactionMessageId: string | null;

  onReactionEmojiSelect: (
    messageId: string,
    emoji: string
  ) => void;

  setShowCamera: (v: boolean) => void;
};

export default function ChatDrawer({
  showDrawer,
  setShowDrawer,
  drawerMode,
  setDrawerMode,
  gifQuery,
  stickerQuery,
  setGifQuery,
  setStickerQuery,
  onSend,
  onChange,
  insertEmoji,
  closeDrawer,
  isActiveTab,
  media,
  isNative,
  fileRef,
  setShowCamera,
  emojiReactionMessageId,
  onReactionEmojiSelect,
}: Props) {
  if (!showDrawer) return null;

  const handleSearchChange = (value: string) => {
    if (drawerMode === "gif") {
      setGifQuery(value);
    }

    if (drawerMode === "stickers") {
      setStickerQuery(value);
    }
  };

  const searchValue =
    drawerMode === "gif"
      ? gifQuery
      : drawerMode === "stickers"
        ? stickerQuery
        : "";

  const changeMode = (
    mode: "emoji" | "gif" | "stickers"
  ) => {
    setDrawerMode(mode);
    setShowDrawer(true);
  };

  return (
    <View
      className="w-full overflow-hidden border-t border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-[#111b21]"
      style={{ height: 340 }}
    >
      {/* DRAWER HEADER */}
      <View className="h-[76px] flex-row items-center justify-between border-b border-gray-200 px-3 dark:border-gray-700">
      
        {/* DRAWER TABS */}
        <View className="flex-1 flex-row items-center justify-start gap-3">
      
          {/* EMOJI */}
          <Pressable
            onPress={() => changeMode("emoji")}
            className={`h-[62px] min-w-[64px] items-center justify-center rounded-xl ${
              isActiveTab("emoji")
                ? "bg-yellow-100 dark:bg-yellow-500/20"
                : "bg-transparent"
            }`}
          >
            <View
              className={`h-9 w-9 items-center justify-center rounded-xl ${
                isActiveTab("emoji")
                  ? "bg-yellow-500"
                  : "bg-yellow-100 dark:bg-yellow-500/20"
              }`}
            >
              <Text className="text-xl">😊</Text>
            </View>
      
            <Text
              className={`mt-1 text-xs font-medium ${
                isActiveTab("emoji")
                  ? "text-yellow-700 dark:text-yellow-400"
                  : "text-gray-600 dark:text-gray-300"
              }`}
            >
              Emoji
            </Text>
          </Pressable>
      
          {/* GIF */}
          <Pressable
            onPress={() => changeMode("gif")}
            className={`h-[62px] min-w-[64px] items-center justify-center rounded-xl ${
              isActiveTab("gif")
                ? "bg-green-100 dark:bg-green-500/20"
                : "bg-transparent"
            }`}
          >
            <View
              className={`h-9 w-9 items-center justify-center rounded-xl ${
                isActiveTab("gif")
                  ? "bg-green-500"
                  : "bg-green-100 dark:bg-green-500/20"
              }`}
            >
              <FileIcon size={17} color="#16a34a" />
            </View>
      
            <Text
              className={`mt-1 text-xs font-medium ${
                isActiveTab("gif")
                  ? "text-green-700 dark:text-green-400"
                  : "text-gray-600 dark:text-gray-300"
              }`}
            >
              GIFs
            </Text>
          </Pressable>
      
          {/* STICKERS */}
          <Pressable
            onPress={() => changeMode("stickers")}
            className={`h-[62px] min-w-[64px] items-center justify-center rounded-xl ${
              isActiveTab("stickers")
                ? "bg-red-100 dark:bg-red-500/20"
                : "bg-transparent"
            }`}
          >
            <View
              className={`h-9 w-9 items-center justify-center rounded-xl ${
                isActiveTab("stickers")
                  ? "bg-red-500"
                  : "bg-red-100 dark:bg-red-500/20"
              }`}
            >
              <Sticker size={17} color="#dc2626" />
            </View>
      
            <Text
              className={`mt-1 text-xs font-medium ${
                isActiveTab("stickers")
                  ? "text-red-700 dark:text-red-400"
                  : "text-gray-600 dark:text-gray-300"
              }`}
            >
              Stickers
            </Text>
          </Pressable>
      
        </View>
      
        {/* CLOSE BUTTON */}
        <Pressable
          onPress={closeDrawer}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Close drawer"
          className="ml-2 h-10 w-10 items-center justify-center rounded-full bg-gray-200 dark:bg-gray-800"
        >
          <X size={20} color="#9ca3af" />
        </Pressable>
      
      </View>

      {/* GIF/STICKER SEARCH */}
      {(drawerMode === "gif" ||
        drawerMode === "stickers") && (
        <View className="mx-3 mb-2 flex-row items-center gap-2 rounded-xl bg-white px-3 py-2 dark:bg-[#202c33]">
          <Search size={17} color="#9ca3af" />

          <TextInput
            value={searchValue}
            onChangeText={handleSearchChange}
            placeholder="Search GIFs or stickers"
            placeholderTextColor="#9ca3af"
            className="flex-1 text-sm text-gray-700 dark:text-white"
          />
        </View>
      )}

      {/* CONTENT */}
      <View className="min-h-0 flex-1 overflow-hidden px-2 pb-2">
        {drawerMode === "emoji" && (
          <EmojiSection
            onEmojiSelect={(emoji) => {
              if (emojiReactionMessageId) {
                // React directly to the selected message.
                onReactionEmojiSelect(
                  emojiReactionMessageId,
                  emoji
                );
        
                closeDrawer();
                return;
              }
        
              // Normal composer behaviour.
              insertEmoji(emoji);
            }}
          />
        )}

        {drawerMode === "gif" && (
          <GifSection
            query={gifQuery}
            onGifSelect={(gif) => {
              onChange("");

              onSend({
                media_type: "gif",
                media_source: "external",
                media_url: gif.images.original.url,
                thumbnail:
                  gif.images.fixed_width_still?.url ||
                  gif.images.original_still?.url ||
                  gif.images.preview_gif?.url,
              });

              closeDrawer();
            }}
          />
        )}

        {drawerMode === "stickers" && (
          <StickerSection
            query={stickerQuery}
            onStickerSelect={(sticker) => {
              onSend({
                media_type: "sticker",
                media_source: "external",
                media_url: sticker.images.original.url,
                thumbnail:
                  sticker.images.fixed_width_still?.url ||
                  sticker.images.fixed_width?.url ||
                  sticker.images.preview_gif?.url ||
                  sticker.images.original.url,
              });

              closeDrawer();
            }}
          />
        )}

        {drawerMode === "plus" && (
          <AttachmentSection
            onCamera={() => {
              closeDrawer();
              setShowCamera(true);
            }}
            onMedia={() => {
              closeDrawer();

              if (isNative) {
                setTimeout(() => {
                  media.setShowMediaPicker(true);
                }, 250);
              } else {
                fileRef?.current?.click?.();
              }
            }}
          />
        )}
      </View>
    </View>
  );
}