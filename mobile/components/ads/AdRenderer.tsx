import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";
import { WebView } from "react-native-webview";

import type { Ad } from "@/lib/ads";

type AdRendererProps = {
  ad: Ad;
  className?: string;
};

export default function AdRenderer({
  ad,
  className = "",
}: AdRendererProps) {
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const handleOpenTarget = useCallback(async () => {
    if (!ad.target_url) return;

    try {
      const supported = await Linking.canOpenURL(ad.target_url);

      if (supported) {
        await Linking.openURL(ad.target_url);
      }
    } catch (error: unknown) {
      console.error("Unable to open ad destination:", error);
    }
  }, [ad.target_url]);

  if (ad.type === "custom") {
    if (!ad.image_url) {
      return null;
    }

    return (
      <View className={className}>
        <Pressable
          onPress={handleOpenTarget}
          accessibilityRole="link"
          accessibilityLabel={ad.title || ad.name}
          disabled={!ad.target_url}
          className="overflow-hidden rounded-xl"
        >
          <Image
            source={{ uri: ad.image_url }}
            accessibilityLabel={ad.title || ad.name}
            resizeMode="cover"
            className="w-full rounded-xl"
            style={{ aspectRatio: 16 / 9 }}
          />
        </Pressable>
      </View>
    );
  }

  if (!ad.html_code) {
    return null;
  }

  return (
    <View className={className}>
      <View className="w-full overflow-hidden">
        {loading && !failed && (
          <View className="absolute inset-0 z-10 items-center justify-center">
            <ActivityIndicator size="small" />
          </View>
        )}

        {failed ? (
          <View className="items-center justify-center p-4">
            <Text className="text-sm text-gray-500">
              Advertisement could not be loaded.
            </Text>
          </View>
        ) : (
          <WebView
            key={ad.id}
            source={{
              html: ad.html_code,
              baseUrl: "https://localhost/",
            }}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={false}
            originWhitelist={["*"]}
            onLoad={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setFailed(true);
            }}
            onHttpError={() => {
              setLoading(false);
              setFailed(true);
            }}
            style={{
              width: "100%",
              minHeight: 100,
              backgroundColor: "transparent",
            }}
          />
        )}
      </View>
    </View>
  );
}