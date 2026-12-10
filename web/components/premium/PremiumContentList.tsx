"use client";

import PostCard from "@/components/PostCard";
import ReelCard from "@/components/ReelCard";
import type {
  PostCardData
} from "@/components/PostCard";

import type {
  PremiumContentItem,
} from "@/lib/premium/types";

interface PremiumContentListProps {
  posts?: PremiumContentItem[] | null;
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  onPostPress?: (post: PostCardData) => void;
  onRemove?: (item: PremiumContentItem) => void;
  removingItemId?: number | null;
}

function LoadingContent() {
  return (
    <div className="space-y-4">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="h-48 animate-pulse bg-gray-200 dark:bg-gray-800" />

          <div className="space-y-3 p-4">
            <div className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-4 w-full rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function PremiumContentList({
  posts,
  loading = false,
  error = null,
  emptyMessage = "No premium content available yet.",
  onPostPress,
  onRemove,
  removingItemId = null,
}: PremiumContentListProps) {
  if (loading) {
    return <LoadingContent />;
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
        <p className="text-sm leading-5 text-red-700 dark:text-red-400">
          {error}
        </p>
      </div>
    );
  }

  const safeItems = Array.isArray(posts)
    ? posts
    : [];

  if (safeItems.length === 0) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
        <p className="text-center text-sm text-gray-500 dark:text-gray-400">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {safeItems.map((item) => {
        const post = item?.post;

        if (!post) {
          return null;
        }

        const isReel =
          post.content_type === "short_video";

        const isRemoving =
          removingItemId === item.id;

        const handleClick = () => {
          onPostPress?.(post);
        };

        return (
          <div
            key={item.id}
            className="relative w-full max-w-full"
          >
            {/* Remove button */}
            {onRemove && (
              <div className="mb-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => onRemove(item)}
                  disabled={isRemoving}
                  className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/60 dark:bg-gray-900 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  {isRemoving
                    ? "Removing..."
                    : "Remove from premium"}
                </button>
              </div>
            )}

            <div
              onClick={
                onPostPress
                  ? handleClick
                  : undefined
              }
              className="overflow-hidden rounded-2xl"
            >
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
  );
}