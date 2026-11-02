"use client";

import { useEffect, useRef } from "react";

export interface AdMedia {
  media_type?: string;
  content_type?: string;
  url?: string;
  thumbnail_url?: string;
  name?: string;
}

export interface AdSize {
  width?: number;
  height?: number;
  ratio?: string;
}

export interface AdTracking {
  campaign_id?: string | number;
  publisher?: string;
  placement?: string;
  impression_event_id?: string;
  click_event_id?: string;
  impression_url?: string | null;
  click_url?: string | null;
  enabled?: boolean;
}

export interface SerializedAd {
  id?: number | string;
  campaign_id?: number | string;
  name?: string;
  description?: string;
  placement?: string;
  destination_url?: string;
  size?: AdSize;
  media?: AdMedia[];
  tracking?: AdTracking;
}

interface TribeAdCardProps {
  ad: SerializedAd;
  placement: "challenges" | "sports";
  label?: string;
  className?: string;
  minHeight?: number;
}

export default function TribeAdCard({
  ad,
  placement,
  label = "Advertisement",
  className = "",
  minHeight = 100,
}: TribeAdCardProps) {
  const adRef = useRef<HTMLDivElement | null>(null);
  const reportedRef = useRef(false);

  const tracking = ad.tracking;

  useEffect(() => {
    reportedRef.current = false;

    const element = adRef.current;

    if (
      !element ||
      !tracking?.impression_url ||
      !tracking.impression_event_id ||
      tracking.enabled === false
    ) {
      return;
    }

    let timer: number | null = null;
    let cancelled = false;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];

        if (
          entry.isIntersecting &&
          entry.intersectionRatio >= 0.5
        ) {
          if (
            timer !== null ||
            reportedRef.current
          ) {
            return;
          }

          timer = window.setTimeout(async () => {
            timer = null;

            if (
              cancelled ||
              reportedRef.current
            ) {
              return;
            }

            // Prevent duplicate attempts during this mount.
            reportedRef.current = true;

            try {
              const response = await fetch(
                tracking.impression_url!,
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({
                    campaign_id:
                      tracking.campaign_id ??
                      ad.campaign_id ??
                      ad.id,
                    event_id:
                      tracking.impression_event_id,
                    publisher:
                      tracking.publisher || "tribe",
                    placement:
                      tracking.placement || placement,
                  }),
                  keepalive: true,
                  cache: "no-store",
                }
              );

              if (!response.ok) {
                console.warn(
                  "Ad impression was not accepted:",
                  response.status
                );
              }
            } catch {
              // Tracking errors must not break the feed.
            }
          }, 1000);
        } else if (timer !== null) {
          window.clearTimeout(timer);
          timer = null;
        }
      },
      {
        threshold: [0, 0.5, 1],
      }
    );

    observer.observe(element);

    return () => {
      cancelled = true;
      observer.disconnect();

      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
  }, [
    ad.id,
    ad.campaign_id,
    placement,
    tracking?.impression_url,
    tracking?.impression_event_id,
    tracking?.publisher,
    tracking?.placement,
    tracking?.enabled,
  ]);

  const media = ad.media?.[0];

  const mediaUrl =
    media?.url ||
    media?.thumbnail_url ||
    null;

  const width =
    Number(ad.size?.width) > 0
      ? Number(ad.size?.width)
      : 1080;

  const height =
    Number(ad.size?.height) > 0
      ? Number(ad.size?.height)
      : 1350;

  const aspectRatio = `${width} / ${height}`;

  const clickUrl =
    tracking?.click_url ||
    ad.destination_url;

  const isVideo =
    media?.media_type === "video" ||
    media?.content_type?.startsWith("video/");

  return (
    <div
      ref={adRef}
      className={[
        "w-full overflow-hidden rounded-xl",
        "border border-gray-200 bg-white",
        "dark:border-gray-800 dark:bg-gray-900",
        className,
      ].join(" ")}
      aria-label={label}
      data-ad-placement={placement}
      data-campaign-id={ad.campaign_id ?? ad.id}
    >
      <div className="flex items-center justify-between px-3 py-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
          {label}
        </span>

        <span className="text-xs text-gray-500">
          Sponsored
        </span>
      </div>

      {clickUrl ? (
        <a
          href={clickUrl}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="block"
          aria-label={ad.name || "View advertiser"}
        >
          {renderMedia()}
        </a>
      ) : (
        renderMedia()
      )}

      {(ad.name || ad.description) && (
        <div className="space-y-1 p-3">
          {ad.name && (
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ad.name}
            </h3>
          )}

          {ad.description && (
            <p className="line-clamp-2 text-sm text-gray-600 dark:text-gray-300">
              {ad.description}
            </p>
          )}

          {clickUrl && (
            <span className="inline-block pt-1 text-sm font-semibold text-blue-600 dark:text-blue-400">
              Learn more
            </span>
          )}
        </div>
      )}
    </div>
  );

  function renderMedia() {
    if (mediaUrl && isVideo) {
      return (
        <div
          className="relative w-full overflow-hidden bg-gray-100 dark:bg-gray-800"
          style={{
            aspectRatio,
            minHeight,
          }}
        >
          <video
            src={mediaUrl}
            poster={media?.thumbnail_url}
            className="absolute inset-0 h-full w-full object-cover"
            muted
            playsInline
            loop
            autoPlay
            preload="metadata"
          />
        </div>
      );
    }

    if (mediaUrl) {
      return (
        <div
          className="relative w-full overflow-hidden bg-gray-100 dark:bg-gray-800"
          style={{
            aspectRatio,
            minHeight,
          }}
        >
          <img
            src={mediaUrl}
            alt={ad.name || "Sponsored advertisement"}
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
          />
        </div>
      );
    }

    return (
      <div
        className="flex w-full items-center justify-center bg-gray-100 px-4 text-center dark:bg-gray-800"
        style={{
          aspectRatio,
          minHeight,
        }}
      >
        <span className="text-sm text-gray-500">
          {ad.name || "Sponsored"}
        </span>
      </div>
    );
  }
}