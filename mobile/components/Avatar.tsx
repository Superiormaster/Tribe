import React from "react";
import {
  Image,
  Text,
  View,
} from "react-native";

type AvatarProps = {
  username?: string;
  email?: string;
  avatarUrl?: string;
  size?: number;
};

export default function Avatar({
  username,
  email,
  avatarUrl,
  size = 40,
}: AvatarProps) {
  const abbreviation = username
    ? username.slice(0, 2).toUpperCase()
    : email
    ? email.slice(0, 2).toUpperCase()
    : "??";

  if (avatarUrl) {
    return (
      <Image
        source={{ uri: avatarUrl }}
        accessibilityLabel={
          username || email || "avatar"
        }
        className="
          rounded-full
          border-2
          border-gray-400
          dark:border-white
        "
        style={{
          width: size,
          height: size,
        }}
        resizeMode="cover"
      />
    );
  }

  return (
    <View
      className="
        rounded-full
        bg-gray-400
        items-center
        justify-center
      "
      style={{
        width: size,
        height: size,
      }}
    >
      <Text className="text-white text-sm font-medium">
        {abbreviation}
      </Text>
    </View>
  );
}