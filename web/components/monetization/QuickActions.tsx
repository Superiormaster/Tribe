"use client";

import {
  ArrowUpRight,
  BarChart3,
  Crown,
  Megaphone,
  Settings,
  Sparkles,
  Wallet,
  TrendingUp,
  History,
} from "lucide-react";
import AppLink from "@/components/AppLink";

import type { QuickAction } from "@/utils/monetization/constants/monetization";

interface QuickActionsProps {
  onAction?: (action: QuickAction) => void;
  disabled?: boolean;
  hasPremium?: boolean;
  isMonetized?: boolean;
}

interface ActionItem {
  key: QuickAction;
  label: string;
  description: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SUPERIOR_MASTER_URL =
  process.env.NEXT_PUBLIC_SUPERIOR_MASTER_URL;

const ACTIONS: ActionItem[] = [
  {
    key: "withdraw",
    label: "Withdraw",
    description: "Transfer your available earnings",
    icon: Wallet,
  },
  {
    key: "withdrawals",
    label: "Withdrawals",
    description: "View your withdrawals request",
    href: "/main/monetization/withdrawals",
    icon: History,
  },
  {
    key: "analytics",
    label: "Analytics",
    description: "View your creator performance",
    href: "/main/monetization/analytics",
    icon: BarChart3,
  },
  {
    key: "premium",
    label: "Create Premium",
    description: "Offer exclusive content",
    href: "/main/premium/creator/create",
    icon: Crown,
  },
  {
    key: "ads",
    label: "Manage Ads",
    description: "Create and manage your campaigns",
    href: `${SUPERIOR_MASTER_URL}/advertise/tribe`,
    icon: Megaphone,
  },
  {
    key: "boost",
    label: "Boost Content",
    description: "Reach more people on Tribe",
    href: "/main/monetization/boost",
    icon: Sparkles,
  },
  {
    key: "settings",
    label: "Creator Settings",
    description: "Manage monetization preferences",
    href: "/main/monetization/settings",
    icon: Settings,
  },
  {
    key: "progress",
    label: "Monetization Progress",
    description: "Track your creator level and eligibility",
    href: "/main/monetization/progress",
    icon: TrendingUp,
  },
];

export default function QuickActions({
  onAction,
  disabled = false,
  hasPremium = false,
  isMonetized = false,
}: QuickActionsProps) {
  const handleAction = (action: QuickAction) => {
    if (disabled) return;

    onAction?.(action);
  };

  const visibleActions = ACTIONS.filter((action) => {
    if (action.key === "premium" && !hasPremium) {
      return false;
    }

    if (action.key === "settings" && !isMonetized) {
      return false;
    }

    return true;
  });

  return (
    <section className="w-full">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-800 dark:text-white">
            Quick actions
          </h2>

          <p className="mt-1 text-sm text-gray-500 dark:text-white/40">
            Manage your Tribe monetization
          </p>
        </div>

        <ArrowUpRight className="h-4 w-4 text-gray-500 dark:text-white/30" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visibleActions.map((action) => {
          const Icon = action.icon;

          const content = (
            <div
              className={[
                "group relative flex min-h-[88px] items-center gap-4",
                "rounded-2xl border",
                "border-gray-200 bg-white",
                "dark:border-white/[0.08] dark:bg-[#121212]",
                "p-4",
                "transition-all duration-200",
                "hover:border-[#FFD84D]/30",
                "hover:bg-gray-50",
                "dark:hover:bg-[#1A1A1A]",
                "active:scale-[0.99]",
                disabled
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer",
              ].join(" ")}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-yellow-600/10 transition-colors group-hover:bg-yellow-600/15 dark:bg-[#FFD84D]/10 dark:group-hover:bg-[#FFD84D]/15">
                <Icon className="h-5 w-5 text-yellow-600 dark:text-[#FFD84D]" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-800 dark:text-white">
                  {action.label}
                </p>

                <p className="mt-1 line-clamp-1 text-xs text-gray-500 dark:text-white/40">
                  {action.description}
                </p>
              </div>

              <ArrowUpRight className="h-4 w-4 shrink-0 text-gray-400 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-yellow-600 dark:text-white/20 dark:group-hover:text-[#FFD84D]" />
            </div>
          );

          if (action.key === "withdraw") {
            return (
              <button
                key={action.key}
                type="button"
                disabled={disabled}
                onClick={() => handleAction(action.key)}
                className="w-full text-left"
              >
                {content}
              </button>
            );
          }

          if (action.href) {
            return (
              <AppLink
                key={action.key}
                href={action.href}
                onClick={() => handleAction(action.key)}
                aria-disabled={disabled}
                className={disabled ? "pointer-events-none" : undefined}
              >
                {content}
              </AppLink>
            );
          }

          return (
            <button
              key={action.key}
              type="button"
              disabled={disabled}
              onClick={() => handleAction(action.key)}
              className="w-full text-left"
            >
              {content}
            </button>
          );
        })}
      </div>
    </section>
  );
}