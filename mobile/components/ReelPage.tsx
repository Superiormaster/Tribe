import { useLocalSearchParams } from "expo-router";
import { useMemo, useRef, useState } from "react";
import {
  FlatList,
  View,
  useWindowDimensions,
} from "react-native";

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

function isVisibleFeedItem(item: any): boolean {
  if (isCampaignAd(item)) {
    return isPlayableCampaignAd(item);
  }

  return hasReelVideo(item);
}

export default function ReelsPage() {
  const params = useLocalSearchParams<{
    id?: string | string[];
  }>();

  const rawReelId = Number(
    Array.isArray(params.id) ? params.id[0] : params.id
  );

  const reelId =
    Number.isFinite(rawReelId) && rawReelId > 0
      ? rawReelId
      : undefined;

  const { height: screenHeight } = useWindowDimensions();

  const [feedHeight, setFeedHeight] = useState(0);

  const reelsState = useReels(reelId);

  const player = useReelPlayer({
    reels: reelsState.reels,
    loadMore: reelsState.loadMore,
  });

  const openedPostId = reelsState.openCommentsPostId;

  /*
   * Only show valid video reels and playable Superior Ads.
   * Image advertisements are also allowed in the feed.
   */
  const visibleItems = useMemo(
    () =>
      reelsState.reels.filter((item: any) =>
        isVisibleFeedItem(item)
      ),
    [reelsState.reels]
  );

  /*
   * Keep the regular reel list separate because ReelItem
   * expects the actual video reels, not campaign advertisements.
   */
  const videoReels = useMemo(
    () =>
      visibleItems.filter(
        (item: any) => !isCampaignAd(item)
      ),
    [visibleItems]
  );

  /*
   * Track the currently visible FlatList item.
   * ReelAdItem uses this to control playback and tracking.
   */
  const [activeItemKey, setActiveItemKey] =
    useState<string | null>(null);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 80,
    minimumViewTime: 100,
  }).current;

  const onViewableItemsChanged = useRef(
    ({
      viewableItems,
    }: {
      viewableItems: Array<{
        item: any;
        isViewable: boolean;
      }>;
    }) => {
      const activeItem = viewableItems.find(
        (entry) => entry.isViewable
      );

      if (!activeItem) return;

      const item = activeItem.item;

      const key = isCampaignAd(item)
        ? `ad-${item.campaign_id}`
        : `post-${item.id}`;

      setActiveItemKey(key);
    }
  ).current;

  /*
   * Initial loading state.
   */
  if (
    reelsState.loading &&
    reelsState.reels.length === 0
  ) {
    return (
      <View className="flex-1 bg-black">
        <ReelNetworkStatus />
        <ReelSkeleton />
      </View>
    );
  }

  /*
   * Empty feed state.
   */
  if (visibleItems.length === 0) {
    return <NoReels />;
  }

  /*
   * Update comments count in the original feed item.
   * Campaign advertisements are not modified here.
   */
  const handleCommentsCountChange = (count: number) => {
    if (!openedPostId) return;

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
  };

  /*
   * Remove a campaign advertisement from the feed.
   */
  const handleRemoveAd = (campaignId: number) => {
    reelsState.setReels((previous: any[]) =>
      previous.filter(
        (item: any) =>
          !(
            isCampaignAd(item) &&
            Number(item.campaign_id) === Number(campaignId)
          )
      )
    );
  };

  /*
   * Render video reels and Superior Ads.
   */
  const renderReel = ({
    item,
    index,
  }: {
    item: any;
    index: number;
  }) => {
    const itemKey = isCampaignAd(item)
      ? `ad-${item.campaign_id}`
      : `post-${item.id}`;

    const itemIsVisible = activeItemKey === itemKey;

    return (
      <View
        className="w-full bg-black"
        style={{ height: feedHeight }}
      >
        {isCampaignAd(item) ? (
          <ReelAdItem
            ad={item}
            index={index}
            onRemove={handleRemoveAd}
            muted={player.muted}
            onToggleMute={player.toggleMute}
            isVisible={itemIsVisible}
          />
        ) : (
          <ReelItem
            reel={item}
            index={videoReels.findIndex(
              (reel: any) =>
                Number(reel.id) === Number(item.id)
            )}
            reels={videoReels}
            player={player}
            reelsState={reelsState}
            isVisible={itemIsVisible}
          />
        )}
      </View>
    );
  };

  return (
    <View
      className="flex-1 bg-black"
      onLayout={(event) => {
        const height = event.nativeEvent.layout.height;
  
        setFeedHeight((previous) =>
          previous !== height ? height : previous
        );
      }}
    >
      <ReelNetworkStatus />
  
      <FlatList
        data={visibleItems}
        keyExtractor={(item: any) =>
          isCampaignAd(item)
            ? `ad-${item.campaign_id}`
            : `post-${item.id}`
        }
        renderItem={renderReel}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        decelerationRate="fast"
        bounces={false}
        directionalLockEnabled
        removeClippedSubviews={false}
        windowSize={3}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        className="flex-1 bg-black"
        extraData={activeItemKey}
        viewabilityConfig={viewabilityConfig}
        onViewableItemsChanged={onViewableItemsChanged}
        onEndReached={() => {
          if (!reelsState.loading) {
            reelsState.loadMore();
          }
        }}
        onEndReachedThreshold={0.7}
      />
  
      {openedPostId && (
        <CommentsModal
          postId={openedPostId}
          onCommentsCountChange={handleCommentsCountChange}
          onClose={() =>
            reelsState.setOpenCommentsPostId(null)
          }
        />
      )}
    </View>
  );
}