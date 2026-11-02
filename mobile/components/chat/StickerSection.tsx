import React, {
  useEffect,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

type Props = {
  query: string;
  onStickerSelect: (sticker: any) => void;
};

export default function StickerSection({
  query,
  onStickerSelect,
}: Props) {
  const GIPHY_KEY =
    process.env.EXPO_PUBLIC_GIPHY_KEY!;

  const [stickers, setStickers] =
    useState<any[]>([]);

  const [loading, setLoading] =
    useState(false);

  const fetchStickers = async (
    search = "funny"
  ) => {
    try {
      setLoading(true);

      const endpoint =
        search === "trending"
          ? `https://api.giphy.com/v1/stickers/trending?api_key=${GIPHY_KEY}&limit=24`
          : `https://api.giphy.com/v1/stickers/search?api_key=${GIPHY_KEY}&q=${encodeURIComponent(search)}&limit=24`;

      const res = await fetch(endpoint);

      if (!res.ok) {
        throw new Error(
          `GIPHY request failed: ${res.status}`
        );
      }

      const data = await res.json();

      setStickers(data.data || []);
    } catch (err) {
      console.log(
        "[StickerSection] Failed to fetch stickers:",
        err
      );

      setStickers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (query.trim().length > 1) {
      fetchStickers(query.trim());
    } else {
      fetchStickers("trending");
    }
  }, [query]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator
          size="small"
          color="#9ca3af"
        />

        <Text className="mt-2 text-sm text-gray-400">
          Loading Stickers...
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={stickers}
      keyExtractor={(sticker) =>
        String(sticker.id)
      }
      numColumns={3}
      showsVerticalScrollIndicator={false}
      contentContainerClassName="p-1"
      columnWrapperClassName="gap-3"
      ItemSeparatorComponent={() => (
        <View className="h-3" />
      )}
      renderItem={({ item: sticker }) => {
        const imageUrl =
          sticker?.images?.fixed_width?.url;

        if (!imageUrl) {
          return (
            <View className="flex-1" />
          );
        }

        return (
          <Pressable
            onPress={() =>
              onStickerSelect(sticker)
            }
            className="
              flex-1
              overflow-hidden
              rounded-xl
            "
          >
            <Image
              source={{
                uri: imageUrl,
              }}
              resizeMode="contain"
              className="
                h-28
                w-full
              "
            />
          </Pressable>
        );
      }}
    />
  );
}