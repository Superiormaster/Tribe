"use client";

import React from "react";

interface PremiumPlanFeaturesProps {
  features?: string[] | null;
  title?: string;
  emptyMessage?: string;
  className?: string;
}

export default function PremiumPlanFeatures({
  features = [],
  title = "What's included",
  emptyMessage = "Plan features will be announced soon.",
  className = "",
}: PremiumPlanFeaturesProps) {
  const items = Array.isArray(features)
    ? features.filter(
        (feature): feature is string =>
          typeof feature === "string" && feature.trim().length > 0
      )
    : [];

  return (
    <section
      className={`
        rounded-2xl border border-gray-200 bg-white p-5
        dark:border-gray-800 dark:bg-gray-900
        ${className}
      `}
    >
      <h3 className="text-base font-bold text-gray-900 dark:text-white">
        {title}
      </h3>

      {items.length === 0 ? (
        <p className="mt-3 text-sm leading-6 text-gray-500 dark:text-gray-400">
          {emptyMessage}
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((feature, index) => (
            <li
              key={`${feature}-${index}`}
              className="flex items-start gap-3"
            >
              <span
                aria-hidden="true"
                className="
                  mt-0.5 flex h-5 w-5 shrink-0 items-center
                  justify-center rounded-full bg-indigo-100
                  text-indigo-700 dark:bg-indigo-900/50
                  dark:text-indigo-300
                "
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-3.5 w-3.5"
                >
                  <path
                    d="m4.5 10 3.5 3.5 7.5-7.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>

              <span className="text-sm leading-6 text-gray-700 dark:text-gray-300">
                {feature}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}