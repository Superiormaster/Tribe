import React from "react";
import {
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";

interface Props {
  caption?: string;
  more: () => void;
}

export default function MediaCaption({
  caption,
  more,
}: Props) {
  if (!caption) return null;

  const parts = caption.split(
    /(https?:\/\/[^\s]+|www\.[^\s]+|[A-Za-z0-9.-]+\.[A-Za-z]{2,}(?:\/[^\s]*)?)/g
  );

  const openLink = async (url: string) => {
    const normalizedUrl = url.startsWith("http")
      ? url
      : `https://${url}`;

    try {
      await Linking.openURL(normalizedUrl);
    } catch {
      // Ignore invalid/unopenable links
    }
  };

  return (
    <View className="px-4 py-3">
      <Text
        numberOfLines={3}
        className="mb-2 text-gray-600 dark:text-gray-300"
      >
        {parts.map((part, index) => {
          const isLink =
            /^https?:\/\//i.test(part) ||
            /^www\./i.test(part) ||
            /^[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(part);

          if (!isLink) {
            return (
              <Text key={index}>
                {part}
              </Text>
            );
          }

          return (
            <Text
              key={index}
              onPress={() => openLink(part)}
              className="text-indigo-400 underline"
            >
              {part}
            </Text>
          );
        })}
      </Text>

      {caption.length > 150 && (
        <Pressable
          onPress={more}
          className="mt-1 self-start"
        >
          <Text className="text-sm font-medium text-indigo-600">
            More
          </Text>
        </Pressable>
      )}
    </View>
  );
}