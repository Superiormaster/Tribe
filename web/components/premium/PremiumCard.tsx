"use client";

import React from "react";
import AppLink from "@/components/AppLink";
import PremiumPrice from "@/components/premium/PremiumPrice";
import type { CreatorPremium } from "@/lib/premium/types";

interface PremiumCardProps {
  premium: CreatorPremium;
  href?: string;
  hasAccess?: boolean;
  onPress?: () => void;
}

const premiumTypeLabels: Record<string, string> = {
  single: "Single",
  collection: "Collection",
  course: "Course",
  program: "Program",
};

function getTypeLabel(type: string) {
  return premiumTypeLabels[type] ?? type;
}

export default function PremiumCard({
  premium,
  href,
  hasAccess = false,
  onPress,
}: PremiumCardProps) {
  const destination = href ?? `/main/premium/${premium.id}`;

  const content = (
    <article className="group overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
      <div className="relative aspect-[16/9] overflow-hidden bg-gray-100 dark:bg-gray-800">
        {premium.cover_image ? (
          <img
            src={premium.cover_image}
            alt={premium.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gray-100 dark:bg-gray-800">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Premium content
            </span>
          </div>
        )}

        <div className="absolute left-3 top-3 rounded-full bg-gray-950/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
          {getTypeLabel(premium.premium_type)}
        </div>

        {hasAccess && (
          <div className="absolute right-3 top-3 rounded-full bg-green-600 px-3 py-1 text-xs font-semibold text-white">
            You have access
          </div>
        )}
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="line-clamp-2 text-lg font-bold text-gray-900 dark:text-white">
            {premium.title}
          </h2>

          <div className="shrink-0">
            <PremiumPrice
              price={premium.price}
              currency={premium.currency}
            />
          </div>
        </div>

        {premium.description && (
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-gray-600 dark:text-gray-400">
            {premium.description}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            {premium.creator_username && (
              <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                @{premium.creator_username}
              </p>
            )}
          </div>

          <span className="shrink-0 text-sm font-semibold text-indigo-600 dark:text-indigo-400">
            {hasAccess ? "View" : "Buy"}
          </span>
        </div>
      </div>
    </article>
  );

  if (onPress) {
    return (
      <button
        type="button"
        onClick={onPress}
        className="block w-full text-left"
      >
        {content}
      </button>
    );
  }

  return (
    <AppLink
      href={destination}
      className="block rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-gray-950"
    >
      {content}
    </AppLink>
  );
}