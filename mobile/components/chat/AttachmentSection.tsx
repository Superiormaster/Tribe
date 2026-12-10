import React from "react";
import { Pressable, Text, View } from "react-native";
import { Camera, Image } from "lucide-react-native";

type Props = {
  onCamera: () => void;
  onMedia: () => void;
};

export default function AttachmentSection({
  onCamera,
  onMedia,
}: Props) {
  return (
    <View className="flex-row items-center justify-center gap-6 py-4">
      <Pressable
        onPress={onCamera}
        className="items-center gap-2"
      >
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/20">
          <Camera size={24} color="#60a5fa" />
        </View>

        <Text className="text-xs text-gray-700 dark:text-gray-300">
          Camera
        </Text>
      </Pressable>

      <Pressable
        onPress={onMedia}
        className="items-center gap-2"
      >
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-pink-500/20">
          <Image size={24} color="#f472b6" />
        </View>

        <Text className="text-xs text-gray-700 dark:text-gray-300">
          Gallery
        </Text>
      </Pressable>
    </View>
  );
}