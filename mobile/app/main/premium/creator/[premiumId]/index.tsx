import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  View,
} from "react-native";
import { FileText, Pencil, Upload } from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";
import PremiumHeader from "@/components/premium/PremiumHeader";
import PremiumPrice from "@/components/premium/PremiumPrice";
import CreatorPremiumStats from "@/components/premium/CreatorPremiumStats";
import PremiumAccessButton from "@/components/premium/PremiumAccessButton";
import { getPremium, getMyPremiums, publishCreatorPremium } from "@/lib/premium/api";

import type { CreatorPremium } from "@/lib/premium/types";

interface CreatorPremiumDetailScreenProps {
  premiumId: string;
}

export default function CreatorPremiumDetailScreen({
  premiumId,
}: CreatorPremiumDetailScreenProps) {
  const navigation = useNavigation();

  const [premium, setPremium] = useState<CreatorPremium | null>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const videoUrl = premium?.video_media?.original_url;

  const coverUrl =
    premium?.cover_media?.thumbnail_url ||
    premium?.cover_media?.original_url ||
    premium?.cover_image ||
    null;
  
  const hasVideo = Boolean(videoUrl);
  const hasCover = Boolean(coverUrl);

  const isDark = false;

  useEffect(() => {
    loadPremium();
  }, [premiumId]);

  async function loadPremium() {
    try {
      setLoading(true);
      setError(null);

      const data = await getPremium(Number(premiumId));
      setPremium(data);
    } catch (err: any) {
      setError(
        err?.message || "Unable to load this premium content."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handlePublish() {
    if (!premium || publishing) return;

    Alert.alert(
      "Publish premium?",
      "Once published, this premium content can be discovered and purchased by users.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Publish",
          onPress: async () => {
            try {
              setPublishing(true);

              const updated = await publishCreatorPremium(premium.id);

              setPremium(updated);

              Alert.alert(
                "Published",
                "Your premium content is now published."
              );
            } catch (err: any) {
              Alert.alert(
                "Unable to publish",
                err?.message || "Something went wrong. Please try again."
              );
            } finally {
              setPublishing(false);
            }
          },
        },
      ]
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
          Loading premium...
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
          title="Premium"
          showBack
          onBack={() => navigation.navigate("/premium/creator")}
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

  const isDraft = premium.status === "draft";
  const isPublished = premium.status === "published";
  const isArchived = premium.status === "archived";

  return (
    <View
      className={
        isDark
          ? "flex-1 bg-gray-950"
          : "flex-1 bg-white"
      }
    >
      <PremiumHeader
        title="Manage Premium"
        subtitle={premium.title}
        showBack
        onBack={() => navigation.navigate("/premium/creator")}
        actionLabel="Edit"
        onAction={() =>
          navigation.navigate(
            `/premium/creator/${premium.id}/edit`
          )
        }
        actionDisabled={publishing}
      />

      <ScrollView
        className={isDark ? "flex-1 bg-gray-950" : "flex-1 bg-white"}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 40,
        }}
      >
        {/* Cover */}
        {premium.cover_image ? (
          <View className="mb-5 overflow-hidden rounded-2xl">
            <View className="h-52 w-full bg-gray-200 dark:bg-gray-800">
              {/* Keep the actual image rendering consistent with the
                  existing project image component if one is available. */}
            </View>
          </View>
        ) : null}
        {/* PREMIUM MEDIA PREVIEW */}
<div className="mb-6 overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-950">
  {hasVideo ? (
    <video
      key={videoUrl}
      src={videoUrl!}
      poster={premium.video_media?.thumbnail_url || undefined}
      controls
      playsInline
      preload="metadata"
      className="max-h-[480px] w-full bg-black object-contain"
    >
      Your browser does not support video playback.
    </video>
  ) : hasCover ? (
    <img
      src={coverUrl!}
      alt={premium.title}
      className="h-64 w-full object-cover sm:h-80"
      onError={(event) => {
        event.currentTarget.style.display = "none";
      }}
    />
  ) : (
    <div className="flex h-64 flex-col items-center justify-center gap-3 text-gray-500 dark:text-gray-400">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-200 text-2xl dark:bg-gray-800">
        ✦
      </div>

      <p className="text-sm font-medium">
        No preview available
      </p>
    </div>
  )}
</div>

        {/* Status */}
        <View className="mb-4 flex-row items-center justify-between">
          <View
            className={`rounded-full px-3 py-1.5 ${
              isPublished
                ? "bg-green-100 dark:bg-green-950"
                : isArchived
                ? "bg-gray-200 dark:bg-gray-800"
                : "bg-yellow-100 dark:bg-yellow-950"
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                isPublished
                  ? "text-green-700 dark:text-green-400"
                  : isArchived
                  ? "text-gray-700 dark:text-gray-300"
                  : "text-yellow-700 dark:text-yellow-400"
              }`}
            >
              {premium.status.toUpperCase()}
            </Text>
          </View>

          <PremiumPrice
            price={premium.price}
            currency={premium.currency}
          />
        </View>

        {/* Title */}
        <Text
          className={
            isDark
              ? "text-2xl font-bold text-white"
              : "text-2xl font-bold text-gray-900"
          }
        >
          {premium.title}
        </Text>

        {/* Type */}
        <Text
          className={
            isDark
              ? "mt-2 text-sm capitalize text-gray-400"
              : "mt-2 text-sm capitalize text-gray-500"
          }
        >
          {premium.premium_type}
        </Text>

        {/* Description */}
        {premium.description ? (
          <Text
            className={
              isDark
                ? "mt-5 text-base leading-6 text-gray-300"
                : "mt-5 text-base leading-6 text-gray-700"
            }
          >
            {premium.description}
          </Text>
        ) : null}

        {/* Stats */}
        <View className="mt-7">
          <CreatorPremiumStats
            totalPremiums={1}
            publishedPremiums={isPublished ? 1 : 0}
            totalSales={0}
            totalRevenue="0"
            currency={premium.currency}
          />
        </View>

        {/* Content management */}
        <View className="mt-7">
          <Text
            className={
              isDark
                ? "mb-3 text-lg font-semibold text-white"
                : "mb-3 text-lg font-semibold text-gray-900"
            }
          >
            Premium content
          </Text>

          <PremiumAccessButton
            label="Manage content"
            onPress={() =>
              navigation.navigate(
                `/premium/creator/${premium.id}/content`
              )
            }
          />
        </View>

        {/* Publish */}
        {isDraft && (
          <View className="mt-4">
            <PremiumAccessButton
              label={publishing ? "Publishing..." : "Publish premium"}
              loading={publishing}
              disabled={publishing}
              onPress={handlePublish}
            />
          </View>
        )}

        {/* Published information */}
        {isPublished && premium.published_at ? (
          <View
            className={
              isDark
                ? "mt-5 rounded-xl bg-gray-900 p-4"
                : "mt-5 rounded-xl bg-gray-100 p-4"
            }
          >
            <Text
              className={
                isDark
                  ? "text-sm text-gray-400"
                  : "text-sm text-gray-600"
              }
            >
              Published
            </Text>

            <Text
              className={
                isDark
                  ? "mt-1 text-sm text-gray-200"
                  : "mt-1 text-sm text-gray-800"
              }
            >
              {new Date(premium.published_at).toLocaleString()}
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}