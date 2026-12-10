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

export default function PrivateChatBackground({
  children,
  tigerImage,
}: Props) {
  return (
    <View className="flex-1 overflow-hidden bg-gray-300 dark:bg-[#0b141a]">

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
            className="w-[99%] h-full opacity-[0.09] dark:opacity-[0.07]"
          />
        </View>
      )}

      {/* Light mode overlay */}
      <View
        pointerEvents="none"
        className="absolute inset-0 bg-white/10 dark:bg-transparent"
      />

      {/* Chat content */}
      <View className="flex-1">
        {children}
      </View>

    </View>
  );
}