import { useEffect, useMemo, useState } from "react";

import {
ActivityIndicator,
Alert,
Image,
ScrollView,
Text,
View,
} from "react-native";

import { useVideoPlayer, VideoView } from "expo-video";
import { useLocalSearchParams } from "expo-router";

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

import type {
  CreatorPremium,
  CreatorPremiumPurchasesResponse,
} from "@/lib/premium/types";

interface PremiumAccessButtonProps {
label: string;
onPress: () => void;
loading?: boolean;
disabled?: boolean;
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
<View className="w-full">
<View
className={`overflow-hidden rounded-xl bg-indigo-600 ${ disabled || loading ? "opacity-60" : "" }`}
>
<Text
onPress={disabled || loading ? undefined : onPress}
className="px-5 py-3 text-center text-sm font-semibold text-white"
>
{loading ? "Please wait..." : label}
</Text>
</View>
</View>
);
}

function PremiumVideoPreview({
videoUrl,
}: {
videoUrl: string;
}) {
const player = useVideoPlayer(videoUrl, (videoPlayer) => {
videoPlayer.loop = false;
});

return (
<VideoView
player={player}
nativeControls
contentFit="contain"
allowsFullscreen
allowsPictureInPicture
style={{
width: "100%",
height: 320,
backgroundColor: "#000000",
}}
/>
);
}

export default function CreatorPremiumDetailPage() {
const { push } = useNavigation();

const { premiumId: premiumIdParam } =
useLocalSearchParams<{
premiumId: string;
}>();

const premiumId = Number(premiumIdParam);

const [premium, setPremium] =
useState<CreatorPremium | null>(null);
const [premiums, setPremiums] = useState<CreatorPremium[]>([]);


const [salesStats, setSalesStats] =
useState<PremiumSalesStats>({
totalSales: 0,
totalRevenue: "0",
totalTRBCRevenue: "0",
});

const [currency, setCurrency] = useState("NGN");

const [loading, setLoading] = useState(true);
const [statsLoading, setStatsLoading] = useState(true);
const [publishing, setPublishing] = useState(false);

const [error, setError] =
useState<string | null>(null);

const [statsError, setStatsError] =
useState<string | null>(null);

const [coverFailed, setCoverFailed] = useState(false);

const videoUrl = premium?.video_media?.original_url;

const coverUrl =
premium?.cover_media?.thumbnail_url ||
premium?.cover_media?.original_url ||
premium?.cover_image ||
null;

const hasVideo = Boolean(videoUrl);
const hasCover = Boolean(coverUrl) && !coverFailed;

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
    const [premiumData, purchaseData] =
      await Promise.all([
        getMyPremiums(),
        getCreatorPremiumPurchases(),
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

loadPremiumData();

return () => {
  cancelled = true;
};

}, [premiumId]);

const publishedPremiums = useMemo(
    () =>
      premiums.filter(
        (premium) => premium.status === "published"
      ).length,
    [premiums]
  );

async function handlePublish() {
if (!premium || publishing) return;

Alert.alert(
  "Publish premium",
  "Publish this premium? Once published, users can discover and purchase it.",
  [
    {
      text: "Cancel",
      style: "cancel",
    },
    {
      text: "Publish",
      onPress: () => {
        void confirmPublish();
      },
    },
  ]
);

}

async function confirmPublish() {
if (!premium || publishing) return;

try {
  setPublishing(true);
  setError(null);

  const updated = await publishCreatorPremium(
    premium.id
  );

  setPremium(updated);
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

const formattedRevenue = Number(
salesStats.totalRevenue || 0
).toLocaleString(undefined, {
minimumFractionDigits: 2,
maximumFractionDigits: 2,
});

const formattedTRBCRevenue = Number(
salesStats.totalTRBCRevenue || 0
).toLocaleString(undefined, {
maximumFractionDigits: 8,
});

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
title="Premium"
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

const isDraft = premium.status === "draft";
const isPublished = premium.status === "published";
const isArchived = premium.status === "archived";

return (
<View className="mb-12 flex-1 bg-white dark:bg-gray-900">
<ScrollView
className="flex-1"
contentContainerClassName="px-4 py-6"
showsVerticalScrollIndicator={false}
>
<View className="w-full max-w-4xl self-center">
<PremiumHeader
title="Manage Premium"
subtitle={premium.title}
showBack
onBack={() =>
push("/main/premium/creator")
}
actionLabel="Edit"
onAction={() =>
push(
`/main/premium/creator/${premium.id}/edit`
)
}
actionDisabled={publishing}
/>

      <View className="mt-6">
        {/* Premium media preview */}
        <View className="mb-6 overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-950">
          {hasVideo ? (
            <PremiumVideoPreview
              videoUrl={videoUrl!}
            />
          ) : hasCover ? (
            <Image
              source={{ uri: coverUrl! }}
              resizeMode="cover"
              onError={() => setCoverFailed(true)}
              style={{
                width: "100%",
                height: 280,
              }}
            />
          ) : (
            <View className="h-64 items-center justify-center gap-3">
              <View className="h-16 w-16 items-center justify-center rounded-2xl bg-gray-200 dark:bg-gray-800">
                <Text className="text-2xl text-gray-500 dark:text-gray-400">
                  ✦
                </Text>
              </View>

              <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
                No preview available
              </Text>
            </View>
          )}
        </View>

        {/* Status and price */}
        <View className="flex-row flex-wrap items-center justify-between gap-4">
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

        {/* Product details */}
        <Text className="mt-5 text-2xl font-bold text-gray-900 dark:text-white">
          {premium.title}
        </Text>

        <Text className="mt-2 text-sm capitalize text-gray-500 dark:text-gray-400">
          {premium.premium_type}
        </Text>

        {!!premium.description && (
          <Text className="mt-5 text-base leading-7 text-gray-700 dark:text-gray-300">
            {premium.description}
          </Text>
        )}

        {/* Statistics */}
        <View className="mt-8">
          <CreatorPremiumStats
            totalPremiums={premiums.length}
            publishedPremiums={publishedPremiums}
            totalSales={salesStats.totalSales}
            totalRevenue={salesStats.totalRevenue}
            totalTRBCRevenue={
              salesStats.totalTRBCRevenue
            }
            currency={currency}
            loading={statsLoading}
          />

          {statsError ? (
            <Text className="mt-3 text-sm text-red-600 dark:text-red-400">
              {statsError}
            </Text>
          ) : null}
        </View>

        {/* Premium content management */}
        <View className="mt-8">
          <Text className="mb-3 text-lg font-semibold text-gray-900 dark:text-white">
            Premium content
          </Text>

          <PremiumAccessButton
            label="Manage content"
            onPress={() =>
              push(
                `/main/premium/creator/${premium.id}/content`
              )
            }
          />
        </View>

        {/* Publish action */}
        {isDraft && (
          <View className="mt-4">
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
          </View>
        )}

        {/* Published date */}
        {isPublished && premium.published_at && (
          <View className="mt-5 rounded-xl bg-gray-100 p-4 dark:bg-gray-800">
            <Text className="text-sm text-gray-600 dark:text-gray-400">
              Published
            </Text>

            <Text className="mt-1 text-sm text-gray-800 dark:text-gray-200">
              {new Date(
                premium.published_at
              ).toLocaleString()}
            </Text>
          </View>
        )}

        {/* Error feedback */}
        {!!error && (
          <View className="mt-5 rounded-xl bg-red-50 p-4 dark:bg-red-950/30">
            <Text className="text-sm text-red-600 dark:text-red-400">
              {error}
            </Text>
          </View>
        )}
      </View>
    </View>
  </ScrollView>
</View>

);
}