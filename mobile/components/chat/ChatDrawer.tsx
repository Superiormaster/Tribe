import React from "react";
import {
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  Search,
  Sticker,
  File as FileIcon,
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
  fileRef: React.RefObject<any>;
  setShowCamera: (v: boolean) => void;
};

export default function ChatDrawer({
  showDrawer,
  setShowDrawer,
  drawerMode,
  setDrawerMode,
  dragY,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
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
}: Props) {
  const handleClose = () => {
    setShowDrawer(false);
    setDrawerMode(null);
  };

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

  return (
    <Modal
      visible={showDrawer}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View className="flex-1 justify-end">
        {/* BACKDROP */}
        <Pressable
          onPress={handleClose}
          className="absolute inset-0 bg-black/40"
        />

        {/* DRAWER */}
        <View
          className="
            z-40
            h-[340px]
            overflow-hidden
            rounded-t-2xl
            bg-gray-300
            dark:bg-[#111b21]
          "
        >
          {/* HANDLE */}
          <View className="items-center pb-3 pt-2">
            <View className="h-1.5 w-14 rounded-full bg-gray-100 dark:bg-gray-600" />
          </View>

          {/* SEARCH */}
          <View className="mx-5 mb-2 flex-row items-center gap-2 rounded-xl bg-gray-200 px-3 py-2 dark:bg-[#202c33]">
            <Search
              size={18}
              color="#9ca3af"
            />

            <TextInput
              value={searchValue}
              onChangeText={handleSearchChange}
              placeholder="Search GIFs or stickers"
              placeholderTextColor="#9ca3af"
              className="flex-1 text-sm text-gray-700 dark:text-white"
              editable={
                drawerMode === "gif" ||
                drawerMode === "stickers"
              }
            />
          </View>

          {/* HEADER */}
          <View className="flex-row items-center justify-center gap-4 px-4 pb-3">
            {/* EMOJI */}
            <Pressable
              onPress={() => {
                setShowDrawer(true);
                setDrawerMode("emoji");
              }}
              className={`items-center gap-2 rounded-xl px-2 py-1 ${
                isActiveTab("emoji")
                  ? "bg-indigo-600/20"
                  : "bg-transparent"
              }`}
            >
              <View
                className={`h-10 w-10 items-center justify-center rounded-2xl ${
                  isActiveTab("emoji")
                    ? "bg-indigo-600"
                    : "bg-yellow-500 dark:bg-yellow-500/20"
                }`}
              >
                <Text className="text-lg">
                  😊
                </Text>
              </View>

              <Text
                className={`text-xs ${
                  isActiveTab("emoji")
                    ? "text-white"
                    : "text-gray-700 dark:text-gray-300"
                }`}
              >
                Emoji
              </Text>
            </Pressable>

            {/* GIF */}
            <Pressable
              onPress={() => {
                setShowDrawer(true);
                setDrawerMode("gif");
              }}
              className={`items-center gap-2 rounded-xl px-2 py-1 ${
                isActiveTab("gif")
                  ? "bg-indigo-600/20"
                  : "bg-transparent"
              }`}
            >
              <View
                className={`h-10 w-10 items-center justify-center rounded-2xl ${
                  isActiveTab("gif")
                    ? "bg-indigo-600"
                    : "bg-green-500 dark:bg-green-500/20"
                }`}
              >
                <FileIcon
                  size={16}
                  color="#ffffff"
                />
              </View>

              <Text
                className={`text-xs ${
                  isActiveTab("gif")
                    ? "text-white"
                    : "text-gray-700 dark:text-gray-300"
                }`}
              >
                GIFs
              </Text>
            </Pressable>

            {/* STICKERS */}
            <Pressable
              onPress={() => {
                setShowDrawer(true);
                setDrawerMode("stickers");
              }}
              className={`items-center gap-2 rounded-xl px-2 py-1 ${
                isActiveTab("stickers")
                  ? "bg-indigo-600/20"
                  : "bg-transparent"
              }`}
            >
              <View
                className={`h-10 w-10 items-center justify-center rounded-2xl ${
                  isActiveTab("stickers")
                    ? "bg-indigo-600"
                    : "bg-red-500 dark:bg-red-500/20"
                }`}
              >
                <Sticker
                  size={14}
                  color="#ffffff"
                />
              </View>

              <Text
                className={`text-xs ${
                  isActiveTab("stickers")
                    ? "text-white"
                    : "text-gray-700 dark:text-gray-300"
                }`}
              >
                Stickers
              </Text>
            </Pressable>
          </View>

          {/* CONTENT */}
          <View className="min-h-0 flex-1 overflow-hidden px-2 pb-2">
            {drawerMode === "emoji" && (
              <EmojiSection
                onEmojiSelect={insertEmoji}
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
                    media_url:
                      gif.images.original.url,
                    thumbnail:
                      gif.images.fixed_width_still
                        .url ||
                      gif.images.original_still
                        ?.url ||
                      gif.images.preview_gif
                        .url ||
                      gif.images
                        .fixed_height_small_still
                        .url,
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
                    media_url:
                      sticker.images.original.url,
                    thumbnail:
                      sticker.images
                        .fixed_width_still
                        ?.url ||
                      sticker.images.fixed_width
                        ?.url ||
                      sticker.images.preview_gif
                        .url ||
                      sticker.images.original
                        .url,
                  });

                  closeDrawer();
                }}
              />
            )}

            {drawerMode === "plus" && (
              <AttachmentSection
                onCamera={() => {
                  setShowDrawer(false);
                  setShowCamera(true);
                }}
                onMedia={() => {
                  if (isNative) {
                    media.setShowMediaPicker(
                      true
                    );
                  } else {
                    fileRef.current?.click?.();
                  }
                }}
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}