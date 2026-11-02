"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bookmark,
  ChartNoAxesColumn,
  ExternalLink,
  MessageCircle,
  MoreHorizontal,
  Share2,
  ThumbsUp,
} from "lucide-react";

import { apiRequest } from "@/utils/api";
import { formatCount } from "@/utils/formatCount";
import { useInView } from "@/components/UseInView";
import { UserContext } from "@/components/UserContext";
import { useContext } from "react";
import toast from "react-hot-toast";

import CampaignAdCommentsModal from "./CampaignAdCommentsModal";

type CampaignAdMedia = {
  id?: number;
  media_id?: string;
  media_type: "image" | "video";
  url?: string;
  thumbnail_url?: string;
  duration?: number | null;
};

export type CampaignAd = {
  campaign_id: number;

  // These fields are display data, not Tribe Post IDs.
  id?: number;
  request_id?: number;

  name?: string;
  description?: string;
  destination_url?: string;

  publisher?: string;
  placement?: string;
  status?: string;

  advertiser?: {
    company_name?: string;
    profile_image_url?: string | null;
  };

  creator?: {
    label?: string;
    type?: string;
  };

  media?: CampaignAdMedia[];

  likes_count?: number;
  comments_count?: number;
  shares_count?: number;
  views_count?: number;
  bookmarks_count?: number;

  is_liked?: boolean;
  is_bookmarked?: boolean;

  tracking?: {
    impression_url?: string;
    click_url?: string;
  };
};

type FeedAdCardProps = {
  ad: CampaignAd;

  placement: "in_feed" | "community_feed";

  onRemove?: (campaignId: number) => void;
  savedSnapshot?: boolean;
};

