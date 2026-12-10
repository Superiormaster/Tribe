import { useEffect, useRef } from "react";
import { Image } from "expo-image";

interface MediaFile {
  thumbnail_url?: string;
  file_url?: string;
  content_type?: string;
  media_type?: string;
  type?: string;
}

interface UseImagePreloaderProps {
  posts: any[];
  reels: any[];
}

const completedPreloads = new Set<string>();

const inFlightPreloads = new Map<
  string,
  Promise<boolean>
>();

// Serialize native prefetch operations globally.
let prefetchQueue: Promise<void> = Promise.resolve();

function isImageUrl(url: string): boolean {
  const cleanUrl = url.split("?")[0].toLowerCase();

  return (
    /\.(jpg|jpeg|png|webp|gif|avif|heic)$/.test(cleanUrl) ||
    !/\.(mp4|mov|m4v|webm|mkv|avi)$/.test(cleanUrl)
  );
}

function preloadImage(url: string): Promise<boolean> {
  const normalizedUrl = url.trim();

  if (
    !normalizedUrl ||
    !/^https?:\/\//i.test(normalizedUrl) ||
    !isImageUrl(normalizedUrl)
  ) {
    return Promise.resolve(false);
  }

  if (completedPreloads.has(normalizedUrl)) {
    return Promise.resolve(true);
  }

  const existing = inFlightPreloads.get(normalizedUrl);

  if (existing) {
    return existing;
  }

  const request = prefetchQueue.then(async () => {
    try {
      const result = await Image.prefetch(
        normalizedUrl,
        "disk"
      );

      if (result) {
        completedPreloads.add(normalizedUrl);
      }

      return Boolean(result);
    } catch (error) {
      console.warn(
        "⚠️ [IMAGE PRELOADER] Prefetch failed:",
        normalizedUrl,
        error
      );

      return false;
    }
  });

  // Keep the queue alive even if a request fails.
  prefetchQueue = request.then(
    () => undefined,
    () => undefined
  );

  inFlightPreloads.set(normalizedUrl, request);

  void request.finally(() => {
    // Do not delete a newer request for the same URL.
    if (inFlightPreloads.get(normalizedUrl) === request) {
      inFlightPreloads.delete(normalizedUrl);
    }
  });

  return request;
}

export default function useImagePreloader({
  posts,
  reels,
}: UseImagePreloaderProps) {
  const preloaded = useRef<Set<string>>(new Set());

  // Reel thumbnails.
  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      const urls = Array.from(
        new Set(
          reels
            .slice(0, 3)
            .map(
              (reel) =>
                reel.media_files?.[0]?.thumbnail_url
            )
            .filter(
              (url): url is string =>
                typeof url === "string" &&
                url.length > 0
            )
        )
      );

      for (const url of urls) {
        if (cancelled) return;

        if (preloaded.current.has(url)) continue;

        const success = await preloadImage(url);

        if (cancelled) return;

        if (success) {
          preloaded.current.add(url);
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [reels]);

  // Post avatars and image thumbnails.
  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      const urls = new Set<string>();

      posts.slice(0, 10).forEach((post) => {
        const avatar = post.user?.avatar;

        if (avatar) {
          urls.add(avatar);
        }

        post.media_files?.forEach(
          (file: MediaFile) => {
            // Never use a video file URL as an image.
            const url =
              file.thumbnail_url ||
              (
                file.media_type !== "video" &&
                file.content_type !== "video" &&
                file.type !== "video"
                  ? file.file_url
                  : undefined
              );

            if (url && isImageUrl(url)) {
              urls.add(url);
            }
          }
        );
      });

      for (const url of urls) {
        if (cancelled) return;

        if (preloaded.current.has(url)) continue;

        const success = await preloadImage(url);

        if (cancelled) return;

        if (success) {
          preloaded.current.add(url);
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [posts]);

  return { preloaded };
}