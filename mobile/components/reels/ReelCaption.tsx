import { useState } from "react";
import {
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";

interface ReelCaptionProps {
  reel: any;
  currentUser: any;
  starredUsers: Set<number>;
  toggleStar: (userId: number) => void;
}

function CaptionText({
  text,
  expanded,
}: {
  text: string;
  expanded: boolean;
}) {
  if (!text) return null;

  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
  const parts = text.split(urlRegex);

  return (
    <Text
      className={`text-sm text-white ${
        expanded ? "" : "max-h-5"
      }`}
      numberOfLines={expanded ? undefined : 1}
      ellipsizeMode="tail"
    >
      {parts.map((part, index) => {
        const isUrl =
          /^https?:\/\//i.test(part) ||
          /^www\./i.test(part);

        if (!isUrl) {
          return (
            <Text key={index}>
              {part}
            </Text>
          );
        }

        const url = /^https?:\/\//i.test(part)
          ? part
          : `https://${part}`;

        return (
          <Text
            key={index}
            className="text-indigo-300"
            onPress={() => Linking.openURL(url)}
          >
            {part}
          </Text>
        );
      })}
    </Text>
  );
}

export default function ReelCaption({
  reel,
  currentUser,
  starredUsers,
  toggleStar,
}: ReelCaptionProps) {
  const [expanded, setExpanded] = useState(false);

  const isStarred = starredUsers.has(reel.user?.id);

  return (
    <View className="absolute inset-x-0 bottom-0 z-20">
      {/* Bottom gradient approximation */}
      <View className="absolute inset-x-0 bottom-0 h-52 bg-black/60" />

      {/* Caption */}
      <View className="relative px-4 pb-3">
        {/* User + Star */}
        <View className="flex-row items-center min-w-0">
          <Text
            className="mr-2 flex-1 font-bold text-white"
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            @{reel.user?.username}
          </Text>

          {reel.user?.id !== currentUser?.id && (
            <Pressable
              onPress={() =>
                toggleStar(reel.user.id)
              }
              className={`shrink-0 rounded-full px-3 py-1 ${
                isStarred
                  ? "bg-white"
                  : "bg-black/30"
              }`}
            >
              <Text
                className={`text-xs font-medium ${
                  isStarred
                    ? "text-black"
                    : "text-white"
                }`}
              >
                {isStarred ? "⭐" : "⭐ Star"}
              </Text>
            </Pressable>
          )}
        </View>

        {/* Caption */}
        <View className="mt-2 max-w-[70%]">
          <View className="flex-row items-end">
            <View className="flex-1">
              <CaptionText
                text={reel.caption ?? ""}
                expanded={expanded}
              />
            </View>

            {reel.caption?.length > 60 &&
              !expanded && (
                <Pressable
                  onPress={() =>
                    setExpanded(true)
                  }
                  className="ml-1 shrink-0"
                >
                  <Text className="text-xs text-gray-300">
                    more
                  </Text>
                </Pressable>
              )}
          </View>

          {expanded &&
            reel.caption?.length > 60 && (
              <Pressable
                onPress={() =>
                  setExpanded(false)
                }
                className="mt-1"
              >
                <Text className="text-xs text-gray-300">
                  less
                </Text>
              </Pressable>
            )}
        </View>
      </View>
    </View>
  );
}