"use client";

import React from "react";

interface PremiumLockedContentProps {
  title?: string;
  description?: string;
  buttonLabel?: string;
  onUnlock?: () => void;
  loading?: boolean;
}

export default function PremiumLockedContent({
  title = "Premium content",
  description = "This content is available to premium members who have purchased access or have an active subscription.",
  buttonLabel = "Unlock content",
  onUnlock,
  loading = false,
}: PremiumLockedContentProps) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="mx-auto flex max-w-lg flex-col items-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-7 w-7 text-indigo-600 dark:text-indigo-400"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <rect x="5" y="10" width="14" height="10" rx="2" />
            <path
              d="M8 10V7a4 4 0 0 1 8 0v3"
              strokeLinecap="round"
            />
            <path d="M12 14v2" strokeLinecap="round" />
          </svg>
        </div>

        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          {title}
        </h2>

        <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
          {description}
        </p>

        {onUnlock && (
          <button
            type="button"
            onClick={onUnlock}
            disabled={loading}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-gray-900"
          >
            {loading ? "Loading..." : buttonLabel}
          </button>
        )}
      </div>
    </section>
  );
}