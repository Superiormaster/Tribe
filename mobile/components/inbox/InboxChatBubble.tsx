import React from "react";
import { Text, View } from "react-native";
import { Pin } from "lucide-react-native";

import { formatChatTime } from "@/utils/inbox/formatChatTime";
import {
  getOfflinePreview,
  getPreviewData,
} from "@/utils/inbox/preview";
import { getDisplayData } from "@/utils/inbox/display";

import {
  Clock3,
  Check,
  CheckCheck,
  AlertCircle,
  Image as ImageIcon,
  Video,
  Images,
  Mic,
  FileImage,
  FileText,
  Sticker,
  AtSign,
} from "lucide-react-native";

interface Props {
  chat: any;
  draft: any;
  pending: any;
  currentUserId: number;
}

export default function InboxChatBubble({
  chat,
  draft,
  pending,
  currentUserId,
}: Props) {
  const preview = getPreviewData(chat, currentUserId);

  const PreviewIcon = ({
    type,
    color = "#9ca3af",
  }: {
    type: string | null;
    color?: string;
  }) => {
    if (!type) return null;

    const props = {
      size: 15,
      strokeWidth: 2,
      color,
    };

    switch (type) {
      case "image":
        return <ImageIcon {...props} />;

      case "video":
        return <Video {...props} />;

      case "gallery":
        return <Images {...props} />;

      case "audio":
        return <Mic {...props} />;

      case "gif":
        return <FileImage {...props} />;

      case "sticker":
        return <Sticker {...props} />;

      case "file":
        return <FileText {...props} />;

      default:
        return null;
    }
  };

  const {
    displayTime,
    showingDraft,
    showingPending,
  } = getDisplayData(chat, draft, pending);

  const isCommunity =
    chat.chat_type === "community" ||
    !!chat.community_id ||
    !!chat.communityId;

  const title = isCommunity
    ? (
        chat.community_name ??
        pending?.community_name ??
        pending?.name ??
        "Community"
      )
    : chat.username;

  const senderName = isCommunity
    ? (
        preview.sender ??
        chat.sender_username ??
        chat.username ??
        "Unknown"
      )
    : preview.sender;

  return (
    <View className="min-w-0 flex-1 gap-2">
      {/* CHAT / COMMUNITY NAME */}
      <View className="flex-row items-center justify-between">
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          className="mr-2 flex-1 font-semibold text-gray-700 dark:text-white"
        >
          {title ?? "Unknown"}
        </Text>

        <View className="relative">
          <Text
            numberOfLines={1}
            className="text-xs text-gray-400"
          >
            {formatChatTime(displayTime)}
          </Text>

          {chat.pinned && (
            <View className="absolute -right-1 -top-3">
              <Pin
                size={12}
                color="#3b82f6"
                fill="#3b82f6"
              />
            </View>
          )}
        </View>
      </View>

      {/* LAST MESSAGE */}
      <View className="mt-1 flex-row items-center gap-2">
        {showingDraft ? (
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="flex-1 text-sm text-gray-500"
          >
            <Text className="text-yellow-500">
              Draft:{" "}
            </Text>
            {draft?.text}
          </Text>
        ) : showingPending ? (
          (() => {
            const offlinePreview =
              getOfflinePreview(pending);

            return (
              <View className="min-w-0 flex-1 flex-row items-center">
                {offlinePreview.icon && (
                  <View className="mr-1 shrink-0">
                    <PreviewIcon
                      type={offlinePreview.icon}
                      color="#eab308"
                    />
                  </View>
                )}

                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  className="flex-1 text-sm text-yellow-500"
                >
                  {offlinePreview.text}
                </Text>
              </View>
            );
          })()
        ) : (
          <View className="min-w-0 flex-1 flex-row items-center">
            {/* MESSAGE / CALL STATUS */}
            {preview.isMine && (
              <View className="mr-1 shrink-0 flex-row items-center">
                {chat.last_item_type === "call" ||
                chat.media_type === "call" ? (
                  <Check
                    size={14}
                    color="#9ca3af"
                  />
                ) : (
                  (() => {
                    switch (preview.status) {
                      case "pending":
                      case "sending":
                        return (
                          <Clock3
                            size={14}
                            color="#9ca3af"
                          />
                        );
            
                      case "sent":
                        return (
                          <Check
                            size={14}
                            color="#9ca3af"
                          />
                        );
            
                      case "delivered":
                        return (
                          <CheckCheck
                            size={14}
                            color="#9ca3af"
                          />
                        );
            
                      case "seen":
                        return (
                          <CheckCheck
                            size={14}
                            color="#818cf8"
                          />
                        );
            
                      case "failed":
                        return (
                          <AlertCircle
                            size={14}
                            color="#ef4444"
                          />
                        );
            
                      default:
                        return null;
                    }
                  })()
                )}
              </View>
            )}

            {/* MENTION */}
            {preview.mentioned && (
              <View className="mr-1 shrink-0 flex-row items-center">
                <AtSign
                  size={16}
                  strokeWidth={3}
                  color="#6366f1"
                />
              </View>
            )}

            {/* MESSAGE */}
            <View className="min-w-0 flex-1 flex-row items-center">
            
              {/* SENDER NAME */}
              <Text
                numberOfLines={1}
                className="mr-1 shrink-0 text-sm text-gray-500"
              >
                {senderName}:
              </Text>
            
              {/* MEDIA ICON */}
              {preview.previewIcon && (
                <View className="mx-1 shrink-0">
                  <PreviewIcon type={preview.previewIcon} />
                </View>
              )}
            
              {/* MESSAGE TEXT */}
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                className="min-w-0 flex-1 text-sm text-gray-500"
              >
                {preview.text}
              </Text>
            
            </View>
          </View>
        )}

        {/* UNSEEN COUNT */}
        {(chat.unseen ?? 0) > 0 && (
          <View className="shrink-0 rounded-full bg-red-500 px-2">
            <Text className="text-xs text-white">
              {chat.unseen}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}