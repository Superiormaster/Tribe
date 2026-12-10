import React from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { X } from "lucide-react-native";
import type { ForwardDestination } from "@/hooks/useForwardMessages";
import { normalizeImageUri } from "@/utils/normalizeImageUri";

type Props = {
  open: boolean;
  currentDestination?: ForwardDestination;
  handleScroll: (e: any) => void;

  forwardCaption: string;
  setForwardCaption: React.Dispatch<
    React.SetStateAction<string>
  >;

  destinations: ForwardDestination[];

  selectedDestinations: ForwardDestination[];

  setSelectedDestinations: React.Dispatch<
    React.SetStateAction<ForwardDestination[]>
  >;

  selectedMessages: any[];
  getMessageKey: (msg: any) => string;

  onClose: () => void;
  onSend: () => void;
};

export default function ForwardDrawer({
  open,
  destinations,
  handleScroll,
  currentDestination,
  selectedDestinations,
  setSelectedDestinations,
  selectedMessages = [],
  getMessageKey,
  forwardCaption,
  setForwardCaption,
  onClose,
  onSend,
}: Props) {
  const toggleDestination = (
    destination: ForwardDestination
  ) => {
    setSelectedDestinations((prev) => {
      const exists = prev.some(
        (d) =>
          d.id === destination.id &&
          d.type === destination.type
      );

      if (exists) {
        return prev.filter(
          (d) =>
            !(
              d.id === destination.id &&
              d.type === destination.type
            )
        );
      }

      return [...prev, destination];
    });
  };

  const canAddCaption =
    selectedMessages.length === 1 &&
    (
      selectedMessages[0]?.media_type === "image" ||
      selectedMessages[0]?.media_type === "video" ||
      selectedMessages[0]?.media_type === "gallery"
    );

  const getImageUri = (value: any): string | undefined => {
    const uri = Array.isArray(value) ? value[0] : value;
  
    if (typeof uri !== "string" || !uri.trim()) {
      return undefined;
    }
  
    return normalizeImageUri(uri) ?? undefined;
  };
  
  const getPreview = (msg: any) => {
    const rawMedia = Array.isArray(msg.media_url)
      ? msg.media_url
      : typeof msg.media_url === "string"
      ? [msg.media_url]
      : [];

    const media = rawMedia
      .flat(Infinity)
      .filter(
        (url: any): url is string =>
          typeof url === "string" && !!url.trim()
      );

    const first = getImageUri(media[0]);

    if (
      msg.text?.trim() ||
      msg.encrypted_text?.trim()
    ) {
      return {
        type: "text",
        text: (msg.text || msg.encrypted_text).slice(0, 30),
      };
    }

    switch (msg.media_type) {
      case "image":
        return {
          type: "image",
          thumb: first,
        };

      case "video":
        return {
          type: "video",
          thumb: getImageUri(msg.thumbnail) || first,
        };

      case "gallery": {
        const images = media.filter(
          (url: string) =>
            !/\.(mp4|mov|webm|mkv|avi)(\?|$)/i.test(url)
        ).length;

        const videos = media.length - images;

        let text = "";

        if (images && videos) {
          text = `${media.length} media`;
        } else if (images) {
          text = `${images} photo${
            images > 1 ? "s" : ""
          }`;
        } else if (videos) {
          text = `${videos} video${
            videos > 1 ? "s" : ""
          }`;
        } else {
          text = "Gallery";
        }

        return {
          type: "gallery",
          thumb: first,
          text,
        };
      }

      case "gif":
        return {
          type: "gif",
          thumb: first,
          text: "GIF",
        };

      case "sticker":
        return {
          type: "sticker",
          thumb: first,
          text: "Sticker",
        };

      case "audio":
        return {
          type: "audio",
          text: "🎤 Voice message",
        };

      default:
        return {
          type: "file",
          text: "Attachment",
        };
    }
  };
  
  const currentAvatarUri = getImageUri(
    currentDestination?.avatar
  );

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 flex-row justify-end bg-black/40">
        {/* Backdrop */}
        <Pressable
          onPress={onClose}
          className="absolute inset-0"
        />

        {/* Drawer */}
        <View className="h-full w-[88%] max-w-[420px] bg-white dark:bg-gray-900">
          {/* HEADER */}
          <View className="flex-row items-center justify-between border-b mt-8 border-gray-200 p-4 dark:border-gray-700">
            <Text className="text-base font-semibold text-gray-900 dark:text-white">
              Forward To
            </Text>

            <Pressable
              onPress={onClose}
              className="h-9 w-9 items-center justify-center rounded-full active:bg-gray-100 dark:active:bg-gray-800"
            >
              <X
                size={20}
                color="#6b7280"
              />
            </Pressable>
          </View>

          <ScrollView
            className="flex-1"
            contentContainerClassName="pb-3"
            onScroll={handleScroll}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
          >
            {/* CURRENT CHAT */}
            {currentDestination && (
              <>
                <View className="p-3">
                  <Text className="mb-2 text-xs text-gray-500 dark:text-gray-400">
                    Current Chat
                  </Text>

                  <Pressable
                    onPress={() =>
                      toggleDestination(
                        currentDestination
                      )
                    }
                    className={`flex-row items-center gap-3 rounded-lg p-2 ${
                      selectedDestinations.some(
                        (d) =>
                          d.id ===
                            currentDestination.id &&
                          d.type ===
                            currentDestination.type
                      )
                        ? "bg-indigo-100 dark:bg-indigo-900"
                        : "active:bg-gray-100 dark:active:bg-gray-800"
                    }`}
                  >
                    {currentAvatarUri ? (
                      <Image
                        source={{
                          uri: currentAvatarUri,
                        }}
                        className="h-10 w-10 rounded-full"
                      />
                    ) : (
                      <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-400">
                        <Text className="text-base">
                          {currentDestination.type ===
                          "private"
                            ? "👤"
                            : "👥"}
                        </Text>
                      </View>
                    )}

                    <View className="min-w-0 flex-1">
                      <Text
                        numberOfLines={1}
                        className="font-medium text-gray-900 dark:text-white"
                      >
                        {currentDestination.name}
                      </Text>

                      <Text className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        {currentDestination.type ===
                        "private"
                          ? "Current Chat"
                          : "Current Community"}
                      </Text>
                    </View>
                  </Pressable>
                </View>

                <View className="h-px bg-gray-200 dark:bg-gray-700" />
              </>
            )}

            {/* USERS / COMMUNITIES */}
            <View className="p-3">
              {destinations.map((destination) => {
                const avatarUri = getImageUri(destination.avatar);
  
                const selected =
                  selectedDestinations.some(
                    (d) =>
                      d.id === destination.id &&
                      d.type === destination.type
                  );

                return (
                  <Pressable
                    key={`${destination.type}-${destination.id}`}
                    onPress={() =>
                      toggleDestination(destination)
                    }
                    className={`mb-2 flex-row items-center gap-3 rounded-lg p-2 ${
                      selected
                        ? "bg-indigo-100 dark:bg-indigo-900"
                        : "active:bg-gray-100 dark:active:bg-gray-800"
                    }`}
                  >
                    {avatarUri ? (
                      <Image
                        source={{
                          uri: avatarUri,
                        }}
                        className="h-10 w-10 rounded-full"
                      />
                    ) : destination.type ===
                      "private" ? (
                      <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-400">
                        <Text className="text-base">
                          👤
                        </Text>
                      </View>
                    ) : (
                      <View className="h-10 w-10 items-center justify-center rounded-full bg-indigo-500">
                        <Text className="text-base">
                          👥
                        </Text>
                      </View>
                    )}

                    <View className="min-w-0 flex-1">
                      <Text
                        numberOfLines={1}
                        className="text-sm text-gray-900 dark:text-white"
                      >
                        {destination.name}
                      </Text>

                      <Text className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        {destination.type ===
                        "private"
                          ? "Private Chat"
                          : "Community"}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {/* FOOTER */}
          <View className="border-t border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900">
            <View className="mb-3">
              {/* Selected message previews */}
              {selectedMessages.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerClassName="gap-2 pb-2"
                >
                  {selectedMessages.map((msg) => {
                    const preview = getPreview(msg);

                    const showThumb =
                      (
                        preview.type === "image" ||
                        preview.type === "video" ||
                        preview.type === "gallery" ||
                        preview.type === "gif" ||
                        preview.type === "sticker"
                      ) &&
                      !!preview.thumb;

                    return (
                      <View
                        key={getMessageKey(msg)}
                        className="max-w-[220px] flex-row items-center gap-2 rounded-lg bg-gray-200 px-2 py-2 dark:bg-gray-700"
                      >
                        {showThumb && (
                          <Image
                            source={{
                              uri: getImageUri(preview.thumb)!,
                            }}
                            className="h-9 w-9 rounded-lg"
                          />
                        )}

                        <Text
                          numberOfLines={1}
                          className="max-w-[160px] text-xs text-gray-800 dark:text-gray-200"
                        >
                          {preview.text}
                        </Text>
                      </View>
                    );
                  })}
                </ScrollView>
              )}

              {/* Caption */}
              {canAddCaption && (
                <TextInput
                  value={forwardCaption}
                  onChangeText={setForwardCaption}
                  placeholder="Add a message..."
                  placeholderTextColor="#9ca3af"
                  multiline
                  className="min-h-[46px] rounded-full bg-gray-100 px-4 py-3 text-gray-900 dark:bg-gray-800 dark:text-white"
                />
              )}
            </View>

            {/* SEND */}
            <Pressable
              onPress={onSend}
              disabled={
                selectedDestinations.length === 0
              }
              className={`w-full items-center rounded-lg py-3 ${
                selectedDestinations.length === 0
                  ? "bg-indigo-600/50"
                  : "bg-indigo-600 active:bg-indigo-700"
              }`}
            >
              <Text className="font-medium text-white">
                Forward ({selectedDestinations.length})
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}