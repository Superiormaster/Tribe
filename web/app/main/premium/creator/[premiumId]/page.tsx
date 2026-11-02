"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useNavigation } from "@/utils/useNavigation";

import PremiumHeader from "@/components/premium/PremiumHeader";
import PremiumPrice from "@/components/premium/PremiumPrice";
import CreatorPremiumStats from "@/components/premium/CreatorPremiumStats";

import {
  getPremium,
  publishCreatorPremium,
} from "@/lib/premium/api";

import type { CreatorPremium } from "@/lib/premium/types";

interface PremiumAccessButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}

function PremiumAccessButton({
  label,
  onPress,
  loading = false,
  disabled = false,
}: PremiumAccessButtonProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled || loading}
      className="inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          {label}
        </span>
      ) : (
        label
      )}
    </button>
  );
}

export default function CreatorPremiumDetailPage() {
  const params = useParams();
  const { push, back } = useNavigation();

  const premiumId = Number(params.premiumId);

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
        err?.message || err?.detail || "Unable to load this premium content."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handlePublish() {
    if (!premium || publishing) return;

    const confirmed = window.confirm(
      "Publish this premium? Once published, users can discover and purchase it."
    );

    if (!confirmed) return;

    try {
      setPublishing(true);

      const updated = await publishCreatorPremium(premium.id);

      setPremium(updated);
    } catch (err: any) {
      setError(
        err?.message || err?.detail || "Unable to publish premium content."
      );
    } finally {
      setPublishing(false);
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
            title="Premium"
            showBack
            onBack={() => push("/main/premium/creator")}
          />

          <div className="mt-10 text-center">
            <p className="text-red-600 dark:text-red-400">
              {error || "Premium content not found."}
            </p>
          </div>
        </div>
      </main>
    );
  }

  const isDraft = premium.status === "draft";
  const isPublished = premium.status === "published";
  const isArchived = premium.status === "archived";

  return (
    <main className="min-h-screen bg-white mb-12 dark:bg-gray-900">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <PremiumHeader
          title="Manage Premium"
          subtitle={premium.title}
          showBack
          onBack={() => push("/main/premium/creator")}
          actionLabel="Edit"
          onAction={() =>
            push(
              `/main/premium/creator/${premium.id}/edit`
            )
          }
          actionDisabled={publishing}
        />

        <div className="mt-6">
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

          <div className="flex items-center justify-between gap-4">
            <span
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                isPublished
                  ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400"
                  : isArchived
                  ? "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  : "bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-400"
              }`}
            >
              {premium.status.toUpperCase()}
            </span>

            <PremiumPrice
              price={premium.price}
              currency={premium.currency}
            />
          </div>

          <h1 className="mt-5 text-2xl font-bold text-gray-900 dark:text-white">
            {premium.title}
          </h1>

          <p className="mt-2 text-sm capitalize text-gray-500 dark:text-gray-400">
            {premium.premium_type}
          </p>

          {premium.description && (
            <p className="mt-5 whitespace-pre-wrap text-base leading-7 text-gray-700 dark:text-gray-300">
              {premium.description}
            </p>
          )}

          <div className="mt-8">
            <CreatorPremiumStats
              totalPremiums={1}
              publishedPremiums={isPublished ? 1 : 0}
              totalSales={0}
              totalRevenue="0"
              currency={premium.currency}
            />
          </div>

          <section className="mt-8">
            <h2 className="mb-3 text-lg font-semibold text-gray-900 dark:text-white">
              Premium content
            </h2>

            <PremiumAccessButton
              label="Manage content"
              onPress={() =>
                push(
                  `/main/premium/creator/${premium.id}/content`
                )
              }
            />
          </section>

          {isDraft && (
            <div className="mt-4">
              <PremiumAccessButton
                label={
                  publishing
                    ? "Publishing..."
                    : "Publish premium"
                }
                loading={publishing}
                disabled={publishing}
                onPress={handlePublish}
              />
            </div>
          )}

          {isPublished && premium.published_at && (
            <div className="mt-5 rounded-xl bg-gray-100 p-4 dark:bg-gray-900">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Published
              </p>

              <p className="mt-1 text-sm text-gray-800 dark:text-gray-200">
                {new Date(
                  premium.published_at
                ).toLocaleString()}
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}