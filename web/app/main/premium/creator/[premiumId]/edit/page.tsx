"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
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

export default function EditCreatorPremiumPage() {
  const params = useParams();
  const { push } = useNavigation();

  const premiumId = Number(params.premiumId);

  const [premium, setPremium] =
    useState<CreatorPremium | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    if (!premiumId) return;

    loadPremium();
  }, [premiumId]);

  async function loadPremium() {
    try {
      setLoading(true);
      setError(null);

      const data = await getPremium(premiumId);

      setPremium(data);
    } catch (err: any) {
      setError(
        err?.message ||
          "Unable to load this premium content."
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

    // MediaAsset IDs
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
    } catch (err: any) {
      setError(
        err?.message || err?.detail ||
          "Something went wrong while saving your changes."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white dark:bg-gray-900">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Loading premium...
        </p>
      </main>
    );
  }

  if (error || !premium) {
    return (
      <main className="min-h-screen bg-white dark:bg-gray-900">
        <div className="mx-auto max-w-4xl px-4 py-6">
          <PremiumHeader
            title="Edit Premium"
            showBack
            onBack={() =>
              push("/main/premium/creator")
            }
          />

          <div className="mt-10 text-center">
            <p className="text-red-600 dark:text-red-400">
              {error ||
                "Premium content not found."}
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mb-12 min-h-screen bg-white dark:bg-gray-900">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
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

        <div className="mt-6">
          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
              {error}
            </div>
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
        </div>
      </div>
    </main>
  );
}