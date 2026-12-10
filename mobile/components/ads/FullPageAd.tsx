import {
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  getPublicAds,
} from "@/lib/ads";

import type {
  Ad,
} from "@/lib/ads";

import AdRenderer from "./AdRenderer";

type FullPageAdProps = {
  isOpen?: boolean;
  onClose?: () => void;
};

export default function FullPageAd({
  isOpen = true,
  onClose,
}: FullPageAdProps) {
  const [ad, setAd] = useState<Ad | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let cancelled = false;

    async function loadAd() {
      try {
        setLoading(true);

        const response = await getPublicAds("full_page");

        if (cancelled) return;

        setAd(response.results[0] ?? null);
      } catch (error: unknown) {
        console.error(
          "Failed to load full-page advertisement:",
          error
        );

        if (!cancelled) {
          setAd(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAd();

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => onClose?.()}
    >
      <View className="flex-1 items-center justify-center bg-black/90 p-4">
        <View className="max-h-[90%] w-full max-w-5xl overflow-hidden rounded-2xl border border-zinc-700 bg-gray-900 p-4">
          <Pressable
            onPress={() => onClose?.()}
            accessibilityRole="button"
            accessibilityLabel="Close advertisement"
            className="absolute right-3 top-3 z-10 h-9 w-9 items-center justify-center rounded-full bg-zinc-800"
          >
            <Text className="text-xl text-white">×</Text>
          </Pressable>

          <Text className="mb-4 pr-10 text-sm text-zinc-400">
            Advertisement
          </Text>

          {loading ? (
            <View className="items-center justify-center py-12">
              <ActivityIndicator size="large" color="#FFFFFF" />
            </View>
          ) : ad ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ flexGrow: 1 }}
            >
              <View className="w-full">
                <AdRenderer ad={ad} />
              </View>
            </ScrollView>
          ) : (
            <View className="items-center justify-center py-8">
              <Text className="text-sm text-zinc-500">
                No advertisement available.
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}