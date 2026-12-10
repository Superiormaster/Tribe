"use client";

import {
  ArrowDownToLine,
  BarChart3,
  ChevronLeft,
  CircleHelp,
  Coins,
  Settings,
  Sparkles,
  Wallet,
} from "lucide-react";

interface MonetizationHeaderProps {
  title?: string;
  subtitle?: string;
  isMonetized?: boolean;

  availableBalance?: number;
  currency?: string;

  showBackButton?: boolean;
  showWallet?: boolean;
  showSettings?: boolean;
  showHelp?: boolean;

  onBack?: () => void;
  onWithdraw?: () => void;
  onWalletClick?: () => void;
  onAnalytics?: () => void;
  onSettings?: () => void;
  onCoins?: () => void;
  onHelp?: () => void;

  loading?: boolean;
  className?: string;
}

function formatBalance(
  amount: number,
  currency: string
) {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 8,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

export default function MonetizationHeader({
  title = "Monetization",
  subtitle = "Manage your earnings, rewards and creator revenue.",
  availableBalance = 0,
  currency = "NGN",
  showBackButton = false,
  showWallet = true,
  showSettings = true,
  showHelp = false,
  isMonetized = false,
  onBack,
  onWithdraw,
  onWalletClick,
  onSettings,
  onCoins,
  onAnalytics,
  onHelp,
  loading = false,
  className = "",
}: MonetizationHeaderProps) {
  return (
    <header
      className={[
        "relative overflow-hidden",
        "border-b border-gray-200 dark:border-white/[0.07]",
        "bg-gray-100 dark:bg-gray-900",
        className,
      ].join(" ")}
    >
      {/* Tribe ambient glow */}
      <div className="pointer-events-none absolute -right-24 -top-28 h-64 w-64 rounded-full bg-[#FFD84D]/[0.07] blur-3xl" />

      <div className="pointer-events-none absolute -left-20 bottom-[-100px] h-48 w-48 rounded-full bg-[#FFD84D]/[0.025] blur-3xl" />

      <div className="relative mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Left */}
          <div className="flex min-w-0 items-start gap-3">
            {showBackButton && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:border-gray-300 hover:bg-gray-50 hover:text-gray-800 dark:border-white/[0.07] dark:bg-white/[0.025] dark:text-white/45 dark:hover:border-white/[0.12] dark:hover:bg-white/[0.05] dark:hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-yellow-50 dark:bg-[#FFD84D]/10">
              <Coins className="h-5 w-5 text-yellow-600 dark:text-[#FFD84D]" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-gray-800 dark:text-white sm:text-2xl">
                  {title}
                </h1>

                <span className="inline-flex items-center gap-1 rounded-full border border-yellow-200 bg-yellow-50 px-2 py-1 text-[9px] font-semibold text-yellow-700 dark:border-[#FFD84D]/15 dark:bg-[#FFD84D]/[0.06] dark:text-[#FFD84D]">
                  <Sparkles className="h-3 w-3" />
                  Creator
                </span>
              </div>

              <p className="mt-1.5 max-w-xl text-xs leading-5 text-gray-500 dark:text-white/40 sm:text-sm">
                {subtitle}
              </p>
            </div>
          </div>

          {/* Right */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Wallet balance */}
            {showWallet && (
              <button
                type="button"
                onClick={onWalletClick}
                className={[
                  "group flex min-h-11 items-center gap-2.5 rounded-xl",
                  "border border-gray-200 bg-white",
                  "dark:border-white/[0.08] dark:bg-white/[0.025]",
                  "px-3",
                  "text-left transition",
                  onWalletClick
                    ? "hover:border-yellow-200 hover:bg-gray-50 dark:hover:border-[#FFD84D]/20 dark:hover:bg-white/[0.04]"
                    : "cursor-default",
                ].join(" ")}
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-yellow-50 dark:bg-[#FFD84D]/10">
                  <Wallet className="h-3.5 w-3.5 text-yellow-600 dark:text-[#FFD84D]" />
                </div>

                <div>
                  <p className="text-[9px] font-medium uppercase tracking-wide text-gray-400 dark:text-white/25">
                    Available
                  </p>

                  {loading ? (
                    <div className="mt-1 h-3 w-20 animate-pulse rounded bg-gray-200 dark:bg-white/[0.08]" />
                  ) : (
                    <p className="mt-0.5 text-xs font-semibold text-gray-800 dark:text-white">
                      {formatBalance(
                        availableBalance,
                        currency
                      )}
                    </p>
                  )}
                </div>
              </button>
            )}

            {/* Withdraw */}
            {onWithdraw && (
              <button
                type="button"
                onClick={onWithdraw}
                disabled={
                  loading ||
                  availableBalance <= 0
                }
                className={[
                  "flex h-11 items-center justify-center gap-2 rounded-xl px-4",
                  "text-xs font-semibold transition-all",
                  availableBalance > 0 &&
                  !loading
                    ? "bg-[#FFD84D] text-black hover:bg-[#FFE066] active:scale-[0.99]"
                    : "cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-white/[0.06] dark:text-white/25",
                ].join(" ")}
              >
                <ArrowDownToLine className="h-4 w-4" />
                <span className="hidden sm:inline">
                  Withdraw
                </span>
              </button>
            )}

            {/* Analytics */}
            <button
              type="button"
              onClick={onAnalytics}
              aria-label="View earnings analytics"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:border-gray-300 hover:bg-gray-50 hover:text-gray-800 dark:border-white/[0.08] dark:bg-white/[0.025] dark:text-white/40 dark:hover:border-white/[0.12] dark:hover:bg-white/[0.05] dark:hover:text-white"
            >
              <BarChart3 className="h-4 w-4" />
            </button>

            {/* Help */}
            {showHelp && (
              <button
                type="button"
                onClick={onHelp}
                aria-label="Monetization help"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:border-gray-300 hover:bg-gray-50 hover:text-gray-800 dark:border-white/[0.08] dark:bg-white/[0.025] dark:text-white/40 dark:hover:border-white/[0.12] dark:hover:bg-white/[0.05] dark:hover:text-white"
              >
                <CircleHelp className="h-4 w-4" />
              </button>
            )}

            {/* Settings */}
            {showSettings && isMonetized && (
              <button
                type="button"
                onClick={onSettings}
                aria-label="Monetization settings"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:border-gray-300 hover:bg-gray-50 hover:text-gray-800 dark:border-white/[0.08] dark:bg-white/[0.025] dark:text-white/40 dark:hover:border-white/[0.12] dark:hover:bg-white/[0.05] dark:hover:text-white"
              >
                <Settings className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onCoins}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:border-gray-300 hover:bg-gray-50 hover:text-gray-800 dark:border-white/[0.08] dark:bg-white/[0.025] dark:text-white/40 dark:hover:border-white/[0.12] dark:hover:bg-white/[0.05] dark:hover:text-white"
            >
              <Coins className="h-4 w-4 text-yellow-600 dark:text-[#FFD84D]" />
            </button>
          </div>
        </div>

        {/* Mobile quick status */}
        <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-0.5 lg:hidden">
          <button
            type="button"
            onClick={onCoins}
            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-yellow-50 px-2.5 py-1.5 dark:bg-white/[0.025]"
          >
            <Coins className="h-3 w-3 text-yellow-600 dark:text-[#FFD84D]" />

            <span className="text-[10px] text-gray-500 dark:text-white/40">
              Coin Economy
            </span>
          </button>

          <button
            type="button"
            onClick={onAnalytics}
            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-gray-100 px-2.5 py-1.5 dark:bg-white/[0.025]"
          >
            <BarChart3 className="h-3 w-3 text-gray-500 dark:text-white/35" />

            <span className="text-[10px] text-gray-500 dark:text-white/40">
              Analytics
            </span>
          </button>

          <div
            className={[
              "flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5",
              isMonetized
                ? "bg-yellow-50 dark:bg-[#FFD84D]/[0.06]"
                : "bg-gray-100 dark:bg-white/[0.025]",
            ].join(" ")}
          >
            <Coins
              className={[
                "h-3 w-3",
                isMonetized
                  ? "text-yellow-600 dark:text-[#FFD84D]"
                  : "text-gray-400 dark:text-white/30",
              ].join(" ")}
            />
          
            <span
              className={[
                "text-[10px] font-medium",
                isMonetized
                  ? "text-yellow-700 dark:text-[#FFD84D]/80"
                  : "text-gray-500 dark:text-white/40",
              ].join(" ")}
            >
              {isMonetized ? "Monetized" : "Not monetized"}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}