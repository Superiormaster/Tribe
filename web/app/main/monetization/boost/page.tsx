"use client";

import { useEffect, useCallback, useState } from "react";
import { ArrowRight, Eye, Check, Megaphone, X } from "lucide-react";

import { useNavigation } from "@/utils/useNavigation";
import {
  useSearchParams,
} from "next/navigation";

import PostCard from "@/components/PostCard";
import ReelCard from "@/components/ReelCard";

import {
  getCurrentUserProfile,
  getMyPosts,
} from "@/lib/premium/api";
import { apiRequest } from "@/utils/api";

interface ProfilePost {
  id: number;
  caption?: string | null;
  content?: string | null;
  content_type?: string | null;
  created_at?: string;
  media?: any[];
  media_files?: any[];
  [key: string]: any;
}

interface ProfilePostsResponse {
  results: Array<{
    type: string;
    data: ProfilePost;
  }>;
  next?: string | null;
  previous?: number | null;
}

export default function BoostContentPage() {

  const [creatorPosts, setCreatorPosts] =
    useState<ProfilePost[]>([]);

  const [loading, setLoading] =
    useState(true);
  
  const { push } = useNavigation();

  const [error, setError] =
    useState<string | null>(null);

  const [selectedPostId, setSelectedPostId] =
    useState<number | null>(null);

  const [continuing, setContinuing] =
    useState(false);

  const searchParams = useSearchParams();

  const reconnect =
    searchParams.get("reconnect") === "1";
  
  const reconnectPostId =
    Number(searchParams.get("post_id"));

  useEffect(() => {
    loadCreatorPosts();
  }, []);

  async function loadCreatorPosts() {
    try {
      setLoading(true);
      setError(null);

      /*
       * Get the current user's username.
       */
      const profile =
        await getCurrentUserProfile();

      const username =
        profile?.username;

      if (!username) {
        throw new Error(
          "Unable to determine your username."
        );
      }

      /*
       * Load the creator's own posts.
       */
      const response =
        await getMyPosts(username);

      const data =
        response as ProfilePostsResponse;

      const ownPosts = (
        data?.results || []
      )
        .filter(
          (item) =>
            item?.type === "post" &&
            item?.data?.id
        )
        .map(
          (item) => item.data
        );

      setCreatorPosts(ownPosts);
    } catch (err: any) {
      console.error(
        "Failed to load posts for boost:",
        err
      );

      setError(
        err?.message ||
          "Unable to load your posts."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSelectPost(postId: number) {
    if (continuing) return;

    setSelectedPostId((current) =>
      current === postId
        ? null
        : postId
    );
  }

  const reconnectToSuperior = useCallback(async () => {
    if (!reconnectPostId || Number.isNaN(reconnectPostId)) {
      setError("Unable to reconnect this Boost request.");
      return;
    }

    const reconnectCampaignId =
      searchParams.get("campaign_id");

    const reconnectMode =
      searchParams.get("mode");
  
    const superiorBaseUrl =
      process.env.NEXT_PUBLIC_SUPERIOR_MASTER_URL;
  
    if (!superiorBaseUrl) {
      setError(
        "Superior website URL is not configured."
      );
      return;
    }
  
    try {
      setContinuing(true);
      setError(null);
  
      console.log(
        "[Boost] Refreshing expired Boost handoff",
        {
          postId: reconnectPostId,
        }
      );
  
      const response = await apiRequest(
        "api/users/boost-handoff/refresh/",
        {
          method: "POST",
          data: {
            post_id: reconnectPostId,
          },
        }
      );
  
      console.log(
        "[Boost] Refresh handoff response:",
        response
      );
  
      const handoffCode =
        response?.handoff_code;
  
      if (!handoffCode) {
        throw new Error(
          response?.message ||
            "Unable to reconnect your Boost session."
        );
      }
  
      const superiorUrl = new URL(
        "/advertising/boost",
        superiorBaseUrl
      );
  
      superiorUrl.searchParams.set(
        "handoff",
        handoffCode
      );
  
      superiorUrl.searchParams.set(
        "source",
        "tribe"
      );
  
      superiorUrl.searchParams.set(
        "post_id",
        String(reconnectPostId)
      );
  
      if (reconnectCampaignId) {
        superiorUrl.searchParams.set(
          "campaign_id",
          reconnectCampaignId,
        );
      }
  
      if (reconnectMode === "edit") {
        superiorUrl.searchParams.set("mode", "edit");
      }
  
      window.location.assign(
        superiorUrl.toString()
      );
    } catch (err) {
      console.error(
        "[Boost] Reconnection failed:",
        err
      );
  
      setError(
        err?.message ||
          "Unable to reconnect to Superior."
      );
  
      setContinuing(false);
    }
  }, [reconnectPostId, searchParams]);
  
  async function handleContinue() {
    if (!selectedPostId || continuing) {
      return;
    }
  
    const superiorBaseUrl =
      process.env.NEXT_PUBLIC_SUPERIOR_MASTER_URL;
  
    if (!superiorBaseUrl) {
      setError(
        "Superior website URL is not configured."
      );
      return;
    }
  
    try {
      setContinuing(true);
      setError(null);
  
      console.log(
        "[Boost] Creating secure handoff",
        {
          postId: selectedPostId,
        }
      );
  
      const response = await apiRequest(
        "api/users/boost-handoff/",
        {
          method: "POST",
          data: {
            post_id: selectedPostId,
          },
        }
      );
  
      console.log(
        "[Boost] Handoff response:",
        response
      );
  
      const handoffCode =
        response?.handoff_code;
  
      if (!handoffCode) {
        throw new Error(
          "Unable to create secure Boost handoff."
        );
      }
  
      const superiorUrl = new URL(
        "/advertising/boost",
        superiorBaseUrl
      );
  
      superiorUrl.searchParams.set(
        "handoff",
        handoffCode
      );
  
      superiorUrl.searchParams.set(
        "source",
        "tribe"
      );
  
      superiorUrl.searchParams.set(
        "post_id",
        String(selectedPostId)
      );
  
      console.log(
        "[Boost] Redirecting to Superior"
      );
  
      window.location.assign(
        superiorUrl.toString()
      );
  
    } catch (err: any) {
      console.error(
        "[Boost] Handoff failed:",
        err
      );
  
      setError(
        err?.message ||
          "Unable to securely continue to Superior."
      );
  
      setContinuing(false);
    }
  }

  function handleCancel() {
    if (continuing) return;
  
    window.history.back();
  }
  
  useEffect(() => {
    if (
      reconnect &&
      reconnectPostId &&
      !Number.isNaN(reconnectPostId)
    ) {
      reconnectToSuperior();
    }
  }, [
    reconnect,
    reconnectPostId,
    reconnectToSuperior,
  ]);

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
                  Select content to boost
                </h1>
              </div>
            </div>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-600 dark:text-white/40">
              Choose one of your posts to promote on Tribe.
              You will review the boost details before any
              TRBC is spent.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCancel}
            disabled={continuing}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50 disabled:opacity-50 dark:border-white/[0.08] dark:bg-[#111111] dark:text-white/40 dark:hover:bg-white/[0.04]"
            aria-label="Close"
          >
            <X size={17} />
          </button>
        </div>

        {/* Selection status */}
        <div className="mt-6 rounded-2xl border border-indigo-500/10 bg-indigo-500/[0.04] px-4 py-3 dark:bg-indigo-500/[0.05]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-gray-700 dark:text-white/75">
                {selectedPostId
                  ? "Post selected"
                  : "Select one post"}
              </p>

              <p className="mt-1 text-[11px] text-gray-500 dark:text-white/30">
                {selectedPostId
                  ? "Continue to configure your boost."
                  : "Only one post can be boosted at a time."}
              </p>
            </div>
  
            <div className="mt-4">
              <button
                type="button"
                onClick={() => push("/main/monetization/boost/campaigns")}
                disabled={continuing}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-white/[0.08] dark:bg-[#111111] dark:text-white/75 dark:hover:bg-white/[0.04]"
              >
                <Eye size={15} />
                View Campaigns
                <ArrowRight size={14} />
              </button>
            </div>

            {selectedPostId && (
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-500 text-white">
                <Check size={15} />
              </div>
            )}
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="mt-6 space-y-4">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]"
              >
                <div className="h-40 animate-pulse bg-gray-200 dark:bg-white/[0.04]" />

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
              onClick={loadCreatorPosts}
              className="mt-4 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty */}
        {!loading &&
          !error &&
          creatorPosts.length === 0 && (
            <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center dark:border-white/[0.08] dark:bg-[#111111]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                <Megaphone size={21} />
              </div>

              <h2 className="mt-4 text-sm font-semibold text-gray-800 dark:text-white">
                No posts available
              </h2>

              <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-gray-500 dark:text-white/30">
                Create a post first before trying to
                boost your content.
              </p>

              <button
                type="button"
                onClick={() =>
                  push("/main/create")
                }
                className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                Create a post
              </button>
            </div>
          )}

        {/* Posts */}
        {!loading &&
          !error &&
          creatorPosts.length > 0 && (
            <div className="mt-6 space-y-5">
              {creatorPosts.map((post) => {
                const selected =
                  selectedPostId === post.id;

                const isReel =
                  post.content_type ===
                  "short_video";

                return (
                  <div
                    key={post.id}
                    onClick={() =>
                      handleSelectPost(post.id)
                    }
                    className={[
                      "relative cursor-pointer rounded-2xl transition-all",
                      selected
                        ? "ring-2 ring-indigo-500"
                        : "ring-1 ring-gray-200 hover:ring-indigo-300 dark:ring-white/[0.07] dark:hover:ring-indigo-500/40",
                    ].join(" ")}
                  >
                    {/* Selection indicator */}
                    <div
                      className={[
                        "absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full border-2 shadow-md transition",
                        selected
                          ? "border-indigo-500 bg-indigo-500 text-white"
                          : "border-white bg-white/90 text-transparent dark:border-gray-700 dark:bg-gray-900/90",
                      ].join(" ")}
                    >
                      {selected && (
                        <Check size={16} />
                      )}
                    </div>

                    {/* Prevent interactions with the post itself */}
                    <div className="pointer-events-none">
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
                  </div>
                );
              })}
            </div>
          )}

        {/* Bottom action */}
        {!loading &&
          !error &&
          creatorPosts.length > 0 && (
            <div className="sticky bottom-0 z-30 mt-6 border-t border-gray-200 bg-gray-100/95 py-4 backdrop-blur dark:border-white/[0.07] dark:bg-[#090909]/95">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-700 dark:text-white/70">
                    {selectedPostId
                      ? "Ready to continue"
                      : "Choose a post"}
                  </p>

                  <p className="mt-1 text-[10px] text-gray-500 dark:text-white/30">
                    TRBC will not be deducted at this stage.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleContinue}
                  disabled={
                    !selectedPostId ||
                    continuing
                  }
                  className="flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {continuing
                    ? "Opening..."
                    : "Continue"}

                  {!continuing && (
                    <ArrowRight size={15} />
                  )}
                </button>
              </div>
            </div>
          )}
      </div>
    </main>
  );
}