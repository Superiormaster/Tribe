"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

import { useNavigation } from "@/utils/useNavigation";

import PremiumHeader from "@/components/premium/PremiumHeader";
import PremiumPrice from "@/components/premium/PremiumPrice";
import CreatorPremiumStats from "@/components/premium/CreatorPremiumStats";

import {
getPremium,
getMyPremiums,
getCreatorPremiumPurchases,
publishCreatorPremium,
} from "@/lib/premium/api";

import type { CreatorPremium } from "@/lib/premium/types";

interface PremiumAccessButtonProps {
label: string;
onPress: () => void;
loading?: boolean;
disabled?: boolean;
}

interface CreatorPurchase {
id: number;

premium?: {
id: number;
title?: string | null;
} | null;

amount: string;
currency: string;
trbc_amount?: string | null;

status: "pending" | "paid" | "failed" | "refunded";

purchased_at?: string | null;
}

interface CreatorPurchasesResponse {
currency: string;

stats: {
total_sales: number;
total_revenue: string;
total_trbc_revenue: string;
};

purchases: CreatorPurchase[];
}

interface PremiumSalesStats {
totalSales: number;
totalRevenue: string;
totalTRBCRevenue: string;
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
const { push } = useNavigation();

const premiumId = Number(params.premiumId);

const [premium, setPremium] = useState<CreatorPremium | null>(null);
const [premiums, setPremiums] = useState<CreatorPremium[]>([]);

const [salesStats, setSalesStats] = useState<PremiumSalesStats>({
totalSales: 0,
totalRevenue: "0",
totalTRBCRevenue: "0",
});

const [currency, setCurrency] = useState("NGN");

const [loading, setLoading] = useState(true);
const [statsLoading, setStatsLoading] = useState(true);
const [publishing, setPublishing] = useState(false);

const [error, setError] = useState<string | null>(null);
const [statsError, setStatsError] = useState<string | null>(null);

const [coverFailed, setCoverFailed] = useState(false);

const videoUrl = premium?.video_media?.original_url;

const coverUrl =
premium?.cover_media?.thumbnail_url ||
premium?.cover_media?.original_url ||
premium?.cover_image ||
null;

const hasVideo = Boolean(videoUrl);
const hasCover = Boolean(coverUrl) && !coverFailed;

const publishedPremiums = useMemo(
() =>
premiums.filter(
(item) => item.status === "published"
).length,
[premiums]
);

useEffect(() => {
let cancelled = false;

async function loadPremiumData() {
  if (!premiumId || Number.isNaN(premiumId)) {
    setError("Invalid premium product.");
    setLoading(false);
    setStatsLoading(false);
    return;
  }

  setLoading(true);
  setStatsLoading(true);
  setError(null);
  setStatsError(null);
  setCoverFailed(false);

  // Load premium details independently.
  try {
    const data = await getPremium(premiumId);

    if (!cancelled) {
      setPremium(data);
    }
  } catch (err: unknown) {
    const responseError =
      typeof err === "object" && err !== null
        ? (err as {
            message?: string;
            detail?: string;
          })
        : null;

    if (!cancelled) {
      setError(
        responseError?.message ||
          responseError?.detail ||
          "Unable to load this premium content."
      );
    }
  } finally {
    if (!cancelled) {
      setLoading(false);
    }
  }

  // Load creator-wide premium counts and sales statistics.
  try {
    const [premiumData, purchaseData] = await Promise.all([
      getMyPremiums(),
      getCreatorPremiumPurchases() as Promise<CreatorPurchasesResponse>,
    ]);

    if (!cancelled) {
      setPremiums(
        Array.isArray(premiumData)
          ? premiumData
          : []
      );

      setCurrency(purchaseData.currency || "NGN");

      setSalesStats({
        totalSales: Number(
          purchaseData.stats?.total_sales ?? 0
        ),

        totalRevenue:
          purchaseData.stats?.total_revenue ?? "0",

        totalTRBCRevenue:
          purchaseData.stats?.total_trbc_revenue ?? "0",
      });
    }
  } catch (err: unknown) {
    console.error(
      "Failed to load premium sales statistics:",
      err
    );

    if (!cancelled) {
      setStatsError(
        "Unable to load sales statistics."
      );
    }
  } finally {
    if (!cancelled) {
      setStatsLoading(false);
    }
  }
}

void loadPremiumData();

return () => {
  cancelled = true;
};

}, [premiumId]);

async function handlePublish() {
if (!premium || publishing) return;

const confirmed = window.confirm(
  "Publish this premium? Once published, users can discover and purchase it."
);

if (!confirmed) return;

try {
  setPublishing(true);
  setError(null);

  const updated = await publishCreatorPremium(premium.id);

  setPremium(updated);

  // Keep the creator's published premium count in sync.
  setPremiums((current) =>
    current.map((item) =>
      item.id === updated.id ? updated : item
    )
  );
} catch (err: unknown) {
  const responseError =
    typeof err === "object" && err !== null
      ? (err as {
          message?: string;
          detail?: string;
        })
      : null;

  setError(
    responseError?.message ||
      responseError?.detail ||
      "Unable to publish premium content."
  );
} finally {
  setPublishing(false);
}

}

if (loading) {
return (
<main className="flex min-h-screen items-center justify-center bg-white dark:bg-gray-900">
<div className="flex flex-col items-center">
<span className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-indigo-600" />

      <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
        Loading premium...
      </p>
    </div>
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
<main className="mb-12 min-h-screen bg-white dark:bg-gray-900">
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
      {/* Premium media preview */}
      <div className="mb-6 overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-950">
        {hasVideo ? (
          <video
            key={videoUrl}
            src={videoUrl!}
            poster={
              premium.video_media?.thumbnail_url || undefined
            }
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
            onError={() => setCoverFailed(true)}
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

      {/* Status and price */}
      <div className="flex flex-wrap items-center justify-between gap-4">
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

      {/* Product details */}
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

      {/* Creator statistics */}
      <div className="mt-8">
        <CreatorPremiumStats
          totalPremiums={premiums.length}
          publishedPremiums={publishedPremiums}
          totalSales={salesStats.totalSales}
          totalRevenue={salesStats.totalRevenue}
          totalTRBCRevenue={salesStats.totalTRBCRevenue}
          currency={currency}
          loading={statsLoading}
        />

        {statsError && (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">
            {statsError}
          </p>
        )}
      </div>

      {/* Premium content management */}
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

      {/* Publish action */}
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

      {/* Published date */}
      {isPublished && premium.published_at && (
        <div className="mt-5 rounded-xl bg-gray-100 p-4 dark:bg-gray-800">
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

      {/* Error feedback */}
      {error && (
        <div className="mt-5 rounded-xl bg-red-50 p-4 dark:bg-red-950/30">
          <p className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        </div>
      )}
    </div>
  </div>
</main>

);
}