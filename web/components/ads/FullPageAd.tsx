"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  getPublicAds,
} from "@/lib/ads";

import type {
  Ad,
} from "@/lib/ads";

import AdRenderer from "./AdRenderer";

type FullPageAdProps = {
  isOpen?: boolean;
  onClose?: () => void;
};

export default function FullPageAd({
  isOpen = true,
  onClose,
}: FullPageAdProps) {
  const [ad, setAd] = useState<Ad | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let cancelled = false;

    async function loadAd() {
      try {
        setLoading(true);

        const response = await getPublicAds("full_page");

        if (cancelled) return;

        setAd(response.results[0] ?? null);
      } catch (error) {
        console.error(
          "Failed to load full-page advertisement:",
          error
        );

        if (!cancelled) {
          setAd(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAd();

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !ad) {
      return;
    }

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose?.();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, ad, onClose]);

  if (!isOpen || loading || !ad) {
    return null;
  }

  return (
    <div
      className="
        fixed inset-0 z-[100]
        flex items-center justify-center
        bg-black/90
        p-4
      "
      role="dialog"
      aria-modal="true"
      aria-label="Advertisement"
    >
      <div
        className="
          relative
          flex max-h-full w-full max-w-5xl
          flex-col items-center justify-center
          overflow-auto rounded-2xl
          border border-zinc-700
          bg-gray-900 p-4
          shadow-2xl
        "
      >
        <button
          type="button"
          onClick={() => onClose?.()}
          aria-label="Close advertisement"
          className="
            absolute right-3 top-3 z-10
            flex h-9 w-9 items-center justify-center
            rounded-full
            bg-zinc-800 text-xl text-white
            hover:bg-zinc-700
          "
        >
          &times;
        </button>

        <div className="mb-4 w-full pr-10 text-sm text-zinc-400">
          Advertisement
        </div>

        <div className="w-full">
          <AdRenderer ad={ad} />
        </div>
      </div>
    </div>
  );
}