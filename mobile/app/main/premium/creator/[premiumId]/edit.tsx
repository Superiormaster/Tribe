import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";
import { useLocalSearchParams } from "expo-router";

import PremiumHeader from "@/components/premium/PremiumHeader";
import CreatorPremiumForm from "@/components/premium/CreatorPremiumForm";

import {
  getPremium,
  updateCreatorPremium,
} from "@/lib/premium/api";

import type {
  CreatorPremium,
  PremiumType,
} from "@/lib/premium/types";


export default function EditCreatorPremiumPage() {
  const { push } = useNavigation();

  const { premiumId: premiumIdParam } =
    useLocalSearchParams<{
      premiumId: string;
    }>();

  const premiumId = Number(premiumIdParam);

  const [premium, setPremium] =
    useState<CreatorPremium | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    if (!premiumId || Number.isNaN(premiumId)) {
      setError("Invalid premium product.");
      setLoading(false);
      return;
    }

    loadPremium();
  }, [premiumId]);

  async function loadPremium() {
    try {
      setLoading(true);
      setError(null);

      const data = await getPremium(premiumId);

      setPremium(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load this premium content."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(data: {
    title: string;
    description: string;
    premium_type: PremiumType;
    price: string;
    currency: string;
    cover_image?: string;
    cover_media_id?: number | null;
    video_media_id?: number | null;
  }) {
    if (!premium || submitting) return;

    try {
      setSubmitting(true);
      setError(null);

      const updated = await updateCreatorPremium(
        premium.id,
        data
      );

      setPremium(updated);

      push(
        `/main/premium/creator/${premium.id}`
      );
    } catch (err: unknown) {
      const message =
        typeof err === "object" && err !== null
          ? (
              err as {
                message?: string;
                detail?: string;
              }
            )
          : null;

      setError(
        message?.message ||
          message?.detail ||
          "Something went wrong while saving your changes."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-gray-900">
        <ActivityIndicator
          size="large"
          color="#2563EB"
        />

        <Text className="mt-3 text-sm text-gray-600 dark:text-gray-400">
          Loading premium...
        </Text>
      </View>
    );
  }

  if (error || !premium) {
    return (
      <ScrollView className="flex-1 bg-white dark:bg-gray-900">
        <View className="w-full max-w-4xl self-center px-4 py-6">
          <PremiumHeader
            title="Edit Premium"
            showBack
            onBack={() =>
              push("/main/premium/creator")
            }
          />

          <View className="mt-10 items-center">
            <Text className="text-center text-sm text-red-600 dark:text-red-400">
              {error || "Premium content not found."}
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <View className="mb-12 flex-1 bg-white dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-6"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-4xl self-center">
          <PremiumHeader
            title="Edit Premium"
            subtitle="Update your premium product details."
            showBack
            onBack={() =>
              push(
                `/main/premium/creator/${premium.id}`
              )
            }
          />

          <View className="mt-6">
            {error && (
              <View className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900/50 dark:bg-red-950/30">
                <Text className="text-sm text-red-700 dark:text-red-400">
                  {error}
                </Text>
              </View>
            )}

            <CreatorPremiumForm
              premium={premium}
              loading={loading}
              submitting={submitting}
              onSubmit={handleSubmit}
              onCancel={() =>
                push(
                  `/main/premium/creator/${premium.id}`
                )
              }
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}