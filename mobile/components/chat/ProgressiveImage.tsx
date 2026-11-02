import React, {
  useEffect,
  useState,
} from "react";
import {
  Image,
  Pressable,
  View,
} from "react-native";

type Props = {
  src?: string;
  thumb?: string;
  className?: string;
  onClick?: () => void;
  priority?: boolean;
};

export default function ProgressiveImage({
  src,
  thumb,
  className = "",
  onClick,
  priority = false,
}: Props) {
  const [loaded, setLoaded] =
    useState(false);

  useEffect(() => {
    setLoaded(false);
  }, [src]);

  if (!src && !thumb) {
    return null;
  }

  const content = (
    <View
      className={`relative overflow-hidden ${className}`}
    >
      {/* Thumbnail */}
      {thumb && !loaded && (
        <Image
          source={{ uri: thumb }}
          resizeMode="cover"
          className="
            absolute
            inset-0
            h-full
            w-full
          "
          blurRadius={12}
        />
      )}

      {/* Full media */}
      <Image
        source={{
          uri: src || thumb,
        }}
        resizeMode="cover"
        onLoad={() => setLoaded(true)}
        className={`
          h-full
          w-full
          ${
            loaded
              ? "opacity-100"
              : "opacity-0"
          }
        `}
      />
    </View>
  );

  if (onClick) {
    return (
      <Pressable
        onPress={onClick}
        className="overflow-hidden"
      >
        {content}
      </Pressable>
    );
  }

  return content;
}