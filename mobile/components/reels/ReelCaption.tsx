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
      className="text-sm text-white"
      numberOfLines={expanded ? undefined : 1}
      ellipsizeMode="tail"
    >
      {parts.map((part, index) => {
        const isUrl =
          /^https?:\/\//i.test(part) ||
          /^www\./i.test(part);

        if (!isUrl) {
          return <Text key={index}>{part}</Text>;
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
        <View className="flex-row items-center self-start">
          <Text
            className="mr-2 shrink font-bold text-white"
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            @{reel.user?.username}
          </Text>
        
          {reel.user?.id !== currentUser?.id && (
            <Pressable
              onPress={() => toggleStar(reel.user.id)}
              hitSlop={8}
              className={`rounded-full px-3 py-1 ${
                isStarred ? "bg-white" : "bg-black/30"
              }`}
            >
              <Text
                className={`text-xs font-medium ${
                  isStarred ? "text-black" : "text-white"
                }`}
              >
                {isStarred ? "⭐" : "⭐ Star"}
              </Text>
            </Pressable>
          )}
        </View>

        {/* Caption */}
        {reel.caption?.length > 0 && (
          <View className="mt-2 max-w-[85%]">
            <CaptionText
              text={reel.caption}
              expanded={expanded}
            />
        
            {reel.caption.length > 60 && (
              <Pressable
                onPress={() => setExpanded(prev => !prev)}
                hitSlop={8}
                className="self-start mt-1"
              >
                <Text className="text-xs font-semibold text-gray-300">
                  {expanded ? "less" : "more"}
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </View>
  );
}