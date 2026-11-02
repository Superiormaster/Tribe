"use client";

import {
  BookOpen,
  Clock3,
  Gift,
  Coins,
  History,
  ShoppingBag,
} from "lucide-react";

interface TribeCoinQuickActionsProps {
  onEarn?: () => void;
  onBuy: () => void;
  onSpend?: () => void;
  onHistory?: () => void;
  onHowItWorks?: () => void;
  onRewards?: () => void;
}

type Action = {
  key: string;
  label: string;
  icon: React.ReactNode;
  onClick?: () => void;
};

export default function TribeCoinQuickActions({
  onEarn,
  onBuy,
  onSpend,
  onHistory,
  onHowItWorks,
  onRewards,
}: TribeCoinQuickActionsProps) {
  const actions: Action[] = [
    {
      key: "earn",
      label: "Earn TRBC",
      icon: <Gift size={18} />,
      onClick: onEarn,
    },
    {
      key: "buy",
      label: "Buy TRBC",
      icon: <Coins size={18} />,
      onClick: onBuy,
    },
    {
      key: "spend",
      label: "Spend TRBC",
      icon: <ShoppingBag size={18} />,
      onClick: onSpend,
    },
    {
      key: "history",
      label: "History",
      icon: <History size={18} />,
      onClick: onHistory,
    },
    {
      key: "rewards",
      label: "Rewards",
      icon: <Clock3 size={18} />,
      onClick: onRewards,
    },
    {
      key: "how-it-works",
      label: "How it works",
      icon: <BookOpen size={18} />,
      onClick: onHowItWorks,
    },
  ];

  return (
    <section className="mt-5">
      <div className="mb-3">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-white">
          Quick actions
        </h2>

        <p className="mt-1 text-xs text-gray-600 dark:text-white/35">
          Manage your Tribe Coins.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {actions.map((action) => (
          <button
            key={action.key}
            type="button"
            onClick={action.onClick}
            disabled={!action.onClick}
            className="group flex min-h-[92px] flex-col items-start justify-between rounded-xl border border-white/[0.07] bg-white dark:bg-[#111111] p-4 text-left transition hover:border-indigo-400/20 hover:bg-white/[0.025] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 transition group-hover:bg-indigo-500/15">
              {action.icon}
            </span>

            <span className="text-xs font-semibold text-gray-700 dark:text-white/70 dark:group-hover:text-white">
              {action.label}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}