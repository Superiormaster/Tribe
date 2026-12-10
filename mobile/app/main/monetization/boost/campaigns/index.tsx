import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useColorScheme } from "nativewind";

import {
  ArrowRight,
  CalendarDays,
  Eye,
  Megaphone,
  Pencil,
  RefreshCw,
  Wallet,
} from "lucide-react-native";

import { apiRequest } from "@/utils/api";
import { useNavigation } from "@/utils/useNavigation";

import PostCard from "@/components/PostCard";
import ReelCard from "@/components/ReelCard";

import {
  getMyBoostCampaigns,
  type BoostCampaign,
} from "@/lib/premium/api";

function formatAmount(
  amount: string | number,
  currency = "TRBC",
) {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return `0 ${currency}`;
  }

  return `${new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 8,
  }).format(value)} ${currency}`;
}

function formatDate(
  value: string | null | undefined,
) {
  if (!value) {
    return "Not set";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getStatusLabel(status: string) {
  const labels: Record<string, string> = {
    draft: "Draft",
    pending_payment: "Pending payment",
    pending_review: "Pending review",
    scheduled: "Scheduled",
    active: "Active",
    paused: "Paused",
    completed: "Completed",
    cancelled: "Cancelled",
    rejected: "Rejected",
  };

  return labels[status] || status.replaceAll("_", " ");
}

function getStatusColor(status: string) {
  switch (status) {
    case "active":
      return {
        background: "bg-emerald-100 dark:bg-emerald-500/10",
        text: "text-emerald-700 dark:text-emerald-400",
      };

    case "scheduled":
      return {
        background: "bg-blue-100 dark:bg-blue-500/10",
        text: "text-blue-700 dark:text-blue-400",
      };

    case "pending_payment":
    case "pending_review":
    case "draft":
      return {
        background: "bg-amber-100 dark:bg-amber-500/10",
        text: "text-amber-700 dark:text-amber-400",
      };

    case "paused":
      return {
        background: "bg-orange-100 dark:bg-orange-500/10",
        text: "text-orange-700 dark:text-orange-400",
      };

    case "completed":
      return {
        background: "bg-gray-100 dark:bg-gray-500/10",
        text: "text-gray-600 dark:text-gray-400",
      };

    case "rejected":
    case "cancelled":
      return {
        background: "bg-red-100 dark:bg-red-500/10",
        text: "text-red-700 dark:text-red-400",
      };

    default:
      return {
        background: "bg-gray-100 dark:bg-gray-500/10",
        text: "text-gray-600 dark:text-gray-400",
      };
  }
}

function InfoItem({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon?: React.ComponentType<{
    size?: number;
    color?: string;
  }>;
}) {
  const { colorScheme } = useColorScheme();

  const iconColor =
    colorScheme === "dark" ? "#FFFFFF59" : "#9CA3AF";

  return (
    <View className="min-w-0 flex-1">
      <View className="flex-row items-center gap-1.5">
        {Icon && (
          <Icon size={13} color={iconColor} />
        )}

        <Text className="text-[10px] font-medium text-gray-500 dark:text-white/35">
          {label}
        </Text>
      </View>

      <Text className="mt-1 text-sm font-semibold text-gray-900 dark:text-white/80">
        {value}
      </Text>
    </View>
  );
}

function LoadingCampaigns() {
  return (
    <View className="mt-6 gap-5">
      {[0, 1, 2].map((item) => (
        <View
          key={item}
          className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]"
        >
          <View className="h-36 bg-gray-100 dark:bg-white/[0.04]" />

          <View className="gap-3 p-4">
            <View className="h-4 w-32 rounded bg-gray-100 dark:bg-white/[0.05]" />
            <View className="h-4 w-full rounded bg-gray-100 dark:bg-white/[0.05]" />
            <View className="h-4 w-3/4 rounded bg-gray-100 dark:bg-white/[0.05]" />
          </View>
        </View>
      ))}

      <View className="items-center py-3">
        <ActivityIndicator
          size="small"
          color="#6366F1"
        />

        <Text className="mt-2 text-xs text-gray-500 dark:text-white/40">
          Loading your campaigns...
        </Text>
      </View>
    </View>
  );
}

export default function BoostCampaignsPage() {
  const { push } = useNavigation();

  const { colorScheme } = useColorScheme();

  const isDark = colorScheme === "dark";

  const [campaigns, setCampaigns] = useState<
    BoostCampaign[]
  >([]);

  const [continuingCampaignId, setContinuingCampaignId] =
    useState<number | null>(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);

  const [nextPage, setNextPage] = useState<number | null>(
    null,
  );

  const [previousPage, setPreviousPage] = useState<
    number | null
  >(null);

  const loadCampaigns = useCallback(
    async (pageNumber = 1, refresh = false) => {
      try {
        if (refresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError(null);

        const response = await getMyBoostCampaigns(
          pageNumber,
        );

        setCampaigns(
          Array.isArray(response?.results)
            ? response.results
            : [],
        );

        setPage(pageNumber);

        setNextPage(response?.next_page ?? null);

        setPreviousPage(
          response?.previous_page ?? null,
        );
      } catch (err: unknown) {
        console.error(
          "Failed to load Boost campaigns:",
          err,
        );

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your Boost campaigns.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    void loadCampaigns(1);
  }, [loadCampaigns]);

  function handleViewCampaign(campaign: BoostCampaign) {
    push(
      `/main/monetization/boost/campaigns/${campaign.id}`,
    );
  }

  async function handleEditCampaign(
    campaign: BoostCampaign,
  ) {
    if (continuingCampaignId !== null) return;

    const superiorBaseUrl =
      process.env.EXPO_PUBLIC_SUPERIOR_MASTER_URL;

    if (!superiorBaseUrl) {
      setError(
        "Superior website URL is not configured.",
      );
      return;
    }

    if (!campaign.post_id || !campaign.id) {
      setError(
        "Campaign or original post information is missing.",
      );
      return;
    }

    try {
      setContinuingCampaignId(campaign.id);
      setError(null);

      const response = await apiRequest(
        "api/users/boost-handoff/",
        {
          method: "POST",
          data: {
            post_id: campaign.post_id,
          },
        },
      );

      const handoffCode = response?.handoff_code;

      if (!handoffCode) {
        throw new Error(
          response?.message ||
            "Unable to create a secure Boost handoff.",
        );
      }

      const baseUrl = superiorBaseUrl.replace(/\/+$/, "");

      const query = [
        `handoff=${encodeURIComponent(handoffCode)}`,
        "source=tribe",
        `post_id=${encodeURIComponent(
          String(campaign.post_id),
        )}`,
        `campaign_id=${encodeURIComponent(
          String(campaign.id),
        )}`,
        "mode=edit",
      ].join("&");

      const superiorUrl =
        `${baseUrl}/advertising/boost?${query}`;

      await Linking.openURL(superiorUrl);

      setContinuingCampaignId(null);
    } catch (err: unknown) {
      console.error(
        "[Boost Campaigns] Failed to open campaign for editing:",
        err,
      );

      setError(
        err instanceof Error
          ? err.message
          : "Unable to open this campaign for editing.",
      );

      setContinuingCampaignId(null);
    }
  }

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-[#090909]"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 100,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-500/10">
              <Megaphone size={18} color="#818CF8" />
            </View>

            <View className="flex-1">
              <Text className="text-[10px] font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                Tribe Boost
              </Text>

              <Text className="mt-1 text-xl font-semibold text-gray-900 dark:text-white">
                Your Boost Campaigns
              </Text>
            </View>
          </View>

          <Text className="mt-3 max-w-2xl text-sm leading-6 text-gray-600 dark:text-white/40">
            View the posts you have promoted, check
            campaign status and manage your existing
            Boost campaigns.
          </Text>
        </View>

        <Pressable
          onPress={() =>
            void loadCampaigns(page, true)
          }
          disabled={refreshing || loading}
          accessibilityLabel="Refresh campaigns"
          className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-white/[0.08] dark:bg-[#111111]"
        >
          {refreshing ? (
            <ActivityIndicator
              size="small"
              color="#818CF8"
            />
          ) : (
            <RefreshCw
              size={16}
              color={
                isDark ? "#FFFFFF99" : "#6B7280"
              }
            />
          )}
        </Pressable>
      </View>

      {/* Summary */}
      <View className="mt-6 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-4 dark:border-indigo-500/10 dark:bg-indigo-500/[0.05]">
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-500/10">
            <Wallet size={19} color="#818CF8" />
          </View>

          <View className="flex-1">
            <Text className="text-sm font-semibold text-gray-900 dark:text-white/80">
              Campaign management
            </Text>

            <Text className="mt-1 text-xs leading-5 text-gray-600 dark:text-white/40">
              {loading
                ? "Loading your campaigns..."
                : `${campaigns.length} campaign${
                    campaigns.length === 1 ? "" : "s"
                  } on this page`}
            </Text>
          </View>
        </View>
      </View>

      {/* Loading */}
      {loading && <LoadingCampaigns />}

      {/* Error */}
      {!loading && error && (
        <View className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
          <Text className="text-sm leading-6 text-red-700 dark:text-red-400">
            {error}
          </Text>

          <Pressable
            onPress={() =>
              void loadCampaigns(page)
            }
            className="mt-4 self-start rounded-xl bg-red-600 px-4 py-3"
          >
            <Text className="text-xs font-semibold text-white">
              Try again
            </Text>
          </Pressable>
        </View>
      )}

      {/* Empty */}
      {!loading &&
        !error &&
        campaigns.length === 0 && (
          <View className="mt-6 items-center rounded-2xl border border-dashed border-gray-300 bg-white p-8 dark:border-white/[0.08] dark:bg-[#111111]">
            <View className="h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-500/10">
              <Megaphone
                size={21}
                color="#818CF8"
              />
            </View>

            <Text className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">
              No Boost campaigns yet
            </Text>

            <Text className="mt-2 text-center text-xs leading-5 text-gray-600 dark:text-white/40">
              Campaigns you create will appear here,
              together with their promoted posts and
              delivery status.
            </Text>

            <Pressable
              onPress={() => push("/main/boost")}
              className="mt-5 rounded-xl bg-indigo-600 px-4 py-3"
            >
              <Text className="text-xs font-semibold text-white">
                Start a Boost
              </Text>
            </Pressable>
          </View>
        )}

      {/* Campaign list */}
      {!loading &&
        !error &&
        campaigns.length > 0 && (
          <View className="mt-6 gap-6">
            {campaigns.map((campaign) => {
              const post = campaign.post;

              const isReel =
                post?.content_type === "short_video";

              const deliveryStatus =
                campaign.delivery?.status;

              const status = getStatusColor(
                campaign.status,
              );

              const remainingBudget = Math.max(
                0,
                Number(campaign.budget || 0) -
                  Number(campaign.spent || 0),
              );

              const isEditing =
                continuingCampaignId === campaign.id;

              const editDisabled =
                continuingCampaignId !== null ||
                campaign.status === "completed" ||
                campaign.status === "cancelled" ||
                campaign.status === "rejected";

              return (
                <View
                  key={campaign.id}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]"
                >
                  {/* Campaign header */}
                  <View className="flex-row flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-4 dark:border-white/[0.06]">
                    <View className="flex-1">
                      <Text className="text-[10px] font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                        Boost campaign #{campaign.id}
                      </Text>

                      <Text className="mt-1 text-sm font-semibold capitalize text-gray-900 dark:text-white">
                        {campaign.objective}
                      </Text>
                    </View>

                    <View
                      className={`rounded-full px-3 py-1.5 ${status.background}`}
                    >
                      <Text
                        className={`text-[10px] font-semibold ${status.text}`}
                      >
                        {getStatusLabel(campaign.status)}
                      </Text>
                    </View>
                  </View>

                  {/* Original post */}
                  {post ? (
                    <View className="border-b border-gray-100 dark:border-white/[0.06]">
                      {isReel ? (
                        <ReelCard
                          post={post}
                          hideCommunityName
                          hideStarButton
                          canEdit={false}
                          canDelete={false}
                          canRepost={false}
                        />
                      ) : (
                        <PostCard
                          post={post}
                          hideCommunityName
                          hideStarButton
                          canEdit={false}
                          showPinnedLabel={false}
                          canDelete={false}
                          canRepost={false}
                        />
                      )}
                    </View>
                  ) : (
                    <View className="border-b border-gray-100 p-5 dark:border-white/[0.06]">
                      <Text className="text-xs leading-5 text-gray-600 dark:text-white/40">
                        The original post could not be loaded.
                        {"\n"}
                        Post ID: {campaign.post_id}
                      </Text>
                    </View>
                  )}

                  {/* Campaign information */}
                  <View className="flex-row flex-wrap gap-y-5 p-4">
                    <View className="w-1/2 pr-3">
                      <InfoItem
                        label="Budget"
                        value={formatAmount(
                          campaign.budget,
                          campaign.currency,
                        )}
                      />
                    </View>

                    <View className="w-1/2">
                      <InfoItem
                        label="Spent"
                        value={formatAmount(
                          campaign.spent,
                          campaign.currency,
                        )}
                      />
                    </View>

                    <View className="w-1/2 pr-3">
                      <InfoItem
                        label="Start date"
                        value={formatDate(
                          campaign.start_date,
                        )}
                        icon={CalendarDays}
                      />
                    </View>

                    <View className="w-1/2">
                      <InfoItem
                        label="End date"
                        value={formatDate(
                          campaign.end_date,
                        )}
                        icon={CalendarDays}
                      />
                    </View>

                    <View className="w-1/2 pr-3">
                      <InfoItem
                        label="Delivery status"
                        value={
                          deliveryStatus
                            ? getStatusLabel(deliveryStatus)
                            : "Not linked yet"
                        }
                      />
                    </View>

                    <View className="w-1/2">
                      <InfoItem
                        label="Remaining budget"
                        value={formatAmount(
                          remainingBudget,
                          campaign.currency,
                        )}
                      />
                    </View>
                  </View>

                  {/* Actions */}
                  <View className="gap-3 border-t border-gray-100 p-4 dark:border-white/[0.06]">
                    <Pressable
                      onPress={() =>
                        handleViewCampaign(campaign)
                      }
                      className="flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3.5"
                    >
                      <Eye size={15} color="#FFFFFF" />

                      <Text className="text-xs font-semibold text-white">
                        View Campaign
                      </Text>

                      <ArrowRight
                        size={14}
                        color="#FFFFFF"
                      />
                    </Pressable>

                    <Pressable
                      onPress={() =>
                        void handleEditCampaign(campaign)
                      }
                      disabled={editDisabled}
                      className={`flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 dark:border-white/[0.08] dark:bg-white/[0.03] ${
                        editDisabled ? "opacity-40" : ""
                      }`}
                    >
                      {isEditing ? (
                        <ActivityIndicator
                          size="small"
                          color={
                            isDark
                              ? "#FFFFFFB3"
                              : "#6B7280"
                          }
                        />
                      ) : (
                        <Pencil
                          size={15}
                          color={
                            isDark
                              ? "#FFFFFFB3"
                              : "#6B7280"
                          }
                        />
                      )}

                      <Text className="text-xs font-semibold text-gray-700 dark:text-white/70">
                        {isEditing
                          ? "Opening..."
                          : "Edit Campaign"}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}

      {/* Pagination */}
      {!loading &&
        !error &&
        campaigns.length > 0 && (
          <View className="mt-6 flex-row items-center justify-between gap-4">
            <Pressable
              disabled={!previousPage}
              onPress={() =>
                previousPage &&
                void loadCampaigns(previousPage)
              }
              className={`rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-white/[0.08] dark:bg-[#111111] ${
                !previousPage ? "opacity-40" : ""
              }`}
            >
              <Text className="text-xs font-semibold text-gray-700 dark:text-white/60">
                Previous
              </Text>
            </Pressable>

            <Text className="text-xs text-gray-500 dark:text-white/40">
              Page {page}
            </Text>

            <Pressable
              disabled={!nextPage}
              onPress={() =>
                nextPage &&
                void loadCampaigns(nextPage)
              }
              className={`rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-white/[0.08] dark:bg-[#111111] ${
                !nextPage ? "opacity-40" : ""
              }`}
            >
              <Text className="text-xs font-semibold text-gray-700 dark:text-white/60">
                Next
              </Text>
            </Pressable>
          </View>
        )}
    </ScrollView>
  );
}