import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  FilePlus2,
  Plus,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import PremiumHeader from "@/components/premium/PremiumHeader";
import PremiumContentList from "@/components/premium/PremiumContentList";
import PremiumPostCard from "@/components/premium/PremiumPostCard";

import {
  getPremium,
  getPremiumContent,
} from "@/lib/premium/api";

import type {
  CreatorPremium,
  PremiumPost,
} from "@/lib/premium/types";

interface PremiumContentScreenProps {
  premiumId: string;
}

export default function CreatorPremiumContentScreen({
  premiumId,
}: PremiumContentScreenProps) {
  const navigation = useNavigation();

  const [premium, setPremium] = useState<CreatorPremium | null>(null);
  const [posts, setPosts] = useState<PremiumPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isDark = false;

  useEffect(() => {
    loadPremium();
  }, [premiumId]);

  async function loadPremium() {
    try {
      setLoading(true);
      setError(null);

      const [premiumData, contentData] = await Promise.all([
        getPremium(premiumId),
        getPremiumContent(premiumId),
      ]);
      
      setPremium(premiumData);
      setPosts(contentData);
    } catch (err: any) {
      setError(
        err?.message || "Unable to load premium content."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleAddContent() {
    Alert.alert(
      "Premium content",
      "The premium post management endpoint has not been added to the backend yet."
    );
  }

  if (loading) {
    return (
      <View
        className={
          isDark
            ? "flex-1 items-center justify-center bg-gray-950"
            : "flex-1 items-center justify-center bg-white"
        }
      >
        <ActivityIndicator size="large" />

        <Text
          className={
            isDark
              ? "mt-3 text-sm text-gray-400"
              : "mt-3 text-sm text-gray-600"
          }
        >
          Loading content...
        </Text>
      </View>
    );
  }

  if (error || !premium) {
    return (
      <View
        className={
          isDark
            ? "flex-1 bg-gray-950"
            : "flex-1 bg-white"
        }
      >
        <PremiumHeader
          title="Premium Content"
          showBack
          onBack={() =>
            navigation.navigate(
              `/premium/creator/${premiumId}`
            )
          }
        />

        <View className="flex-1 items-center justify-center px-6">
          <Text
            className={
              isDark
                ? "text-center text-base text-red-400"
                : "text-center text-base text-red-600"
            }
          >
            {error || "Premium content not found."}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View
      className={
        isDark
          ? "flex-1 bg-gray-950"
          : "flex-1 bg-white"
      }
    >
      <PremiumHeader
        title="Premium Content"
        subtitle={premium.title}
        showBack
        onBack={() =>
          navigation.navigate(
            `/premium/creator/${premium.id}`
          )
        }
      />

      <ScrollView
        className={
          isDark
            ? "flex-1 bg-gray-950"
            : "flex-1 bg-white"
        }
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 40,
        }}
      >
        {/* Product information */}
        <View
          className={
            isDark
              ? "rounded-2xl bg-gray-900 p-4"
              : "rounded-2xl bg-gray-100 p-4"
          }
        >
          <Text
            className={
              isDark
                ? "text-lg font-semibold text-white"
                : "text-lg font-semibold text-gray-900"
            }
          >
            {premium.title}
          </Text>

          {premium.description ? (
            <Text
              className={
                isDark
                  ? "mt-2 text-sm leading-5 text-gray-400"
                  : "mt-2 text-sm leading-5 text-gray-600"
              }
            >
              {premium.description}
            </Text>
          ) : null}

          <View className="mt-3 flex-row items-center">
            <View
              className={`rounded-full px-3 py-1 ${
                premium.status === "published"
                  ? "bg-green-100 dark:bg-green-950"
                  : "bg-yellow-100 dark:bg-yellow-950"
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  premium.status === "published"
                    ? "text-green-700 dark:text-green-400"
                    : "text-yellow-700 dark:text-yellow-400"
                }`}
              >
                {premium.status.toUpperCase()}
              </Text>
            </View>

            <Text
              className={
                isDark
                  ? "ml-3 text-xs text-gray-500"
                  : "ml-3 text-xs text-gray-500"
              }
            >
              {premium.premium_type}
            </Text>
          </View>
        </View>

        {/* Content header */}
        <View className="mt-7 flex-row items-center justify-between">
          <View className="flex-1">
            <Text
              className={
                isDark
                  ? "text-lg font-semibold text-white"
                  : "text-lg font-semibold text-gray-900"
              }
            >
              Content
            </Text>

            <Text
              className={
                isDark
                  ? "mt-1 text-sm text-gray-400"
                  : "mt-1 text-sm text-gray-600"
              }
            >
              {posts.length}{" "}
              {posts.length === 1 ? "item" : "items"}
            </Text>
          </View>

          <View className="ml-3">
            <View className="rounded-xl bg-indigo-600 px-4 py-3">
              <Text
                className="text-sm font-semibold text-white"
                onPress={handleAddContent}
              >
                + Add content
              </Text>
            </View>
          </View>
        </View>

        {/* Content list */}
        <View className="mt-6">
          <PremiumContentList
            posts={posts}
            loading={false}
            error={null}
            emptyMessage="No premium content has been added yet."
          />
        </View>
      </ScrollView>
    </View>
  );
}