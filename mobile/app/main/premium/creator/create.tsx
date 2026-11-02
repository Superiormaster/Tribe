import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";
import PremiumHeader from "@/components/premium/PremiumHeader";
import CreatorPremiumForm from "@/components/premium/CreatorPremiumForm";
import { apiRequest } from "@/utils/api";

import type { PremiumType } from "@/lib/premium/types";

export default function CreateCreatorPremiumScreen() {
  const navigation = useNavigation();

  const [submitting, setSubmitting] = useState(false);

  const isDark = false;

  async function handleSubmit(data: {
    title: string;
    description: string;
    premium_type: PremiumType;
    price: string;
    currency: string;
    cover_image?: string;
  }) {
    if (submitting) return;

    try {
      setSubmitting(true);

      const premium = await apiRequest(
        "/api/wallets/creator-premium/mine/",
        {
          method: "POST",
          body: JSON.stringify(data),
        }
      );

      const premiumId = Number(premium?.id);

      if (!premiumId) {
        throw new Error("Premium content was created, but no ID was returned.");
      }

      Alert.alert(
        "Premium created",
        "Your premium product has been created as a draft. You can add content and publish it when you're ready.",
        [
          {
            text: "Continue",
            onPress: () => {
              navigation.navigate(`/premium/creator/${premiumId}`);
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        "Unable to create premium",
        error?.message || "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      className={isDark ? "flex-1 bg-gray-950" : "flex-1 bg-white"}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <PremiumHeader
        title="Create Premium"
        subtitle="Create exclusive content for your audience."
        showBack
        onBack={() => navigation.navigate("/premium/creator")}
      />

      <ScrollView
        className={isDark ? "flex-1 bg-gray-950" : "flex-1 bg-white"}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="mb-5">
          <Text
            className={
              isDark
                ? "text-sm leading-5 text-gray-400"
                : "text-sm leading-5 text-gray-600"
            }
          >
            Set up your premium product first. You can add the actual posts or
            lessons after creating it.
          </Text>
        </View>

        <CreatorPremiumForm
          submitting={submitting}
          onSubmit={handleSubmit}
          onCancel={() => navigation.navigate("/premium/creator")}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}