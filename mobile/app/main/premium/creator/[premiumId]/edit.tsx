import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";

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

interface EditCreatorPremiumScreenProps {
  premiumId: string;
}

export default function EditCreatorPremiumScreen({
  premiumId,
}: EditCreatorPremiumScreenProps) {
  const navigation = useNavigation();

  const [premium, setPremium] = useState<CreatorPremium | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  async function handleSubmit(data: {
    title: string;
    description: string;
    premium_type: PremiumType;
    price: string;
    currency: string;
    cover_image?: string;
  }) {
    if (!premium || submitting) return;

    try {
      setSubmitting(true);

      const updated = await updateCreatorPremium(
        premium.id,
        data
      );

      setPremium(updated);

      Alert.alert(
        "Changes saved",
        "Your premium content has been updated.",
        [
          {
            text: "Continue",
            onPress: () => {
              navigation.navigate(
                `/premium/creator/${premium.id}`
              );
            },
          },
        ]
      );
    } catch (err: any) {
      Alert.alert(
        "Unable to save changes",
        err?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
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
          title="Edit Premium"
          showBack
          onBack={() =>
            navigation.navigate("/premium/creator")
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
        title="Edit Premium"
        subtitle="Update your premium product details."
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
        keyboardShouldPersistTaps="handled"
      >
        <CreatorPremiumForm
          premium={premium}
          loading={loading}
          submitting={submitting}
          onSubmit={handleSubmit}
          onCancel={() =>
            navigation.navigate(
              `/premium/creator/${premium.id}`
            )
          }
        />
      </ScrollView>
    </View>
  );
}