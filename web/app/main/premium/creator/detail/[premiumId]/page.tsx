"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Crown, ArrowLeft } from "lucide-react";

import AppLink from "@/components/AppLink";
import PremiumContentList from "@/components/premium/PremiumContentList";

import { useNavigation } from "@/utils/useNavigation";

import {
  getPremium,
  getAccessiblePremiumContent,
} from "@/lib/premium/api";

import type {
  CreatorPremium,
  PremiumContentItem,
} from "@/lib/premium/types";

export default function PublicCreatorPremiumProductPage() {
  const params = useParams();
  const { back, push } = useNavigation();

  const premiumId = Number(params.premiumId);

  const [premium, setPremium] =
    useState<CreatorPremium | null>(null);

  const [posts, setPosts] =
    useState<PremiumContentItem[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    if (!premiumId) return;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const [
          premiumData,
          contentData,
        ] = await Promise.all([
          getPremium(premiumId),
          getAccessiblePremiumContent(premiumId),
        ]);

        setPremium(premiumData);

        const contentResults =
          Array.isArray(contentData)
            ? contentData
            : Array.isArray(contentData?.results)
              ? contentData.results
              : [];

        setPosts(contentResults);
      } catch (err: any) {
        console.error(
          "Failed to load public premium product:",
          err
        );

        setError(
          err?.message ||
            "Unable to load this premium product."
        );
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [premiumId]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="mx-auto max-w-4xl px-4 py-10">
          <div className="animate-pulse space-y-5">
            <div className="h-8 w-48 rounded bg-gray-200 dark:bg-gray-800" />

            <div className="h-40 rounded-2xl bg-gray-200 dark:bg-gray-800" />

            <div className="h-20 rounded-2xl bg-gray-200 dark:bg-gray-800" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !premium) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="mx-auto max-w-4xl px-4 py-8">
          <button
            type="button"
            onClick={back}
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900/50 dark:bg-red-950/30">
            <p className="text-sm text-red-700 dark:text-red-300">
              {error || "Premium product not found."}
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 pb-14 dark:bg-gray-900">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">

        {/* Header */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={back}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          {premium.creator_username ? (
            <AppLink
              href={`/main/premium/creator/public/${premium.creator_username}/premium`}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <Crown className="h-4 w-4" />
              Creator Premium
            </AppLink>
          ) : null}
        </div>

        {/* Product information */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">

          {/* Media */}
          {premium.video_media?.original_url ? (
            <div className="aspect-video overflow-hidden bg-black">
              <video
                src={premium.video_media.original_url}
                poster={
                  premium.video_media.thumbnail_url ||
                  undefined
                }
                controls
                playsInline
                preload="metadata"
                className="h-full w-full object-contain"
              />
            </div>
          ) : premium.cover_media?.original_url ||
            premium.cover_image ? (
            <div className="aspect-video overflow-hidden bg-gray-100 dark:bg-gray-800">
              <img
                src={
                  premium.cover_media?.original_url ||
                  premium.cover_image ||
                  undefined
                }
                alt={premium.title}
                className="h-full w-full object-cover"
              />
            </div>
          ) : null}

          <div className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {premium.title}
                </h1>

                {premium.creator_username ? (
                  <AppLink
                    href={`/profile/${premium.creator_username}`}
                    className="mt-2 inline-block text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    @{premium.creator_username}
                  </AppLink>
                ) : null}
              </div>

              <span className="shrink-0 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400">
                Premium
              </span>
            </div>

            {premium.description ? (
              <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-gray-600 dark:text-gray-400">
                {premium.description}
              </p>
            ) : null}

            <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-5 dark:border-gray-800">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Price
                </p>

                <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                  {premium.currency}{" "}
                  {Number(
                    premium.price || 0
                  ).toLocaleString()}
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* Premium content */}
        <section className="mt-8">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Premium content
            </h2>

            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Exclusive posts and content from this creator.
            </p>
          </div>

          <PremiumContentList
            posts={posts}
            loading={false}
            error={null}
            emptyMessage="This premium product has no content yet."
          />
        </section>
      </div>
    </main>
  );
}