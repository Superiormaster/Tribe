"use client";

import { useState } from "react";

import type { AdLocation } from "@/lib/ads";

import AdSlot from "./AdSlot";

type StickyAdProps = {
  location: AdLocation;
  className?: string;
  dismissible?: boolean;
};

export default function StickyAd({
  location,
  className = "",
  dismissible = true,
}: StickyAdProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) {
    return null;
  }

  return (
    <div
      className={`
        fixed inset-x-0 bottom-0 z-40
        border-t border-zinc-700
        bg-gray-900/95
        p-2 shadow-lg
        backdrop-blur-sm
        ${className}
      `}
    >
      <div className="relative mx-auto w-full max-w-5xl">
        {dismissible && (
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Close advertisement"
            className="
              absolute right-1 top-1 z-50
              flex h-7 w-7 items-center justify-center
              rounded-full
              bg-zinc-800 text-sm text-white
              hover:bg-zinc-700
            "
          >
            &times;
          </button>
        )}

        <AdSlot
          location={location}
          limit={1}
          className="mx-auto max-w-4xl"
        />
      </div>
    </div>
  );
}