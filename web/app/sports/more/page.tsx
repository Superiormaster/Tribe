"use client";

import AppLink from "@/components/AppLink";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";
import {
  ArrowLeft,
  ChevronRight,
  Goal,
  Newspaper,
  BarChart3,
  Medal,
  Users,
  CalendarDays,
  Trophy,
  Radio,
  Target,
} from "lucide-react";

const MORE_ITEMS = [
  {
    label: "Live Scores",
    description: "Follow matches currently in progress.",
    href: "/sports/live",
    icon: Radio,
  },
  {
    label: "Matches",
    description: "Browse fixtures, results and match details.",
    href: "/sports/matches",
    icon: CalendarDays,
  },
  {
    label: "Competitions",
    description: "Explore leagues, tournaments and competitions.",
    href: "/sports/competitions",
    icon: Trophy,
  },
  {
    label: "Teams",
    description: "Find teams and view their latest matches.",
    href: "/sports/teams",
    icon: Users,
  },
  {
    label: "Football Challenges",
    description: "Stake football challenges to earn TRBC.",
    href: "/challenges/football",
    icon: Target,
  },
  {
    label: "Sports News",
    description: "Read the latest sports stories and updates.",
    href: "/sports/news",
    icon: Newspaper,
  },
];

{/*

  {
    label: "Standings",
    description: "Check league tables and competition rankings.",
    href: "/sports/standings",
    icon: BarChart3,
  },
  {
    label: "Top Scorers",
    description: "See leading goalscorers across competitions.",
    href: "/sports/top-scorers",
    icon: Goal,
  },
  {
    label: "Players",
    description: "Explore player information and statistics.",
    href: "/sports/players",
    icon: Medal,
  },
*/}

export default function SportsMorePage() {
  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsMobileNav />

      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Back */}
        <AppLink
          href="/sports"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition-colors hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sports
        </AppLink>

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            More Sports
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Explore more sports features, statistics and information.
          </p>
        </div>

        <SportsAd />

        {/* Navigation grid */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {MORE_ITEMS.map((item) => {
            const Icon = item.icon;

            return (
              <AppLink
                key={item.href}
                href={item.href}
                className="group flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:border-indigo-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-800"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                    {item.label}
                  </h2>

                  <p className="mt-0.5 text-xs leading-5 text-gray-500 dark:text-gray-400">
                    {item.description}
                  </p>
                </div>

                <ChevronRight className="h-5 w-5 shrink-0 text-gray-400 transition-transform group-hover:translate-x-1 group-hover:text-indigo-600 dark:text-gray-500" />
              </AppLink>
            );
          })}
        </div>

        <div className="mt-8">
          <SportsAd />
        </div>
      </div>
    </main>
  );
}