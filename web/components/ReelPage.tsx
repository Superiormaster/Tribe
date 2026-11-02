'use client';

import { useParams } from "next/navigation";

import CommentsModal from "@/components/CommentsModal";
import { useReels } from "@/reelsHook/useReels";
import { useReelPlayer } from "@/reelsHook/useReelsPlayer";
import ReelItem from "@/components/reels/ReelItem";
import ReelAdItem from "@/components/reels/ReelAdItem";
import NoReels from "@/components/reels/NoReels";
import ReelNetworkStatus from "@/components/reels/ReelNetworkStatus";
import ReelSkeleton from "@/components/reels/ReelSkeleton";

function isCampaignAd(item: any): boolean {
  return (
    item?.item_type === "superior_ad" ||
    item?.type === "superior_ad"
  );
}

function isPlayableCampaignAd(item: any): boolean {
  if (!isCampaignAd(item)) return false;

  if (
    !Number.isFinite(Number(item.campaign_id)) ||
    Number(item.campaign_id) <= 0 ||
    item.publisher !== "tribe" ||
    item.status !== "active"
  ) {
    return false;
  }

  return Boolean(
    item.media?.some(
      (media: any) =>
        (media.media_type === "video" ||
          media.media_type === "image") &&
        (media.url || media.thumbnail_url)
    )
  );
}

function hasReelVideo(item: any): boolean {
  if (isCampaignAd(item)) {
    return Boolean(
      isPlayableCampaignAd(item) &&
      item.media?.some(
        (media: any) =>
          media.media_type === "video" &&
          (media.url || media.thumbnail_url)
      )
    );
  }

  return Boolean(
    item?.content_type === "short_video" &&
    item?.media_files?.some(
      (media: any) => media.media_type === "video"
    )
  );
}

export default function ReelsPage() {
  const params = useParams();
  const rawReelId = Number(params.id);
  const reelId = Number.isFinite(rawReelId) && rawReelId > 0
    ? rawReelId
    : undefined;

  const reelsState = useReels(reelId);

  const player = useReelPlayer({
    reels: reelsState.reels,
    loadMore: reelsState.loadMore,
  });

  const openedPostId = reelsState.openCommentsPostId;

  if (reelsState.loading && reelsState.reels.length === 0) {
    return (
      <>
        <ReelNetworkStatus />
        <ReelSkeleton />
      </>
    );
  }

  const visibleItems = reelsState.reels.filter((item: any) => {
    if (isCampaignAd(item)) {
      return isPlayableCampaignAd(item);
    }

    return (
      item?.content_type === "short_video" &&
      item?.media_files?.some(
        (media: any) => media.media_type === "video"
      )
    );
  });

  if (visibleItems.length === 0) {
    return <NoReels />;
  }

  return (
    <>
      <ReelNetworkStatus />

      <div
        ref={player.containerRef}
        className="h-dvh overflow-y-scroll snap-y snap-mandatory bg-black"
      >
        {visibleItems.map((item: any, index: number) => {
          if (isCampaignAd(item)) {
            return (
              <ReelAdItem
                key={`ad-${item.campaign_id}`}
                ad={item}
                index={index}
                onRemove={() => {
                  reelsState.setReels((previous: any[]) =>
                    previous.filter(
                      (entry: any) =>
                        !(
                          isCampaignAd(entry) &&
                          Number(entry.campaign_id) ===
                            Number(item.campaign_id)
                        )
                    )
                  );
                }}
                muted={player.muted}
                onToggleMute={player.toggleMute}
              />
            );
          }

          return (
            <ReelItem
              key={`post-${item.id}`}
              reel={item}
              index={index}
              reels={visibleItems.filter(
                (entry: any) => !isCampaignAd(entry)
              )}
              player={player}
              reelsState={reelsState}
            />
          );
        })}

        {openedPostId && (
          <CommentsModal
            postId={openedPostId}
            onCommentsCountChange={(count) => {
              reelsState.setReels((previous: any[]) =>
                previous.map((item: any) =>
                  !isCampaignAd(item) &&
                  Number(item.id) === Number(openedPostId)
                    ? {
                        ...item,
                        comments_count: count,
                      }
                    : item
                )
              );
            }}
            onClose={() =>
              reelsState.setOpenCommentsPostId(null)
            }
          />
        )}
      </div>
    </>
  );
}