import React, {
useCallback,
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
onGifSelect: (gif: any) => void;
};

export default function GifSection({
query,
onGifSelect,
}: Props) {
const GIPHY_KEY =
process.env.EXPO_PUBLIC_GIPHY_KEY;

const [gifs, setGifs] = useState<any[]>([]);
const [loading, setLoading] = useState(false);

const fetchGifs = useCallback(
async (search = "trending") => {
if (!GIPHY_KEY) {
console.warn(
"[GifSection] Missing EXPO_PUBLIC_GIPHY_KEY"
);
setGifs([]);
return;
}

  try {
    setLoading(true);

    const endpoint =
      search === "trending"
        ? `https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY_KEY}&limit=24`
        : `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_KEY}&q=${encodeURIComponent(search)}&limit=24`;

    const res = await fetch(endpoint);

    if (!res.ok) {
      throw new Error(
        `GIPHY request failed: ${res.status}`
      );
    }

    const data = await res.json();

    setGifs(data.data || []);
  } catch (error) {
    console.error(
      "[GifSection] Fetch failed:",
      error
    );

    setGifs([]);
  } finally {
    setLoading(false);
  }
},
[GIPHY_KEY]

);

useEffect(() => {
const search =
query.trim().length > 1
? query.trim()
: "trending";

fetchGifs(search);

}, [query, fetchGifs]);

if (loading) {
return (
<View className="flex-1 items-center justify-center">
<ActivityIndicator
size="small"
color="#6366f1"
/>

    <Text className="mt-2 text-sm text-gray-400">
      Loading GIFs...
    </Text>
  </View>
);

}

return (
<View className="flex-1">
<FlatList
data={gifs}
keyExtractor={(item) => item.id}
numColumns={2}
showsVerticalScrollIndicator={false}
contentContainerStyle={{
paddingHorizontal: 4,
paddingBottom: 16,
}}
columnWrapperStyle={{
gap: 8,
}}
ItemSeparatorComponent={() => (
<View className="h-2" />
)}
renderItem={({ item }) => {
const gifUrl =
item.images?.fixed_width?.url;

      if (!gifUrl) return null;

      return (
        <Pressable
          onPress={() => onGifSelect(item)}
          className="flex-1 overflow-hidden rounded-xl"
          android_ripple={{
            color: "#6366f133",
          }}
        >
          <Image
            source={{ uri: gifUrl }}
            resizeMode="cover"
            className="h-36 w-full rounded-xl"
          />
        </Pressable>
      );
    }}
    ListEmptyComponent={() => (
      <View className="flex-1 items-center justify-center py-10">
        <Text className="text-sm text-gray-400">
          No GIFs found.
        </Text>
      </View>
    )}
  />
</View>

);
}