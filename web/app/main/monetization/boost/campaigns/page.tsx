"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Eye,
  Megaphone,
  Pencil,
  RefreshCw,
  Wallet,
} from "lucide-react";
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

function formatDate(value: string | null | undefined) {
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

function getStatusClasses(status: string) {
  switch (status) {
    case "active":
      return "bg-emerald-500/10 text-emerald-500";

    case "scheduled":
      return "bg-blue-500/10 text-blue-500";

    case "pending_payment":
    case "pending_review":
    case "draft":
      return "bg-amber-500/10 text-amber-500";

    case "paused":
      return "bg-orange-500/10 text-orange-500";

    case "completed":
      return "bg-gray-500/10 text-gray-500";

    case "rejected":
    case "cancelled":
      return "bg-red-500/10 text-red-500";

    default:
      return "bg-gray-500/10 text-gray-500";
  }
}

export default function BoostCampaignsPage() {
  const { push } = useNavigation();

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
      } catch (err: any) {
        console.error(
          "Failed to load Boost campaigns:",
          err,
        );

        setError(
          err?.message ||
            "Unable to load your Boost campaigns.",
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
    push(`/main/monetization/boost/campaigns/${campaign.id}`);
  }

  async function handleEditCampaign(campaign: BoostCampaign) {
    if (continuingCampaignId !== null) return;
  
    const superiorBaseUrl =
      process.env.NEXT_PUBLIC_SUPERIOR_MASTER_URL;
  
    if (!superiorBaseUrl) {
      setError("Superior website URL is not configured.");
      return;
    }
  
    if (!campaign.post_id || !campaign.id) {
      setError("Campaign or original post information is missing.");
      return;
    }
  
    try {
      setContinuingCampaignId(campaign.id);
      setError(null);
  
      // Create a fresh handoff using the existing Tribe endpoint.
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
  
      // Return to Flask's main Boost page, not the create page.
      const superiorUrl = new URL(
        "/advertising/boost",
        superiorBaseUrl,
      );
  
      superiorUrl.searchParams.set("handoff", handoffCode);
      superiorUrl.searchParams.set("source", "tribe");
      superiorUrl.searchParams.set(
        "post_id",
        String(campaign.post_id),
      );
      superiorUrl.searchParams.set(
        "campaign_id",
        String(campaign.id),
      );
      superiorUrl.searchParams.set("mode", "edit");
  
      window.location.assign(superiorUrl.toString());
    } catch (err: any) {
      console.error(
        "[Boost Campaigns] Failed to open campaign for editing:",
        err,
      );
  
      setError(
        err?.message ||
          "Unable to open this campaign for editing.",
      );
  
      setContinuingCampaignId(null);
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 pb-20 dark:bg-[#090909]">
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
                <Megaphone size={18} />
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-500 dark:text-indigo-400">
                  Tribe Boost
                </p>

                <h1 className="mt-1 text-xl font-semibold text-gray-800 dark:text-white sm:text-2xl">
                  Your Boost Campaigns
                </h1>
              </div>
            </div>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-600 dark:text-white/40">
              View the posts you have promoted, check
              campaign status and manage your existing
              Boost campaigns.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadCampaigns(page, true)}
            disabled={refreshing || loading}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50 disabled:opacity-50 dark:border-white/[0.08] dark:bg-[#111111] dark:text-white/60 dark:hover:bg-white/[0.04]"
            aria-label="Refresh campaigns"
          >
            <RefreshCw
              size={16}
              className={
                refreshing ? "animate-spin" : ""
              }
            />
          </button>
        </div>

        {/* Summary */}
        <div className="mt-6 rounded-2xl border border-indigo-500/10 bg-indigo-500/[0.04] px-4 py-4 dark:bg-indigo-500/[0.05]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
              <Wallet size={19} />
            </div>

            <div>
              <p className="text-sm font-semibold text-gray-800 dark:text-white/80">
                Campaign management
              </p>

              <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
                {loading
                  ? "Loading your campaigns..."
                  : `${campaigns.length} campaign${
                      campaigns.length === 1 ? "" : "s"
                    } on this page`}
              </p>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="mt-6 space-y-5">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]"
              >
                <div className="h-36 animate-pulse bg-gray-200 dark:bg-white/[0.04]" />

                <div className="space-y-3 p-4">
                  <div className="h-4 w-32 animate-pulse rounded bg-gray-200 dark:bg-white/[0.05]" />
                  <div className="h-4 w-full animate-pulse rounded bg-gray-200 dark:bg-white/[0.05]" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-gray-200 dark:bg-white/[0.05]" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
            <p className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>

            <button
              type="button"
              onClick={() => void loadCampaigns(page)}
              className="mt-4 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty */}
        {!loading &&
          !error &&
          campaigns.length === 0 && (
            <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center dark:border-white/[0.08] dark:bg-[#111111]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                <Megaphone size={21} />
              </div>

              <h2 className="mt-4 text-sm font-semibold text-gray-800 dark:text-white">
                No Boost campaigns yet
              </h2>

              <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-gray-500 dark:text-white/30">
                Campaigns you create will appear here,
                together with their promoted posts and
                delivery status.
              </p>

              <button
                type="button"
                onClick={() => push("/main/boost")}
                className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                Start a Boost
              </button>
            </div>
          )}

        {/* Campaign list */}
        {!loading &&
          !error &&
          campaigns.length > 0 && (
            <div className="mt-6 space-y-6">
              {campaigns.map((campaign) => {
                const post = campaign.post;

                const isReel =
                  post?.content_type === "short_video";

                const deliveryStatus =
                  campaign.delivery?.status;

                return (
                  <article
                    key={campaign.id}
                    className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]"
                  >
                    {/* Campaign header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-4 dark:border-white/[0.06]">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-500 dark:text-indigo-400">
                          Boost campaign #{campaign.id}
                        </p>

                        <p className="mt-1 text-sm font-semibold capitalize text-gray-800 dark:text-white">
                          {campaign.objective}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1.5 text-[10px] font-semibold ${getStatusClasses(
                          campaign.status,
                        )}`}
                      >
                        {getStatusLabel(campaign.status)}
                      </span>
                    </div>

                    {/* Original post */}
                    {post ? (
                      <div className="border-b border-gray-100 dark:border-white/[0.06]">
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
                      </div>
                    ) : (
                      <div className="border-b border-gray-100 p-5 text-xs text-gray-500 dark:border-white/[0.06] dark:text-white/40">
                        The original post could not be loaded.
                        Post ID: {campaign.post_id}
                      </div>
                    )}

                    {/* Campaign information */}
                    <div className="grid gap-4 p-4 sm:grid-cols-2">
                      <InfoItem
                        label="Budget"
                        value={formatAmount(
                          campaign.budget,
                          campaign.currency,
                        )}
                      />

                      <InfoItem
                        label="Spent"
                        value={formatAmount(
                          campaign.spent,
                          campaign.currency,
                        )}
                      />

                      <InfoItem
                        label="Start date"
                        value={formatDate(campaign.start_date)}
                        icon={<CalendarDays size={14} />}
                      />

                      <InfoItem
                        label="End date"
                        value={formatDate(campaign.end_date)}
                        icon={<CalendarDays size={14} />}
                      />

                      <InfoItem
                        label="Delivery status"
                        value={
                          deliveryStatus
                            ? getStatusLabel(deliveryStatus)
                            : "Not linked yet"
                        }
                      />

                      <InfoItem
                        label="Remaining budget"
                        value={formatAmount(
                          Math.max(
                            0,
                            Number(campaign.budget || 0) -
                              Number(campaign.spent || 0),
                          ),
                          campaign.currency,
                        )}
                      />
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-3 border-t border-gray-100 p-4 sm:flex-row dark:border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() =>
                          handleViewCampaign(campaign)
                        }
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-xs font-semibold text-white transition hover:bg-indigo-700"
                      >
                        <Eye size={15} />
                        View Campaign
                        <ArrowRight size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleEditCampaign(campaign)
                        }
                        disabled={
                          continuingCampaignId !== null ||
                          campaign.status === "completed" ||
                          campaign.status === "cancelled" ||
                          campaign.status === "rejected"
                        }
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[0.08] dark:text-white/70 dark:hover:bg-white/[0.04]"
                      >
                        <Pencil size={15} />
                        {continuingCampaignId === campaign.id
                          ? "Opening..."
                          : "Edit Campaign"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

        {/* Pagination */}
        {!loading &&
          !error &&
          campaigns.length > 0 && (
            <div className="mt-6 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={!previousPage}
                onClick={() =>
                  previousPage &&
                  void loadCampaigns(previousPage)
                }
                className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[0.08] dark:bg-[#111111] dark:text-white/60"
              >
                Previous
              </button>

              <span className="text-xs text-gray-500 dark:text-white/40">
                Page {page}
              </span>

              <button
                type="button"
                disabled={!nextPage}
                onClick={() =>
                  nextPage &&
                  void loadCampaigns(nextPage)
                }
                className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[0.08] dark:bg-[#111111] dark:text-white/60"
              >
                Next
              </button>
            </div>
          )}
      </div>
    </main>
  );
}

function InfoItem({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-[10px] font-medium text-gray-500 dark:text-white/35">
        {icon}
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-semibold text-gray-800 dark:text-white/80">
        {value}
      </p>
    </div>
  );
}