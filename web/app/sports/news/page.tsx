"use client";

import AppLink from "@/components/AppLink";
import {
ArrowRight,
ChevronRight,
Newspaper,
} from "lucide-react";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";

import SportsNewsList from "@/components/sports/SportsNewsList";
import JoinTribeCTA from "@/components/sports/JoinTribeCTA";
import { useSportsNews } from "@/hooks/sports/useSportsNews";

export default function SportsNewsPage() {
  const {
    news,
    loading: newsLoading,
    error: newsError,
    refetch: refetchNews,
  } = useSportsNews();

return (
<div className="min-h-screen bg-gray-50 dark:bg-gray-950">
<SportsHeader
title="Sports News"
subtitle="The latest sports stories, updates and headlines"
/>

  <SportsMobileNav />

  <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
    <div className="flex gap-8">
      {/* Desktop sidebar */}
      <SportsSidebar />

      {/* Main content */}
      <section className="min-w-0 flex-1">
        {/* Page heading */}
        <section className="mb-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400">
              <Newspaper className="h-5 w-5" />
            </span>

            <div>
              <h1 className="text-xl font-extrabold text-gray-900 dark:text-white sm:text-2xl">
                Latest Sports News
              </h1>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Stay updated with the latest sports stories
                and developments.
              </p>
            </div>
          </div>
        </section>

        {newsError && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">
            {newsError}
          </div>
        )}

        {/* Top ad */}
        <div className="mb-6">
          <SportsAd />
        </div>

        {/* News */}
        <section>
          <SectionHeader
            title="Latest Stories"
            icon={<Newspaper className="h-4 w-4" />}
          />

          <SportsNewsList
            news={news}
            loading={newsLoading}
            limit={0}
            showViewAll={false}
          />
        </section>

        {/* Middle ad */}
        <div className="my-8">
          <SportsAd />
        </div>

        {/* CTA + ad */}
        <div className="grid gap-8 xl:grid-cols-[1fr_320px]">
          <section>
            <JoinTribeCTA />
          </section>

          <aside>
            <SportsAd />
          </aside>
        </div>

        {/* Bottom CTA */}
        <div className="mt-8">
          <JoinTribeCTA />
        </div>
      </section>
    </div>
  </main>
</div>

);
}

function SectionHeader({
title,
icon,
}: {
title: string;
icon?: React.ReactNode;
}) {
return (
<div className="mb-4 flex items-center justify-between">
<div className="flex items-center gap-2">
{icon && (
<span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400">
{icon}
</span>
)}

    <h2 className="text-base font-extrabold text-gray-900 dark:text-white">
      {title}
    </h2>
  </div>
</div>

);
}