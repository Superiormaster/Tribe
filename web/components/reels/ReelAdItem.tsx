'use client';

import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Bookmark,
  ExternalLink,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Share2,
  Volume2,
  VolumeX,
  Eye,
} from 'lucide-react';

import toast from 'react-hot-toast';

import { apiRequest } from '@/utils/api';
import { formatCount } from '@/utils/formatCount';
import { UserContext } from '@/components/UserContext';

import CampaignAdCommentsModal from '@/components/advertising/CampaignAdCommentsModal';
import type { CampaignAd } from '@/components/advertising/FeedAdCard';

type ReelAdTracking = {
  enabled?: boolean;
  impression_url?: string;
  impression_event_id?: string;
  click_url?: string;
};

type ReelCampaignAd = CampaignAd & {
  tracking?: ReelAdTracking;
};

interface ReelAdItemProps {
  ad: ReelCampaignAd;
  index: number;

  onRemove?: (campaignId: number) => void;
  savedSnapshot?: boolean;

  muted?: boolean;
  onToggleMute?: () => void;
}

export default function ReelAdItem({
  ad,
  index,
  onRemove,
  savedSnapshot = false,
  muted = true,
  onToggleMute,
}: ReelAdItemProps) {
  const { user: currentUser } = useContext(UserContext)!;

  const campaignId = Number(ad.campaign_id);

  const media = ad.media?.[0];

  const isVideo = media?.media_type === 'video';

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const impressionSentRef = useRef(false);
  const impressionRequestRef = useRef(false);

  const viewSentRef = useRef(false);
  const viewRequestRef = useRef(false);

  const visibleTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const watchStartedAtRef = useRef<number | null>(null);
  const watchTimeRef = useRef(0);

  const [isVisible, setIsVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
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

  const [liked, setLiked] = useState(
    Boolean(ad.is_liked)
  );

  const [likes, setLikes] = useState(
    Number(ad.likes_count ?? 0)
  );

  const [bookmarked, setBookmarked] = useState(
    Boolean(ad.is_bookmarked)
  );

  const [commentsCount, setCommentsCount] = useState(
    Number(ad.comments_count ?? 0)
  );

  const [sharesCount, setSharesCount] = useState(
    Number(ad.shares_count ?? 0)
  );

  const [viewsCount, setViewsCount] = useState(
    Number(ad.views_count ?? 0)
  );

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const advertiserName =
    ad.advertiser?.company_name ||
    ad.creator?.label ||
    'Advertiser';

  /*
   * Keep the component's local state synchronized when
   * campaign data is refreshed by the parent.
   */
  useEffect(() => {
    setLiked(Boolean(ad.is_liked));
    setLikes(Number(ad.likes_count ?? 0));

    setBookmarked(Boolean(ad.is_bookmarked));

    setCommentsCount(Number(ad.comments_count ?? 0));
    setSharesCount(Number(ad.shares_count ?? 0));
    setViewsCount(Number(ad.views_count ?? 0));
  }, [
    campaignId,
    ad.is_liked,
    ad.likes_count,
    ad.is_bookmarked,
    ad.comments_count,
    ad.shares_count,
    ad.views_count,
  ]);
  
    /*
   * Fetch authoritative interaction statistics when the
   * campaign ad loads or the current user changes.
   */
  const loadAdStats = useCallback(async () => {
    if (!campaignId || !currentUser || savedSnapshot) return;

    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/stats/`,
        {
          method: 'GET',
        }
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
      console.error(
        'Failed to load reels advertisement statistics',
        error
      );
    }
  }, [campaignId, currentUser, savedSnapshot]);

  useEffect(() => {
    void loadAdStats();
  }, [loadAdStats]);

  /*
   * Observe the entire full-screen card.
   * Images can become active even though they have no video.
   */
  useEffect(() => {
    const element = containerRef.current;

    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting &&
          entry.intersectionRatio >= 0.8;

        setIsVisible(visible);
      },
      {
        threshold: [0, 0.5, 0.8, 0.95, 1],
      }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  /*
   * Start or pause campaign video as the user scrolls.
   */
  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    video.muted = muted;

    if (isVisible) {
      video.play().catch(() => {
        // Playback can be blocked by browser policies.
      });
    } else {
      video.pause();

      // Preserve playback position while the user scrolls away.
      watchStartedAtRef.current = null;
    }
  }, [isVisible, muted]);

  /*
   * Record a separate Superior Ads impression and Tribe
   * engagement view after the ad has remained visible.
   */
  const recordImpression = useCallback(async () => {
    const tracking = ad.tracking;

    if (
      savedSnapshot ||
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
        tracking.impression_url.replace(/^\/api\//, 'api/'),
        {
          method: 'POST',
          data: {
            campaign_id: String(campaignId),
            event_id: tracking.impression_event_id,
            publisher: ad.publisher,
            placement: 'reels',
          },
        }
      );

      if (response?.success === true) {
        impressionSentRef.current = true;
      }
    } catch (error) {
      console.error(
        'Reels advertisement impression failed',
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
    savedSnapshot,
  ]);

  const recordAdView = useCallback(async () => {
    if (
      !campaignId ||
      !currentUser ||
      viewSentRef.current ||
      viewRequestRef.current
    ) {
      return;
    }

    viewRequestRef.current = true;

    const video = videoRef.current;

    const watchTime = Math.max(
      0,
      Math.floor(watchTimeRef.current)
    );

    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/view/`,
        {
          method: 'POST',
          data: {
            watch_time: watchTime,
            completed: Boolean(
              video &&
              video.duration > 0 &&
              video.currentTime >= video.duration - 0.5
            ),
            skipped: watchTime < 3,
          },
        }
      );

      viewSentRef.current = true;

      if (result?.is_new_view === true) {
        setViewsCount((count) => count + 1);
      }
    } catch (error) {
      console.error(
        'Reels advertisement view recording failed',
        error
      );
    } finally {
      viewRequestRef.current = false;
    }
  }, [campaignId, currentUser]);

  useEffect(() => {
    if (!isVisible || !currentUser || savedSnapshot) {
      return;
    }
  
    visibleTimerRef.current = setTimeout(() => {
      void recordImpression();
      void recordAdView();
    }, 1000);
  
    return () => {
      if (visibleTimerRef.current) {
        clearTimeout(visibleTimerRef.current);
        visibleTimerRef.current = null;
      }
    };
  }, [
    isVisible,
    currentUser,
    savedSnapshot,
    recordImpression,
    recordAdView,
  ]);

  /*
   * Track video watch time separately from the advertising
   * impression. Scrolling away stops the watch-time timer.
   */
  useEffect(() => {
    if (!isVideo || !isVisible || !playing) {
      watchStartedAtRef.current = null;
      return;
    }

    watchStartedAtRef.current = Date.now();

    return () => {
      if (watchStartedAtRef.current !== null) {
        const elapsed =
          (Date.now() - watchStartedAtRef.current) / 1000;

        watchTimeRef.current += elapsed;
        watchStartedAtRef.current = null;
      }
    };
  }, [isVideo, isVisible, playing]);

  /*
   * Like campaign.
   */
  const handleLike = async () => {
    if (!campaignId || busy) return;

    const previousLiked = liked;
    const previousLikes = likes;

    const nextLiked = !previousLiked;

    setLiked(nextLiked);

    setLikes(
      Math.max(
        0,
        previousLikes + (nextLiked ? 1 : -1)
      )
    );

    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/like/`,
        {
          method: 'POST',
        }
      );

      setLiked(Boolean(result.liked));

      if (typeof result.likes_count === 'number') {
        setLikes(result.likes_count);
      }
    } catch (error) {
      setLiked(previousLiked);
      setLikes(previousLikes);

      toast.error('Failed to update ad like');

      console.error(
        'Reels advertisement like failed',
        error
      );
    }
  };

  /*
   * Bookmark campaign.
   */
  const handleBookmark = async () => {
    if (!campaignId || busy) return;
  
    const previous = bookmarked;
  
    setBookmarked(!previous);
  
    try {
      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/bookmark/`,
        {
          method: 'POST',
          data: previous
            ? {}
            : {
                snapshot: {
                  ...ad,
                  campaign_id: campaignId,
                  publisher: ad.publisher || 'tribe',
                  media: ad.media || [],
                },
              },
        }
      );
  
      setBookmarked(Boolean(result.bookmarked));
  
      if (result.bookmarked) {
        toast.success('Advertisement saved');
      } else {
        toast.success('Bookmark removed');
      }
    } catch (error) {
      setBookmarked(previous);
  
      toast.error('Failed to update bookmark');
  
      console.error(
        'Reels advertisement bookmark failed',
        error
      );
    }
  };

  /*
   * Share campaign.
   */
  const handleShare = async () => {
    if (!campaignId || busy) return;

    const shareUrl =
      ad.destination_url ||
      (typeof window !== 'undefined'
        ? window.location.href
        : '');

    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.share
      ) {
        await navigator.share({
          title: ad.name || advertiserName,
          text: ad.description || '',
          url: shareUrl,
        });
      } else if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard
      ) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Link copied');
      } else {
        toast.error('Sharing is unavailable on this device');
        return;
      }

      const result = await apiRequest(
        `api/advertising/campaign-ad-interactions/${campaignId}/share/`,
        {
          method: 'POST',
          data: {
            platform: 'native',
          },
        }
      );

      if (typeof result.shares_count === 'number') {
        setSharesCount(result.shares_count);
      } else {
        setSharesCount((count) => count + 1);
      }
    } catch (error: any) {
      if (error?.name === 'AbortError') return;

      console.error(
        'Reels advertisement share failed',
        error
      );

      toast.error('Failed to record ad share');
    }
  };

  /*
   * Open the existing campaign click-tracking endpoint.
   */
  const handleOpenDestination = () => {
    if (!campaignId) {
      toast.error('Advertisement is unavailable');
      return;
    }
  
    /*
     * Saved snapshots must remain viewable even if the original
     * campaign is no longer active or its tracking URL is gone.
     */
    if (savedSnapshot) {
      if (!ad.destination_url) {
        toast.error('Advertisement destination is unavailable');
        return;
      }
  
      try {
        const destination = new URL(ad.destination_url);
  
        if (
          !['https:', 'http:'].includes(destination.protocol) ||
          destination.username ||
          destination.password
        ) {
          toast.error('Invalid advertising destination');
          return;
        }
  
        window.open(
          destination.toString(),
          '_blank',
          'noopener,noreferrer'
        );
      } catch (error) {
        console.error(
          'Invalid saved advertisement destination',
          error
        );
  
        toast.error('Unable to open advertisement');
      }
  
      return;
    }
  
    // Live ads must continue to use Superior Ads click tracking.
    const tracking = ad.tracking;
    const clickUrl = tracking?.click_url;
  
    if (!clickUrl || tracking?.enabled !== true) {
      toast.error('Advertisement tracking is unavailable');
      return;
    }
  
    try {
      const trackingDestination = new URL(
        clickUrl,
        window.location.origin
      );
  
      if (
        trackingDestination.origin !== window.location.origin ||
        trackingDestination.username ||
        trackingDestination.password
      ) {
        toast.error('Invalid advertising tracking URL');
        return;
      }
  
      window.open(
        trackingDestination.toString(),
        '_blank',
        'noopener,noreferrer'
      );
    } catch (error) {
      console.error(
        'Invalid Reel ad click-tracking URL',
        error
      );
  
      toast.error('Unable to open advertisement');
    }
  };

  /*
   * Video progress.
   */
  const handleTimeUpdate = () => {
    const video = videoRef.current;

    if (!video || !video.duration) return;

    setProgress(
      (video.currentTime / video.duration) * 100
    );
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;

    if (!video) return;

    setVideoDuration(video.duration || 0);
  };

  const handleVideoEnded = () => {
    setPlaying(false);

    /*
     * Do not count a completed replay as a new impression.
     * The backend's view endpoint remains authoritative.
     */
  };

  /*
   * Reject invalid or non-active campaign payloads.
   */
  if (
    !campaignId ||
    ad.publisher !== 'tribe' ||
    (!savedSnapshot && ad.status !== 'active') ||
    !media ||
    !(media.url || media.thumbnail_url)
  ) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      id={`reel-ad-${campaignId}-${index}`}
      data-campaign-id={campaignId}
      data-placement="reels"
      className="
        relative
        h-dvh
        w-full
        snap-start
        snap-always
        overflow-hidden
        bg-black
        text-white
        flex-shrink-0
      "
    >
      {/* Background creative */}

      {isVideo && media.url ? (
        <video
          ref={videoRef}
          src={media.url}
          poster={media.thumbnail_url}
          className="absolute inset-0 h-full w-full object-cover"
          playsInline
          loop
          muted={muted}
          preload={isVisible ? 'auto' : 'metadata'}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={handleVideoEnded}
          onClick={() => {
            const video = videoRef.current;

            if (!video) return;

            if (video.paused) {
              video.play().catch(() => {});
            } else {
              video.pause();
            }
          }}
        />
      ) : (
        <img
          src={media.url || media.thumbnail_url || ''}
          alt={ad.name || 'Sponsored advertisement'}
          className="absolute inset-0 h-full w-full object-contain"
          loading={index < 2 ? 'eager' : 'lazy'}
        />
      )}

      {/* Readability gradient */}

      <div className="
        pointer-events-none
        absolute inset-0
        bg-gradient-to-t
        from-black/90
        via-black/15
        to-black/35
      " />

      {/* Top advertiser information */}

      <div className="
        absolute left-4 right-4 top-5 z-20
        flex items-center gap-3
      ">
        <div className="
          flex h-11 w-11 flex-shrink-0
          items-center justify-center
          overflow-hidden rounded-full bg-indigo-600
          text-sm font-bold text-white
          ring-2 ring-white/30
        ">
          {ad.advertiser?.profile_image_url ? (
            <img
              src={ad.advertiser.profile_image_url}
              alt={`${advertiserName} profile`}
              loading="lazy"
              className="h-full w-full rounded-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            advertiserName.slice(0, 2).toUpperCase()
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">
            {advertiserName}
          </p>

          <p className="text-xs text-white/75">
            Sponsored · Advertisement
          </p>
        </div>
      </div>

      {/* Right-side gradient */}
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-black/40 via-black/10 to-transparent" />
      
      {/* Right-side campaign actions */}
      <div className="absolute bottom-6 right-3 z-20 flex flex-col items-center gap-4 text-white">
    
        {/* Like */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void handleLike();
          }}
          className={`flex flex-col items-center gap-1 font-medium ${
            liked ? "text-red-500" : ""
          }`}
          aria-label={liked ? "Unlike advertisement" : "Like advertisement"}
        >
          <div
            className="rounded-full bg-black/25 p-2 backdrop-blur-sm"
            style={{
              filter: "drop-shadow(0 2px 6px rgba(0,0,0,.8))",
            }}
          >
            <Heart
              className={`h-7 w-7 ${
                liked ? "fill-red-500 text-red-500" : "text-white"
              }`}
            />
          </div>
    
          {likes > 0 && (
            <span className="text-xs">
              {formatCount(likes)}
            </span>
          )}
        </button>
    
        {/* Comments */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setCommentsOpen(true);
          }}
          className="flex flex-col items-center gap-1"
          aria-label="View advertisement comments"
        >
          <div
            className="rounded-full bg-black/25 p-2 backdrop-blur-sm"
            style={{
              filter: "drop-shadow(0 2px 6px rgba(0,0,0,.8))",
            }}
          >
            <MessageCircle className="h-7 w-7" />
          </div>
    
          {commentsCount > 0 && (
            <span className="text-xs">
              {formatCount(commentsCount)}
            </span>
          )}
        </button>
    
        {/* Views */}
        <div className="flex flex-col items-center gap-1">
          <div
            className="rounded-full bg-black/25 p-2 backdrop-blur-sm"
            style={{
              filter: "drop-shadow(0 2px 6px rgba(0,0,0,.8))",
            }}
          >
            <Eye className="h-7 w-7" />
          </div>
    
          {viewsCount > 0 && (
            <span className="text-xs">
              {formatCount(viewsCount)}
            </span>
          )}
        </div>
    
        {/* Share */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void handleShare();
          }}
          className="flex flex-col items-center gap-1"
          aria-label="Share advertisement"
        >
          <div
            className="rounded-full bg-black/25 p-2 backdrop-blur-sm"
            style={{
              filter: "drop-shadow(0 2px 6px rgba(0,0,0,.8))",
            }}
          >
            <Share2 className="h-7 w-7" />
          </div>
    
          {sharesCount > 0 && (
            <span className="text-xs">
              {formatCount(sharesCount)}
            </span>
          )}
        </button>
    
        {/* Bookmark */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void handleBookmark();
          }}
          className="flex flex-col items-center gap-1 font-medium"
          aria-label={bookmarked ? "Remove bookmark" : "Bookmark advertisement"}
        >
          <div
            className="rounded-full bg-black/25 p-2 backdrop-blur-sm"
            style={{
              filter: "drop-shadow(0 2px 6px rgba(0,0,0,.8))",
            }}
          >
            <Bookmark
              className={`h-7 w-7 ${
                bookmarked
                  ? "fill-blue-600 text-blue-600"
                  : "text-white"
              }`}
            />
          </div>
        </button>
    
        {/* Mute */}
        {isVideo && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute?.();
            }}
            className="rounded-full bg-black/25 p-2 backdrop-blur-sm"
            style={{
              filter: "drop-shadow(0 2px 6px rgba(0,0,0,.8))",
            }}
            aria-label={muted ? "Unmute video" : "Mute video"}
          >
            {muted ? (
              <VolumeX className="h-6 w-6" />
            ) : (
              <Volume2 className="h-6 w-6" />
            )}
          </button>
        )}
    
        {/* Advertisement menu */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((open) => !open);
          }}
          className="rounded-full bg-black/25 p-2 backdrop-blur-sm"
          style={{
            filter: "drop-shadow(0 2px 6px rgba(0,0,0,.8))",
          }}
          aria-label="Advertisement options"
        >
          <MoreHorizontal className="h-5 w-5" />
        </button>
    
        {menuOpen && (
          <div className="absolute bottom-0 right-12 z-50 w-44 overflow-hidden rounded-xl bg-white py-1 text-gray-900 shadow-xl">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onRemove?.(campaignId);
              }}
              className="w-full px-4 py-3 text-left text-sm hover:bg-gray-100"
            >
              {savedSnapshot ? "Remove bookmark" : "Hide this ad"}
            </button>
          </div>
        )}
      </div>

      {/* Bottom advertiser copy and call to action */}

      <div
        className={`
          absolute bottom-8 left-4 right-16 z-20
          flex flex-col gap-3
          ${descriptionExpanded ? "max-h-[48dvh]" : ""}
        `}
      >
        {ad.name && (
          <h2 className="shrink-0 text-lg font-bold leading-snug">
            {ad.name}
          </h2>
        )}
  
        {ad.description && (
          <div
            className={`min-h-0 ${
              descriptionExpanded ? "flex flex-col" : ""
            }`}
          >
            <p
              ref={descriptionRef}
              className={`whitespace-pre-line break-words text-sm leading-relaxed text-white/90 ${
                descriptionExpanded
                  ? "max-h-[34dvh] overflow-y-auto overscroll-contain pr-2"
                  : "line-clamp-3"
              }`}
              style={
                descriptionExpanded
                ? { scrollbarWidth: "thin" }
                : undefined
              }
            >
              {ad.description}
            </p>
          
            {(descriptionOverflows || descriptionExpanded) && (
              <button
                type="button"
                onClick={() =>
                  setDescriptionExpanded((expanded) => !expanded)
                }
                className="mt-1 w-fit shrink-0 text-sm font-bold text-white underline underline-offset-2"
                aria-expanded={descriptionExpanded}
              >
                {descriptionExpanded ? "Less" : "More"}
              </button>
            )}
          </div>
        )}
  
        {ad.destination_url && (
          <button
            type="button"
            onClick={handleOpenDestination}
            className="
              flex w-full max-w-sm shrink-0 items-center
              justify-between gap-3 rounded-xl
              bg-indigo-600 px-4 py-3
              text-sm font-semibold text-white
              shadow-lg transition hover:bg-indigo-700
            "
          >
          <span className="truncate">Learn more</span>
          <ExternalLink className="h-4 w-4 flex-shrink-0" />
          </button>
        )}
      
        <div className="flex shrink-0 items-center gap-2 text-xs text-white/75">
          {videoDuration > 0 && (
            <>
              <span>·</span>
              <span>{Math.floor(videoDuration)}s video</span>
            </>
          )}
      
        </div>
      </div>

      {/* Video progress */}

      {isVideo && (
        <div className="
          absolute bottom-0 left-0 z-30
          h-1 w-full bg-white/25
        ">
          <div
            className="
              h-full bg-white
              transition-[width] duration-100
            "
            style={{
              width: `${Math.min(100, Math.max(0, progress))}%`,
            }}
          />
        </div>
      )}

      {/* Existing campaign comments backend */}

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