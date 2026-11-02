import React from "react";
import {
  Pressable,
  Text,
  View,
} from "react-native";

import {
  ThumbsUp,
  MessageCircle,
  Share2,
  ChartNoAxesColumn,
} from "lucide-react-native";

import { formatCount } from "@/utils/formatCount";

interface Props {
  liked: boolean;
  likes: number;
  comments: number;
  views: number;

  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  onRepost: () => void;
}

export default function MediaActions({
  liked,
  likes,
  comments,
  views,
  onLike,
  onComment,
  onShare,
  onRepost,
}: Props) {
  return (
    <View className="flex-row items-center justify-around border-t border-gray-600 p-4 dark:border-gray-800">
      {/* Like */}
      <Pressable
        onPress={onLike}
        className="flex-row items-center gap-1"
      >
        <ThumbsUp
          size={20}
          color={liked ? "#2563eb" : "#6b7280"}
          fill={liked ? "#2563eb" : "transparent"}
        />

        {likes > 0 && (
          <Text
            className={
              liked
                ? "text-sm text-blue-600"
                : "text-sm text-gray-500"
            }
          >
            {formatCount(likes)}
          </Text>
        )}
      </Pressable>

      {/* Comments */}
      <Pressable
        onPress={onComment}
        className="flex-row items-center gap-1"
      >
        <MessageCircle
          size={20}
          color="#6b7280"
        />

        <Text className="text-sm text-gray-500">
          {formatCount(comments)}
        </Text>
      </Pressable>

      {/* Share */}
      <Pressable
        onPress={onShare}
        className="flex-row items-center gap-1"
      >
        <Share2
          size={20}
          color="#6b7280"
        />
      </Pressable>

      {/* Views */}
      <View className="flex-row items-center gap-1">
        <ChartNoAxesColumn
          size={20}
          color="#6b7280"
        />

        <Text className="text-sm text-gray-500">
          {formatCount(views)}
        </Text>
      </View>
    </View>
  );
}