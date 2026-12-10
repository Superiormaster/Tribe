import React, { ReactNode } from "react";
import {
  View,
  Image,
  ImageSourcePropType,
  StyleSheet,
} from "react-native";

interface Props {
  children: ReactNode;
  tigerImage?: ImageSourcePropType;
}

export default function CommunityChatBackground({
  children,
  tigerImage,
}: Props) {
  return (
    <View className="flex-1 overflow-hidden bg-gray-300 dark:bg-gray-900">

      {/* Tiger watermark */}
      {tigerImage && (
        <View
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          className="items-center justify-center"
        >
          <Image
            source={tigerImage}
            resizeMode="contain"
            className="w-[99%] h-full opacity-[0.07] dark:opacity-[0.06]"
          />
        </View>
      )}

      {/* Background atmosphere */}
      <View
        pointerEvents="none"
        className="absolute inset-0 bg-white/10 dark:bg-black/10"
      />

      {/* Community chat content */}
      <View className="flex-1">
        {children}
      </View>

    </View>
  );
}