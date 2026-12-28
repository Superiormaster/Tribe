import {
Compass,
UserRound,
FileText,
ClipboardCheck,
BadgeCheck,
ArrowDown,
ArrowRight,
} from "lucide-react";

const steps = [
{
number: "01",
icon: Compass,
title: "Discover Tribe",
description:
"Explore the Founding Creators introduction, discover Tribe's features and learn what the programme is about.",
label: "Explore freely",
},
{
number: "02",
icon: UserRound,
title: "Create an account or log in",
description:
"When you're ready to apply, access Tribe using your existing account or register for a new one.",
label: "Authentication required",
},
{
number: "03",
icon: FileText,
title: "Submit your application",
description:
"Tell us about yourself, your content, your creator category and the social platforms where people can find your work.",
label: "Application",
},
{
number: "04",
icon: ClipboardCheck,
title: "Application review",
description:
"Our team reviews applications and considers each creator's content, interests and suitability for the programme.",
label: "Under review",
},
{
number: "05",
icon: BadgeCheck,
title: "Receive your decision",
description:
"If approved, you'll receive your Founding Creator membership information and instructions for your next steps.",
label: "Membership decision",
},
];

export default function HowItWorks() {
return (
<section className="bg-[#0B1120] px-6 py-24 text-white">
<div className="mx-auto max-w-7xl">
<div className="mx-auto mb-16 max-w-3xl text-center">
<span className="inline-block rounded-full border border-green-400/20 bg-green-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-green-300">
The application journey
</span>

      <h2 className="mt-6 text-3xl font-extrabold sm:text-4xl lg:text-5xl">
        Getting started is
        <span className="block text-purple-400">straightforward.</span>
      </h2>

      <p className="mt-6 text-base leading-8 text-gray-400 sm:text-lg">
        You can explore the programme without signing in. When you're
        ready to apply, we'll guide you through the process.
      </p>
    </div>

    <div className="relative">
      {/* Desktop connecting line */}
      <div className="absolute left-[10%] right-[10%] top-8 hidden h-px bg-gradient-to-r from-purple-500/10 via-purple-400/50 to-blue-500/10 lg:block" />

      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5">
        {steps.map((step, index) => {
          const Icon = step.icon;

          return (
            <article key={step.number} className="relative">
              <div className="relative z-10 mb-7 flex items-center gap-4 lg:justify-center">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-purple-400/30 bg-[#15152B] text-purple-300 shadow-lg shadow-purple-900/20">
                  <Icon size={28} />
                </div>

                <span className="text-2xl font-extrabold text-gray-600 lg:hidden">
                  {step.number}
                </span>

                {index < steps.length - 1 && (
                  <ArrowDown
                    className="ml-auto text-gray-700 lg:hidden"
                    size={20}
                  />
                )}
              </div>

              <div className="lg:text-center">
                <span className="hidden text-xs font-bold tracking-widest text-purple-400 lg:block">
                  STEP {step.number}
                </span>

                <h3 className="mt-2 text-xl font-bold">
                  {step.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-400">
                  {step.description}
                </p>

                <span className="mt-5 inline-flex rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-gray-400">
                  {step.label}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </div>

    <div className="mt-16 rounded-2xl border border-white/10 bg-white/[0.035] p-7 sm:p-9">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-xl font-bold">
            Ready to introduce yourself?
          </h3>

          <p className="mt-2 text-sm leading-7 text-gray-400">
            Start your application when you're ready. You'll be asked to
            sign in or register before proceeding.
          </p>
        </div>

        <a
          href="/founding-creators/apply"
          className="inline-flex shrink-0 items-center gap-3 rounded-xl bg-purple-600 px-6 py-3.5 font-semibold text-white transition hover:bg-purple-500"
        >
          Start application
          <ArrowRight size={18} />
        </a>
      </div>
    </div>
  </div>
</section>

);
}
