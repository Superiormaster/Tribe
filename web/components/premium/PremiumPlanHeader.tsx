"use client";

import React from "react";

interface PremiumPlanHeaderProps {
  title?: string;
  subtitle?: string;

  showBackButton?: boolean;
  onBack?: () => void;

  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;

  className?: string;
}

export default function PremiumPlanHeader({
  title = "Tribe Premium",
  subtitle,
  showBackButton = false,
  onBack,
  actionLabel,
  onAction,
  actionDisabled = false,
  className = "",
}: PremiumPlanHeaderProps) {
  return (
    <header
      className={`
        w-full
        border-b border-gray-200
        bg-white
        px-4 py-4
        dark:border-gray-800
        dark:bg-gray-900
        ${className}
      `}
    >
      <div className="flex items-center gap-3">
        {showBackButton && (
          <button
            type="button"
            onClick={onBack}
            disabled={!onBack}
            aria-label="Go back"
            className="
              flex h-10 w-10 shrink-0 items-center justify-center
              rounded-full text-gray-700 transition
              hover:bg-gray-100
              focus:outline-none focus:ring-2 focus:ring-indigo-500
              disabled:cursor-not-allowed disabled:opacity-40
              dark:text-gray-200 dark:hover:bg-gray-800
            "
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path
                d="M15 18 9 12l6-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-gray-900 dark:text-white">
            {title}
          </h1>

          {subtitle ? (
            <p className="mt-1 text-sm leading-5 text-gray-600 dark:text-gray-400">
              {subtitle}
            </p>
          ) : null}
        </div>

        {actionLabel && onAction ? (
          <button
            type="button"
            onClick={onAction}
            disabled={actionDisabled}
            className="
              shrink-0 rounded-lg bg-indigo-600 px-4 py-2
              text-sm font-semibold text-white transition
              hover:bg-indigo-700
              focus:outline-none focus:ring-2 focus:ring-indigo-500
              focus:ring-offset-2
              disabled:cursor-not-allowed disabled:opacity-50
              dark:bg-indigo-500 dark:hover:bg-indigo-600
              dark:focus:ring-offset-gray-950
            "
          >
            {actionLabel}
          </button>
        ) : null}
      </div>
    </header>
  );
}