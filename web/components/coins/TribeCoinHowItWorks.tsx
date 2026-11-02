"use client";

import {
  Coins,
  Gift,
  Info,
  ShieldCheck,
  Wallet,
} from "lucide-react";

interface TribeCoinHowItWorksProps {
  onLearnMore?: () => void;
}

const steps = [
  {
    icon: Coins,
    title: "Earn TRBC",
    description:
      "Create, participate and contribute meaningfully to Tribe. Eligible activity can contribute to your share of available rewards.",
  },
  {
    icon: Gift,
    title: "Reward pool",
    description:
      "TRBC rewards come from a defined reward pool. Your allocation depends on your qualifying contribution rather than a fixed coin amount per action.",
  },
  {
    icon: Wallet,
    title: "Use your coins",
    description:
      "TRBC can be used for eligible Tribe features such as boosts, gifts, premium features and challenges.",
  },
  {
    icon: ShieldCheck,
    title: "Withdraw when eligible",
    description:
      "Earned TRBC may become withdrawable when you meet Tribe's withdrawal, safety and verification requirements.",
  },
];

export default function TribeCoinHowItWorks({
  onLearnMore,
}: TribeCoinHowItWorksProps) {
  return (
    <section className="mt-5 overflow-hidden rounded-2xl border border-white/[0.07] bg-white dark:bg-[#111111]">
      <div className="border-b border-white/[0.06] px-4 py-4 sm:px-5">
        <div className="flex items-center gap-2">
          <Info
            size={17}
            className="text-indigo-400"
          />

          <h2 className="text-sm font-semibold text-gray-700 dark:text-white">
            How TRBC works
          </h2>
        </div>

        <p className="mt-1 text-[11px] leading-5 text-gray-600 dark:text-white/30">
          A simple overview of the Tribe Coin economy.
        </p>
      </div>

      <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
        {steps.map((step, index) => {
          const Icon = step.icon;

          return (
            <div
              key={step.title}
              className="relative rounded-xl border border-white/[0.06] bg-white/[0.015] p-4"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
                  <Icon size={18} />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold text-indigo-400">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <h3 className="text-xs font-semibold text-gray-700 dark:text-white/80">
                      {step.title}
                    </h3>
                  </div>

                  <p className="mt-2 text-[11px] leading-5 text-gray-600 dark:text-white/30">
                    {step.description}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mx-4 mb-4 rounded-xl border border-indigo-400/10 bg-indigo-500/[0.04] p-4 sm:mx-5 sm:mb-5">
        <div className="flex gap-3">
          <Info
            size={16}
            className="mt-0.5 shrink-0 text-indigo-400"
          />

          <div>
            <p className="text-[11px] font-semibold text-gray-700 dark:text-white/70">
              Earned and purchased TRBC are different
            </p>

            <p className="mt-1 text-[10px] leading-5 text-gray-600 dark:text-white/30">
              Earned TRBC can potentially qualify for
              withdrawal when you meet the applicable
              requirements. Purchased TRBC is intended
              for spending inside Tribe and is not
              withdrawable.
            </p>
          </div>
        </div>
      </div>

      {onLearnMore && (
        <div className="border-t border-white/[0.06] px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onLearnMore}
            className="text-[11px] font-medium text-indigo-400 transition hover:text-indigo-300"
          >
            Learn more about TRBC
          </button>
        </div>
      )}
    </section>
  );
}