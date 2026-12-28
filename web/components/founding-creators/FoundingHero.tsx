import AppLink from "@/components/AppLink";
import {
  ArrowRight,
  Sparkles,
  Users,
  Video,
} from "lucide-react";

export default function FoundingHero() {
  return (
    <section className="relative isolate overflow-hidden bg-[#080D19] text-white">
      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-purple-600/20 blur-[120px]" />
        <div className="absolute -right-32 top-20 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]" />

        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)",
            backgroundSize: "45px 45px",
          }}
        />
      </div>

      <div className="mx-auto grid min-h-[680px] max-w-7xl items-center gap-14 px-6 py-24 lg:grid-cols-2 lg:px-10">
        {/* Text content */}
        <div className="max-w-2xl">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-4 py-2 text-sm font-medium text-purple-200">
            <Sparkles size={16} />
            An initiative by Superior Master Int’l
          </div>

          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.25em] text-purple-300">
            Tribe Founding Creators
          </p>

          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Be part of the
            <span className="block bg-gradient-to-r from-purple-300 via-blue-300 to-cyan-300 bg-clip-text text-transparent">
              beginning.
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-lg leading-8 text-gray-300">
            Tribe is creating a new space for creators, conversations,
            entertainment and shared experiences. We are inviting a first
            generation of creators to explore the platform and help shape
            what comes next.
          </p>

          <p className="mt-4 max-w-xl text-base leading-7 text-gray-400">
            Whether you create videos, share ideas, entertain, discuss sports
            or inspire others, there is room for your voice on Tribe.
          </p>

          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            <AppLink
              href="/founding-creators/apply"
              className="inline-flex items-center justify-center gap-3 rounded-xl bg-purple-600 px-7 py-4 font-semibold text-white transition hover:bg-purple-500"
            >
              Apply to become a Founding Creator
              <ArrowRight size={19} />
            </AppLink>

            <AppLink
              href="#explore-tribe"
              className="inline-flex items-center justify-center rounded-xl border border-white/20 px-7 py-4 font-semibold text-white transition hover:border-white/50 hover:bg-white/5"
            >
              Explore Tribe
            </AppLink>
          </div>

          <p className="mt-5 text-xs leading-6 text-gray-500">
            Explore the introduction freely. Login or registration will be
            required when you proceed to submit an application.
          </p>
        </div>

        {/* Visual introduction */}
        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-purple-600/20 to-blue-600/20 blur-2xl" />

          <div className="relative rounded-[2rem] border border-white/10 bg-white/[0.06] p-6 shadow-2xl backdrop-blur-xl sm:p-8">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Welcome to</p>
                <h2 className="mt-1 text-3xl font-bold tracking-tight">
                  Tribe<span className="text-purple-400">.</span>
                </h2>
                <p className="mt-1 text-sm text-gray-400">
                  Find Your Tribe
                </p>
              </div>

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/20 text-purple-300">
                <Users size={28} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-5">
                <Video className="mb-4 text-purple-300" size={27} />
                <h3 className="font-semibold">Create</h3>
                <p className="mt-2 text-sm leading-6 text-gray-400">
                  Share videos, posts and your creativity.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-5">
                <Users className="mb-4 text-blue-300" size={27} />
                <h3 className="font-semibold">Connect</h3>
                <p className="mt-2 text-sm leading-6 text-gray-400">
                  Meet people and build meaningful connections.
                </p>
              </div>

              <div className="col-span-2 rounded-2xl border border-purple-400/20 bg-gradient-to-r from-purple-500/15 to-blue-500/15 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-purple-200">
                      Founding Creators
                    </p>
                    <p className="mt-1 text-sm leading-6 text-gray-300">
                      Help shape the early Tribe experience.
                    </p>
                  </div>

                  <Sparkles
                    className="shrink-0 text-purple-300"
                    size={30}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-500">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              Explore Tribe through early PWA access
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
