"use client";

import AppLink from "@/components/AppLink";

import type { PremiumCreator } from "@/lib/premium/types";

interface PremiumCreatorCardProps {
creator: PremiumCreator;
premiumCount?: number;
href?: string;
}

export default function PremiumCreatorCard({
creator,
premiumCount,
href,
}: PremiumCreatorCardProps) {
const creatorName =
creator.display_name ||
creator.username ||
"Creator";

const username = creator.username
? `@${creator.username}`
: null;

const content = (
<div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition hover:border-gray-300 hover:shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700">
{creator.avatar ? (
<img
src={creator.avatar}
alt={creatorName}
className="h-12 w-12 shrink-0 rounded-full object-cover"
/>
) : (
<div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-base font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-400">
{creatorName.charAt(0).toUpperCase()}
</div>
)}

  <div className="min-w-0 flex-1">
    <div className="flex items-center gap-2">
      <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-white">
        {creatorName}
      </h3>
    </div>

    {username ? (
      <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
        {username}
      </p>
    ) : null}

    {typeof premiumCount === "number" ? (
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
        {premiumCount}{" "}
        {premiumCount === 1
          ? "premium"
          : "premiums"}
      </p>
    ) : null}
  </div>

  {href ? (
    <span className="shrink-0 text-gray-400 dark:text-gray-500">
      →
    </span>
  ) : null}
</div>

);

if (!href) {
return content;
}

return (
<AppLink href={href} className="block">
{content}
</AppLink>
);
}