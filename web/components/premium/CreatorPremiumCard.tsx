"use client";

import AppLink from "@/components/AppLink";

import type { CreatorPremium } from "@/lib/premium/types";

interface CreatorPremiumCardProps {
  premium: CreatorPremium;
  onPublish?: (premium: CreatorPremium) => void;
  publishing?: boolean;
}

export default function CreatorPremiumCard({
  premium,
  onPublish,
  publishing = false,
}: CreatorPremiumCardProps) {
  const isPublished = premium.status === "published";
  const isArchived = premium.status === "archived";

  const formattedPrice = Number(
    premium.price || 0
  ).toLocaleString();

  /*
   * Video takes priority.
   *
   * The backend returns:
   *
   * video_media.original_url
   * video_media.thumbnail_url
   *
   * For an image cover:
   *
   * cover_media.thumbnail_url
   * cover_media.original_url
   * cover_image
   */

  const videoUrl =
    premium.video_media?.original_url || null;

  const videoThumbnail =
    premium.video_media?.thumbnail_url || null;

  const coverUrl =
    premium.cover_media?.thumbnail_url ||
    premium.cover_media?.original_url ||
    premium.cover_image ||
    null;

  const hasVideo = Boolean(videoUrl);
  const hasCover = Boolean(coverUrl);

  return (
    <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">

      {/* Media */}
      <div className="aspect-[16/8] overflow-hidden bg-gray-100 dark:bg-gray-800">

        {hasVideo ? (
          <video
            src={videoUrl ?? undefined}
            poster={videoThumbnail ?? undefined}
            controls
            playsInline
            preload="metadata"
            className="h-full w-full object-cover"
          />
        ) : hasCover ? (
          <img
            src={coverUrl ?? undefined}
            alt={premium.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="text-sm text-gray-400 dark:text-gray-500">
              No cover image
            </span>
          </div>
        )}

      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-gray-900 dark:text-white">
              {premium.title}
            </h3>

            <p className="mt-1 text-xs capitalize text-gray-500 dark:text-gray-400">
              {premium.premium_type}
            </p>
          </div>

          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
              isPublished
                ? "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                : isArchived
                  ? "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
            }`}
          >
            {premium.status}
          </span>
        </div>

        {premium.description ? (
          <p className="mt-3 line-clamp-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
            {premium.description}
          </p>
        ) : null}

        <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Price
            </p>

            <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {premium.currency} {formattedPrice}
            </p>
          </div>

          <div className="text-right">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Created
            </p>

            <p className="mt-1 text-xs text-gray-700 dark:text-gray-300">
              {premium.created_at
                ? new Date(
                    premium.created_at
                  ).toLocaleDateString()
                : "—"}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <AppLink
            href={`/main/premium/creator/${premium.id}`}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-center text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Manage
          </AppLink>

          <AppLink
            href={`/main/premium/creator/${premium.id}/edit`}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Edit
          </AppLink>
        </div>

        {!isPublished &&
        !isArchived &&
        onPublish ? (
          <button
            type="button"
            onClick={() => onPublish(premium)}
            disabled={publishing}
            className="mt-2 w-full rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
          >
            {publishing
              ? "Publishing..."
              : "Publish premium"}
          </button>
        ) : null}
      </div>
    </article>
  );
}