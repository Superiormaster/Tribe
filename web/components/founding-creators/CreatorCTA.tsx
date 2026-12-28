
import AppLink from "@/components/AppLink";
import {
ArrowRight,
Sparkles,
Users,
Star,
} from "lucide-react";

export default function CreatorCTA() {
return (
<section className="relative isolate overflow-hidden bg-[#080D19] px-6 py-24 text-white">
{/* Background effects */}
<div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
<div className="absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-purple-600/20 blur-[120px]" />
<div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-blue-600/15 blur-[120px]" />
</div>

  <div className="mx-auto max-w-5xl">
    <div className="relative overflow-hidden rounded-[2rem] border border-purple-400/20 bg-gradient-to-br from-purple-900/40 via-[#15152B] to-blue-900/30 px-7 py-16 text-center shadow-2xl sm:px-12 sm:py-20">
      {/* Decorative elements */}
      <div className="absolute left-8 top-8 text-purple-300/30">
        <Sparkles size={32} />
      </div>

      <div className="absolute bottom-8 right-8 text-blue-300/30">
        <Star size={32} />
      </div>

      <div className="relative mx-auto max-w-3xl">
        <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-2xl border border-purple-300/20 bg-purple-500/15 text-purple-300">
          <Users size={32} />
        </div>

        <span className="text-xs font-semibold uppercase tracking-[0.25em] text-purple-300">
          Your story belongs somewhere
        </span>

        <h2 className="mt-6 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
          The next chapter of Tribe
          <span className="mt-2 block text-purple-300">
            starts with its creators.
          </span>
        </h2>

        <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-gray-300 sm:text-lg">
          Bring your creativity, your ideas and your perspective.
          Explore Tribe, introduce yourself and take the first step
          towards becoming one of our Founding Creators.
        </p>

        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
          <AppLink
            href="/founding-creators/apply"
            className="inline-flex items-center justify-center gap-3 rounded-xl bg-purple-600 px-8 py-4 font-bold text-white shadow-lg shadow-purple-900/30 transition hover:-translate-y-1 hover:bg-purple-500"
          >
            Apply to Join Tribe
            <ArrowRight size={19} />
          </AppLink>

          <AppLink
            href="/"
            className="inline-flex items-center justify-center rounded-xl border border-white/20 px-8 py-4 font-semibold text-white transition hover:bg-white/10"
          >
            Back to Tribe
          </AppLink>
        </div>

        <p className="mt-7 text-xs leading-6 text-gray-500">
          Applying is subject to review and approval. Login or
          registration is required to submit an application.
        </p>
      </div>
    </div>
  </div>
</section>

);
}
