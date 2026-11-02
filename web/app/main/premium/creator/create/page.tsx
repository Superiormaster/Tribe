"use client";

import { useState } from "react";
import { useNavigation } from "@/utils/useNavigation";

import PremiumHeader from "@/components/premium/PremiumHeader";
import CreatorPremiumForm from "@/components/premium/CreatorPremiumForm";
import { apiRequest } from "@/utils/api";

import type { PremiumType } from "@/lib/premium/types";

export default function CreateCreatorPremiumPage() {
  const { push } = useNavigation();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    if (submitting) return;

    try {
      setSubmitting(true);
      setError(null);

      const premium = await apiRequest(
        "api/wallets/creator-premium/mine/",
        {
          method: "POST",
          data,
        }
      );

      const premiumId = Number(premium?.id);

      if (!premiumId) {
        throw new Error(
          "Premium content was created, but no ID was returned."
        );
      }

      push(`/main/premium/creator/${premiumId}`);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating your premium content."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mb-12 min-h-screen bg-white dark:bg-gray-900">
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
        <PremiumHeader
          title="Create Premium"
          subtitle="Create exclusive content for your audience."
          showBack
          onBack={() => push("/main/premium/creator")}
        />

        <div className="mt-6">
          <div className="mb-5">
            <p className="text-sm leading-6 text-gray-600 dark:text-gray-400">
              Set up your premium product first. You can add the actual posts
              or lessons after creating it.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
              {error}
            </div>
          )}

          <CreatorPremiumForm
            submitting={submitting}
            onSubmit={handleSubmit}
            onCancel={() => push("/main/premium/creator")}
          />
        </div>
      </div>
    </main>
  );
}