export default function FeedAdCard({
  ad,
  placement,
  onRemove,
  savedSnapshot,
}: FeedAdCardProps) {
  const { user: currentUser } = useContext(UserContext)!;

  const campaignId = Number(ad.campaign_id);

  const [liked, setLiked] = useState(Boolean(ad.is_liked));
  const [likes, setLikes] = useState(
    Math.max(0, Number(ad.likes_count) || 0)
  );
  
  const [bookmarked, setBookmarked] = useState(
    Boolean(ad.is_bookmarked)
  );
  
  const [commentsCount, setCommentsCount] = useState(
    Math.max(0, Number(ad.comments_count) || 0)
  );
  
  const [sharesCount, setSharesCount] = useState(
    Math.max(0, Number(ad.shares_count) || 0)
  );
  
  const [viewsCount, setViewsCount] = useState(
    Math.max(0, Number(ad.views_count) || 0)
  );
  
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [descriptionOverflows, setDescriptionOverflows] = useState(false);
  
  const descriptionRef = useRef<HTMLParagraphElement | null>(null);
  
  useEffect(() => {
    const element = descriptionRef.current;
    
    if (!element || !ad.description) {
      setDescriptionOverflows(false);
      return;
    }
    
    const checkOverflow = () => {
      setDescriptionOverflows(
        element.scrollHeight > element.clientHeight + 1
      );
    };
    
    checkOverflow();
    
    const observer = new ResizeObserver(checkOverflow);
    observer.observe(element);
    
    return () => observer.disconnect();
  }, [ad.description, descriptionExpanded]);

  const cardRef = useRef<HTMLDivElement | null>(null);

  const { ref: visibilityRef, isVisible } = useInView();
  
  const viewRecordedRef = useRef(false);
  const viewRequestRef = useRef(false);
  const viewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  
  const impressionSentRef = useRef(false);
  const impressionRequestRef = useRef(false);

  const advertiserName =
    ad.advertiser?.company_name ||
    ad.creator?.label ||
    "Advertiser";

  const media = ad.media?.[0];

  useEffect(() => {
    setLiked(Boolean(ad.is_liked));
    setLikes(Math.max(0, Number(ad.likes_count) || 0));
  
    setBookmarked(Boolean(ad.is_bookmarked));
  
    setCommentsCount(
      Math.max(0, Number(ad.comments_count) || 0)
    );
  
    setSharesCount(
      Math.max(0, Number(ad.shares_count) || 0)
    );
  
    setViewsCount(
      Math.max(0, Number(ad.views_count) || 0)
    );
  }, [
    campaignId,
    ad.is_liked,
    ad.likes_count,
    ad.is_bookmarked,
    ad.comments_count,
    ad.shares_count,
    ad.views_count,
  ]);
  
  const loadAdStats = useCallback(async () => {
    if (!campaignId || !currentUser) return;
  
    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/stats/`,
        { method: "GET" }
      );
  
      setLikes(Math.max(0, Number(result.likes_count) || 0));
      setCommentsCount(
        Math.max(0, Number(result.comments_count) || 0)
      );
      setSharesCount(
        Math.max(0, Number(result.shares_count) || 0)
      );
      setViewsCount(
        Math.max(0, Number(result.views_count) || 0)
      );
  
      setBookmarked(Boolean(result.is_bookmarked));
      setLiked(Boolean(result.is_liked));
    } catch (error) {
      console.error("Failed to load campaign ad stats", error);
    }
  }, [campaignId, currentUser]);
  
  useEffect(() => {
    void loadAdStats();
  }, [loadAdStats]);

  const recordAdView = useCallback(async () => {
    if (
      !campaignId ||
      !currentUser ||
      viewRecordedRef.current ||
      viewRequestRef.current
    ) {
      return;
    }
  
    viewRequestRef.current = true;
  
    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/view/`,
        {
          method: "POST",
          data: {
            watch_time: 0,
            completed: false,
            skipped: false,
          },
        }
      );
  
      viewRecordedRef.current = true;
  
      // The API returns whether this request created a new
      // viewing record. Only increase the displayed count when it did.
      if (result.is_new_view === true) {
        setViewsCount((count) => count + 1);
      }
    } catch (error) {
      console.error("Campaign ad view recording failed", error);
    } finally {
      viewRequestRef.current = false;
    }
  }, [campaignId, currentUser]);
  
  const recordImpression = useCallback(async () => {
    const tracking = ad.tracking;
  
    if (
      !campaignId ||
      !currentUser ||
      !tracking?.enabled ||
      !tracking.impression_url ||
      !tracking.impression_event_id ||
      impressionSentRef.current ||
      impressionRequestRef.current
    ) {
      return;
    }
  
    impressionRequestRef.current = true;
  
    try {
      const response = await apiRequest(
        tracking.impression_url.replace(/^\/api\//, "api/"),
        {
          method: "POST",
          data: {
            campaign_id: String(campaignId),
            event_id: tracking.impression_event_id,
            publisher: ad.publisher,
            placement,
          },
        }
      );
  
      if (response?.success === true) {
        impressionSentRef.current = true;
      } else {
        console.warn(
          "Superior Ads did not confirm the impression",
          response
        );
      }
    } catch (error) {
      console.error(
        "Superior Ads impression recording failed",
        error
      );
    } finally {
      impressionRequestRef.current = false;
    }
  }, [
    ad.tracking,
    ad.publisher,
    campaignId,
    currentUser,
    placement,
  ]);

  useEffect(() => {
    if (!isVisible || !currentUser || savedSnapshot) {
      return;
    }
  
    const impressionTimer = setTimeout(() => {
      void recordImpression();
    }, 1000);
  
    if (viewTimerRef.current) {
      clearTimeout(viewTimerRef.current);
    }
  
    viewTimerRef.current = setTimeout(() => {
      void recordAdView();
    }, 1000);
  
    return () => {
      clearTimeout(impressionTimer);
  
      if (viewTimerRef.current) {
        clearTimeout(viewTimerRef.current);
        viewTimerRef.current = null;
      }
    };
  }, [
    isVisible,
    currentUser,
    savedSnapshot,
    recordImpression,
    recordAdView,
  ]);

  const handleLike = async () => {
    if (!campaignId || busy) return;

    const previousLiked = liked;
    const previousLikes = likes;

    const nextLiked = !previousLiked;

    setLiked(nextLiked);
    setLikes(
      Math.max(0, previousLikes + (nextLiked ? 1 : -1))
    );

    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/like/`,
        { method: "POST" }
      );

      setLiked(!!result.liked);

      if (typeof result.likes_count === "number") {
        setLikes(result.likes_count);
      }
    } catch (error) {
      setLiked(previousLiked);
      setLikes(previousLikes);

      toast.error("Failed to update ad like");
      console.error("Campaign ad like failed", error);
    }
  };

  const handleBookmark = async () => {
    if (!campaignId || busy) return;
  
    const previous = bookmarked;
  
    setBookmarked(!previous);
  
    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/bookmark/`,
        {
          method: "POST",
          data: {
            snapshot: {
              ...ad,
              campaign_id: campaignId,
              publisher: ad.publisher || "tribe",
            },
          },
        }
      );
  
      setBookmarked(Boolean(result.bookmarked));
    } catch (error) {
      setBookmarked(previous);
  
      toast.error("Failed to update bookmark");
  
      console.error(
        "Campaign ad bookmark failed",
        error
      );
    }
  };

  const handleShare = async () => {
    if (!campaignId || busy) return;

    const shareUrl =
      ad.destination_url ||
      (typeof window !== "undefined"
        ? window.location.href
        : "");

    try {
      if (
        typeof navigator !== "undefined" &&
        navigator.share
      ) {
        await navigator.share({
          title: ad.name || advertiserName,
          text: ad.description || "",
          url: shareUrl,
        });
      } else if (
        typeof navigator !== "undefined" &&
        navigator.clipboard
      ) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Link copied");
      } else {
        toast.error("Sharing is not available on this device");
        return;
      }

      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/share/`,
        {
          method: "POST",
          data: {
            platform: "native",
          },
        }
      );

      if (typeof result.shares_count === "number") {
        setSharesCount(result.shares_count);
      } else {
        setSharesCount((count) => count + 1);
      }
    } catch (error: any) {
      if (error?.name === "AbortError") return;

      console.error("Campaign ad share failed", error);
      toast.error("Failed to record ad share");
    }
  };

  const handleView = async () => {
    if (!campaignId || busy) return;

    try {
      await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/view/`,
        {
          method: "POST",
          data: {
            watch_time: 0,
            completed: false,
            skipped: false,
          },
        }
      );

      setViewsCount((count) => count + 1);
    } catch (error) {
      console.error("Campaign ad view failed", error);
    }
  };

  const handleOpenDestination = () => {
    if (!campaignId || !ad.destination_url) {
      toast.error("Advertisement destination is unavailable");
      return;
    }
  
    const tracking = ad.tracking;
    const clickUrl = tracking?.click_url;
  
    if (!clickUrl || tracking?.enabled !== true) {
      toast.error("Advertisement tracking is unavailable");
      return;
    }
  
    try {
      const destinationUrl = new URL(ad.destination_url);
      const trackingUrl = new URL(
        clickUrl,
        window.location.origin
      );
  
      // Only allow secure HTTP destinations.
      if (
        !["https:", "http:"].includes(destinationUrl.protocol) ||
        !["https:", "http:"].includes(trackingUrl.protocol)
      ) {
        toast.error("Invalid advertising URL");
        return;
      }
  
      // Reject credentials embedded in URLs.
      if (
        destinationUrl.username ||
        destinationUrl.password ||
        trackingUrl.username ||
        trackingUrl.password
      ) {
        toast.error("Invalid advertising URL");
        return;
      }
  
      // The backend click endpoint should record the click
      // and redirect the visitor to the advertiser's destination.
      window.open(
        trackingUrl.toString(),
        "_blank",
        "noopener,noreferrer"
      );
    } catch (error) {
      console.error("Unable to open advertisement", {
        error,
        clickUrl,
        destinationUrl: ad.destination_url,
      });
  
      toast.error("Unable to open advertisement");
    }
  };

  if (
    !campaignId ||
    ad.publisher !== "tribe" ||
    (!savedSnapshot && ad.status !== "active")
  ) {
    return null;
  }

  return (
    <div
      id={`campaign-ad-${campaignId}`}
      ref={(node) => {
        cardRef.current = node;

        if (typeof visibilityRef === "function") {
          visibilityRef(node);
        } else if (visibilityRef) {
          (
            visibilityRef as React.MutableRefObject<HTMLDivElement | null>
          ).current = node;
        }
      }}
      data-campaign-id={campaignId}
      data-placement={placement}
      className="relative space-y-4 border-b-4 border-gray-600 bg-white p-4 shadow-sm dark:bg-gray-900"
    >
      {/* Advertiser header */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-600 font-bold text-white">
          {ad.advertiser?.profile_image_url ? (
            <img
              src={ad.advertiser.profile_image_url}
              alt={`${advertiserName} profile`}
              loading="lazy"
              className="h-full w-full rounded-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : (
            advertiserName.slice(0, 2).toUpperCase()
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-gray-900 dark:text-gray-100">
            {advertiserName}
          </p>

          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span>Sponsored</span>
            <span>·</span>
            <span>Advertisement</span>
          </div>
        </div>

        <div className="relative">
          <button
            type="button"
            aria-label="Advertisement options"
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-full p-2 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <MoreHorizontal className="h-5 w-5 text-gray-500" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-44 rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onRemove?.(campaignId);
                }}
                className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                Hide this ad
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Ad text */}
      {ad.name && (
        <h3 className="font-semibold text-gray-900 dark:text-gray-100">
          {ad.name}
        </h3>
      )}
  
      {ad.description && (
      
        <div>
          <p
            ref={descriptionRef}
            className={`whitespace-pre-line break-words text-sm text-gray-600 dark:text-gray-300 ${
              descriptionExpanded
                ? "max-h-none"
                : "line-clamp-3"
            }`}
          >
            {ad.description}
          </p>
          {(descriptionOverflows || descriptionExpanded) && (
            <button
              type="button"
              onClick={() =>
                setDescriptionExpanded((expanded) => !expanded)
              }
              className="mt-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              aria-expanded={descriptionExpanded}
            >
              {descriptionExpanded ? "Less" : "More"}
            </button>
          )}
      
        </div>
      )}

      {/* Creative */}

      {media && (
      
        <div className="overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800">
          {media.media_type === "image" ? (
            <button
              type="button"
              onClick={handleOpenDestination}
              aria-label={`Visit advertiser: ${ad.name || advertiserName}`}
              className="block w-full cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <img
                src={media.url || media.thumbnail_url || ""}
                alt={ad.name || "Sponsored content"}
                loading="lazy"
                className="max-h-[520px] w-full object-cover"
              />
            </button>
          ) : (
            <div className="relative">
              <video
                src={media.url}
                poster={media.thumbnail_url}
                controls
                playsInline
                preload="metadata"
                className="max-h-[520px] w-full bg-black"
              />    
              <button
                type="button"
                onClick={handleOpenDestination}
                aria-label={`Visit advertiser: ${ad.name || advertiserName}`}
                className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-2 text-xs font-semibold text-white hover:bg-black/80"
              >
                Visit advertiser
                <ExternalLink className="ml-1 inline h-3 w-3" />
              </button>
            </div>
          )}
      
        </div>
      )}

      {/* Destination CTA */}
      {ad.destination_url && (
        <button
          type="button"
          onClick={handleOpenDestination}
          className="flex w-full items-center justify-between gap-3 rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700"
        >
          <span className="truncate">Learn more</span>
          <ExternalLink className="h-4 w-4 flex-shrink-0" />
        </button>
      )}

      {/* Campaign interactions */}
      <div className="flex flex-wrap items-center gap-6 border-t border-gray-100 pt-3 dark:border-gray-800">
        <button
          type="button"
          onClick={handleLike}
          className={`flex items-center gap-1 text-xs font-medium ${
            liked ? "text-blue-600" : "text-gray-500"
          }`}
          aria-label={liked ? "Unlike advertisement" : "Like advertisement"}
        >
          <ThumbsUp className="mr-1 h-4 w-4" />
          {likes > 0 && formatCount(likes)}
        </button>

        <button
          type="button"
          onClick={() => setCommentsOpen(true)}
          className="flex items-center gap-1 text-xs font-medium text-gray-500"
          aria-label="View advertisement comments"
        >
          <MessageCircle className="mr-1 h-4 w-4" />
          {commentsCount > 0 && formatCount(commentsCount)}
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="flex items-center gap-1 text-xs font-medium text-gray-500"
          aria-label="Share advertisement"
        >
          <Share2 className="mr-1 h-4 w-4" />
          {sharesCount > 0 && formatCount(sharesCount)}
        </button>

        <button
          type="button"
          onClick={handleBookmark}
          className={`flex items-center gap-1 text-xs font-medium ${
            bookmarked ? "text-blue-600" : "text-gray-500"
          }`}
          aria-label={
            bookmarked
              ? "Remove advertisement bookmark"
              : "Bookmark advertisement"
          }
        >
          <Bookmark
            className={`mr-1 h-4 w-4 ${
              bookmarked ? "fill-current" : ""
            }`}
          />
        </button>

        <span className="flex items-center gap-1 text-xs text-gray-500">
          <ChartNoAxesColumn className="h-4 w-4" />
          {viewsCount > 0 && formatCount(viewsCount)}
        </span>
      </div>

      {commentsOpen && (
        <CampaignAdCommentsModal
          campaignId={campaignId}
          user={currentUser}
          onClose={() => setCommentsOpen(false)}
          onCommentsCountChange={setCommentsCount}
        />
      )}
    </div>
  );
}