"use client";

import {
  CircleDollarSign,
  Gift,
  Info,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const INFO_ITEMS = [
  {
    icon: Gift,
    title: "Use TRBC across Tribe",
    description:
      "Purchased TRBC can be used for eligible features such as gifts, boosts and other Tribe experiences.",
  },
  {
    icon: ShieldCheck,
    title: "Purchased and reward TRBC are separate",
    description:
      "Purchased TRBC and Reward TRBC are tracked separately in your Tribe wallet.",
  },
  {
    icon: CircleDollarSign,
    title: "Purchased TRBC is not withdrawable",
    description:
      "TRBC purchased through the payment system cannot be withdrawn as cash.",
  },
  {
    icon: Sparkles,
    title: "Reference value",
    description:
      "Displayed reference values help explain package pricing. They are not a guaranteed cash redemption value.",
  },
];

export default function TribeCoinPurchaseInfo() {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/[0.07] dark:bg-[#111111] sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:bg-indigo-400/10 dark:text-indigo-400">
          <Info size={19} />
        </div>

        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            About Tribe Coins
          </h2>

          <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
            A few things to know before purchasing TRBC.
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {INFO_ITEMS.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="flex gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3.5 dark:border-white/[0.04] dark:bg-white/[0.025]"
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-gray-500 dark:bg-white/[0.05] dark:text-white/50">
                <Icon size={15} />
              </div>

              <div>
                <h3 className="text-xs font-semibold text-gray-800 dark:text-white/80">
                  {item.title}
                </h3>

                <p className="mt-1 text-[11px] leading-5 text-gray-500 dark:text-white/35">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}