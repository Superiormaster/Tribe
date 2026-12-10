import React from "react";

import {
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  ArrowLeft,
  MoreVertical,
} from "lucide-react-native";

interface CallHeaderProps {
  title: string;
  subtitle?: string;
  avatar?: string | null;
  onBack?: () => void;
  onMore?: () => void;
  showBackButton?: boolean;
  showMoreButton?: boolean;
}

export default function CallHeader({
  title,
  subtitle,
  avatar,
  onBack,
  onMore,
  showBackButton = true,
  showMoreButton = false,
}: CallHeaderProps) {
  const initials = title
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <View
      className="
        h-16
        w-full
        flex-row
        items-center
        justify-between
        border-b
        border-gray-700
        bg-gray-800
        px-3
      "
    >
      {/* LEFT SECTION */}
      <View className="min-w-0 flex-1 flex-row items-center gap-3">

        {showBackButton && (
          <Pressable
            onPress={onBack}
            disabled={!onBack}
            hitSlop={8}
            className="
              h-10
              w-9
              shrink-0
              items-center
              justify-center
              rounded-full
            "
          >
            <ArrowLeft
              size={21}
              color="#ffffff"
            />
          </Pressable>
        )}

        {/* AVATAR */}
        <View
          className="
            h-10
            w-10
            shrink-0
            items-center
            justify-center
            overflow-hidden
            rounded-full
            bg-gray-700
          "
        >
          {avatar ? (
            <Image
              source={{ uri: avatar }}
              resizeMode="cover"
              className="h-10 w-10"
            />
          ) : (
            <Text className="text-sm font-bold text-cyan-400">
              {initials || "?"}
            </Text>
          )}
        </View>

        {/* TITLE */}
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="
              text-base
              font-semibold
              text-white
            "
          >
            {title}
          </Text>

          {subtitle ? (
            <Text
              numberOfLines={1}
              className="
                mt-0.5
                text-xs
                text-gray-400
              "
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {/* MORE OPTIONS */}
      {showMoreButton && (
        <Pressable
          onPress={onMore}
          disabled={!onMore}
          hitSlop={8}
          className="
            ml-2
            h-10
            w-10
            items-center
            justify-center
            rounded-full
          "
        >
          <MoreVertical
            size={21}
            color="#ffffff"
          />
        </Pressable>
      )}
    </View>
  );
}