"use client";

import {
  Share2,
  UserPlus,
  Coins,
} from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Invite your friends",
    description:
    "Share your referral code with friends and invite them to join Tribe.",
    icon: Share2,
  },
  {
    number: "02",
    title: "They join Tribe",
    description:
    "Your friends sign up using your referral code and appear in your referral history.",
    icon: UserPlus,
  },
  {
    number: "03",
    title: "Earn TRBC rewards",
    description:
    "Eligible referrals progress through the system, and rewards are recorded when credited.",
    icon: Coins,
  },
];

export default function ReferralHowItWorks() {
  return (
    <section
      id="referral-how-it-works"
      className="mt-8 scroll-mt-6"
    >
      <div className="mb-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-500">
          Getting started
        </p>
    
        <h2 className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
          How referrals work
        </h2>
    
        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
          Three simple steps to grow your Tribe.
        </p>
      </div>
    
      <div className="grid gap-3 sm:grid-cols-3">
        {steps.map((step) => {
          const Icon = step.icon;
    
          return (
            <div
              key={step.number}
              className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#111111]"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
                  <Icon size={20} />
                </div>
    
                <span className="text-sm font-semibold text-indigo-500/60">
                  {step.number}
                </span>
              </div>
    
              <h3 className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">
                {step.title}
              </h3>
    
              <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-white/45">
                {step.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  
  );
}