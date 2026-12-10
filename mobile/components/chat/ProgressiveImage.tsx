import React, {
  useEffect,
  useState,
} from "react";

import {
  Image,
  Pressable,
  View,
} from "react-native";

import {
  normalizeImageUri,
} from "@/utils/normalizeImageUri";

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
  const [loaded, setLoaded] = useState(false);

  const imageUri = normalizeImageUri(src);
  const thumbnailUri = normalizeImageUri(thumb);

  useEffect(() => {
    setLoaded(false);
  }, [imageUri, thumbnailUri]);

  if (!imageUri && !thumbnailUri) {
    return null;
  }

  const content = (
    <View
      className={`relative overflow-hidden ${className}`}
    >
      {/* Thumbnail */}
      {thumbnailUri && !loaded && (
        <Image
          source={{ uri: thumbnailUri }}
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
      {(imageUri || thumbnailUri) && (
        <Image
          source={{
            uri: imageUri || thumbnailUri!,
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
      )}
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