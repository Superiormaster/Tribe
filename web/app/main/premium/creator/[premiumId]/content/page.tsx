"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useNavigation } from "@/utils/useNavigation";

import PremiumHeader from "@/components/premium/PremiumHeader";
import PremiumContentList from "@/components/premium/PremiumContentList";
import PostCard from '@/components/PostCard';
import ReelCard from '@/components/ReelCard';

import {
  getPremium,
  getPremiumContent,
  getCurrentUserProfile,
  getMyPosts,
  addPremiumContent,
  removePremiumContent,
} from "@/lib/premium/api";

import type {
  CreatorPremium,
  PremiumPost,
  PremiumContentItem,
} from "@/lib/premium/types";

interface ProfilePost {
  id: number;
  caption?: string | null;
  content?: string | null;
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

export default function CreatorPremiumContentPage() {
  const params = useParams();
  const { push } = useNavigation();

  const premiumId = Number(params.premiumId);

  const [premium, setPremium] =
    useState<CreatorPremium | null>(null);

  const [posts, setPosts] =
    useState<PremiumContentItem[]>([]);

  const [loading, setLoading] = useState(true);
  
  const [removingItemId, setRemovingItemId] = useState<number | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const [showAddModal, setShowAddModal] =
    useState(false);

  const [creatorPosts, setCreatorPosts] =
    useState<ProfilePost[]>([]);

  const [loadingPosts, setLoadingPosts] =
    useState(false);

  const [selectedPostId, setSelectedPostId] =
    useState<number | null>(null);

  const [adding, setAdding] = useState(false);

  const [addError, setAddError] =
    useState<string | null>(null);

  useEffect(() => {
    if (!premiumId) return;

    loadPremium();
  }, [premiumId]);

  async function handleRemoveContent(
    item: PremiumContentItem
  ) {
    if (removingItemId) return;
  
    const confirmed = window.confirm(
      "Remove this post from the premium product?"
    );
  
    if (!confirmed) return;
  
    try {
      setRemovingItemId(item.id);
      setAddError(null);
  
      await removePremiumContent(
        premiumId,
        item.id
      );
  
      // Reload the premium content.
      const updatedPosts =
        await getPremiumContent(premiumId);
  
      const contentResults =
        Array.isArray(updatedPosts)
          ? updatedPosts
          : Array.isArray(updatedPosts?.results)
            ? updatedPosts.results
            : [];
  
      setPosts(contentResults);
    } catch (err: any) {
      console.error(
        "Failed to remove premium content:",
        err
      );
  
      setAddError(
        err?.message ||
          "Unable to remove this post from premium content."
      );
    } finally {
      setRemovingItemId(null);
    }
  }

  async function loadPremium() {
    try {
      setLoading(true);
      setError(null);

      const [
        premiumData,
        contentData,
      ] = await Promise.all([
        getPremium(premiumId),
        getPremiumContent(premiumId),
      ]);
      
      setPremium(premiumData);
      
      const contentResults = Array.isArray(contentData)
        ? contentData
        : Array.isArray(contentData?.results)
          ? contentData.results
          : [];
      
      setPosts(contentResults);
    } catch (err: any) {
      setError(
        err?.message ||
          "Unable to load premium content."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleAddContent() {
    if (loadingPosts) return;

    try {
      setShowAddModal(true);
      setLoadingPosts(true);
      setAddError(null);
      setSelectedPostId(null);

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
        "Failed to load creator posts:",
        err
      );

      setAddError(
        err?.message ||
          "Unable to load your posts."
      );
    } finally {
      setLoadingPosts(false);
    }
  }

  async function handleConfirmAdd() {
    if (
      !selectedPostId ||
      adding
    ) {
      return;
    }

    try {
      setAdding(true);
      setAddError(null);

      await addPremiumContent(
        premiumId,
        selectedPostId
      );

      /*
       * Reload premium content after
       * successfully adding the post.
       */
      const updatedPosts =
        await getPremiumContent(premiumId);
      
      const contentResults = Array.isArray(updatedPosts)
        ? updatedPosts
        : Array.isArray(updatedPosts?.results)
          ? updatedPosts.results
          : [];
      
      setPosts(contentResults);

      setShowAddModal(false);
      setSelectedPostId(null);
    } catch (err: any) {
      console.error(
        "Failed to add premium content:",
        err
      );

      setAddError(
        err?.message ||
          "Unable to add this post to premium content."
      );
    } finally {
      setAdding(false);
    }
  }

  function closeAddModal() {
    if (adding) return;

    setShowAddModal(false);
    setSelectedPostId(null);
    setAddError(null);
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white dark:bg-gray-900">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Loading content...
        </p>
      </main>
    );
  }

  if (error || !premium) {
    return (
      <main className="min-h-screen bg-white dark:bg-gray-900">
        <div className="mx-auto max-w-4xl px-4 py-6">
          <PremiumHeader
            title="Premium Content"
            showBack
            onBack={() =>
              push(
                `/main/premium/creator/${premiumId}`
              )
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
    <main className="min-h-screen bg-white mb-12 dark:bg-gray-900">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">

        <PremiumHeader
          title="Premium Content"
          subtitle={premium.title}
          showBack
          onBack={() =>
            push(
              `/main/premium/creator/${premium.id}`
            )
          }
        />

        <div className="mt-6">

          {/* Product information */}
          <div className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-900">
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
              {premium.title}
            </h1>

            {premium.description && (
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600 dark:text-gray-400">
                {premium.description}
              </p>
            )}

            <div className="mt-4 flex items-center gap-3">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  premium.status === "published"
                    ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400"
                    : "bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-400"
                }`}
              >
                {premium.status.toUpperCase()}
              </span>

              <span className="text-xs capitalize text-gray-500 dark:text-gray-400">
                {premium.premium_type}
              </span>
            </div>
          </div>

          {/* Content header */}
          <div className="mt-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Add premium content
              </h2>
              
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Select a post to include in this premium product.
              </p>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {posts.length}{" "}
                {posts.length === 1
                  ? "item"
                  : "items"}
              </p>
            </div>

            <button
              type="button"
              onClick={handleAddContent}
              disabled={loadingPosts}
              className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loadingPosts
                ? "Loading..."
                : "+ Add content"}
            </button>
          </div>

          {/* Content list */}
          <div className="mt-6">
            <PremiumContentList
              posts={posts}
              loading={false}
              error={null}
              emptyMessage="No premium content has been added yet."
              onRemove={handleRemoveContent}
              removingItemId={removingItemId}
            />
          </div>
        </div>
      </div>

      {/* Add content modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-6"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget
            ) {
              closeAddModal();
            }
          }}
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-gray-900">

            {/* Modal header */}
            <div className="flex items-start justify-between border-b border-gray-200 p-5 dark:border-gray-800">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Add premium content
                </h2>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Select one of your existing posts.
                </p>
              </div>

              <button
                type="button"
                onClick={closeAddModal}
                disabled={adding}
                className="rounded-lg px-2 py-1 text-lg text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
              >
                ×
              </button>
            </div>

            {/* Posts */}
            <div className="flex-1 overflow-y-auto p-5">

              {loadingPosts && (
                <div className="py-10 text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Loading your posts...
                  </p>
                </div>
              )}

              {!loadingPosts &&
                creatorPosts.length === 0 &&
                !addError && (
                  <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      You don't have any eligible posts.
                    </p>

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                      Create a post first, then add it
                      to your premium content.
                    </p>
                  </div>
                )}

                {!loadingPosts && creatorPosts.length > 0 && (
                  <div className="space-y-4">
                    {creatorPosts.map((post) => {
                      const selected = selectedPostId === post.id;
                
                      const isReel =
                        post.content_type === "short_video";
                
                      return (
                        <div
                          key={post.id}
                          onClick={() => {
                            if (!adding) {
                              setSelectedPostId(post.id);
                            }
                          }}
                          className={`relative cursor-pointer rounded-2xl transition ${
                            selected
                              ? "ring-2 ring-indigo-600 dark:ring-indigo-500"
                              : "ring-1 ring-gray-200 hover:ring-indigo-300 dark:ring-gray-800 dark:hover:ring-indigo-700"
                          }`}
                        >
                          {/* Selection indicator */}
                          <div
                            className={`absolute right-3 top-3 z-20 flex h-7 w-7 items-center justify-center rounded-full border-2 shadow-sm ${
                              selected
                                ? "border-indigo-600 bg-indigo-600 text-white"
                                : "border-white bg-white/90 text-transparent dark:border-gray-700 dark:bg-gray-900/90"
                            }`}
                          >
                            {selected ? "✓" : ""}
                          </div>
                
                          {/* Prevent the card's own buttons from being clicked */}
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

              {addError && (
                <div className="mt-4 rounded-xl bg-red-50 p-4 dark:bg-red-950/30">
                  <p className="text-sm text-red-600 dark:text-red-400">
                    {addError}
                  </p>
                </div>
              )}
            </div>

            {/* Modal footer */}
            <div className="flex items-center justify-end gap-3 border-t border-gray-200 p-5 dark:border-gray-800">
              <button
                type="button"
                onClick={closeAddModal}
                disabled={adding}
                className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmAdd}
                disabled={
                  !selectedPostId ||
                  adding ||
                  loadingPosts
                }
                className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {adding
                  ? "Adding..."
                  : "Add to premium"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}