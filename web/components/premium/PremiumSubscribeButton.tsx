"use client";

import React from "react";

interface PremiumSubscribeButtonProps {
  onClick?: () => void | Promise<void>;

  loading?: boolean;
  disabled?: boolean;

  hasPremium?: boolean;

  label?: string;
  subscribedLabel?: string;
  loadingLabel?: string;

  className?: string;
}

export default function PremiumSubscribeButton({
  onClick,
  loading = false,
  disabled = false,
  hasPremium = false,

  label = "Subscribe to Tribe Premium",
  subscribedLabel = "Premium Active",
  loadingLabel = "Processing...",

  className = "",
}: PremiumSubscribeButtonProps) {
  const isDisabled =
    disabled || loading || hasPremium;

  const handleClick = async () => {
    if (isDisabled || !onClick) {
      return;
    }

    await onClick();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isDisabled}
      aria-busy={loading}
      className={`
        w-full
        min-h-12
        rounded-xl
        px-5
        py-3
        flex
        items-center
        justify-center
        gap-2

        bg-indigo-600
        text-white

        dark:bg-indigo-500
        dark:text-white

        font-semibold
        text-sm

        transition-all
        duration-200

        hover:bg-indigo-700
        dark:hover:bg-indigo-600

        focus:outline-none
        focus:ring-2
        focus:ring-indigo-500
        focus:ring-offset-2
        dark:focus:ring-offset-gray-950

        disabled:cursor-not-allowed
        disabled:opacity-60

        ${className}
      `}
    >
      {loading ? (
        <>
          <span
            aria-hidden="true"
            className="
              h-4
              w-4
              rounded-full
              border-2
              border-white/30
              border-t-white
              animate-spin
            "
          />

          <span>{loadingLabel}</span>
        </>
      ) : hasPremium ? (
        <>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              d="M20 6 9 17l-5-5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <span>{subscribedLabel}</span>
        </>
      ) : (
        <span>{label}</span>
      )}
    </button>
  );
}