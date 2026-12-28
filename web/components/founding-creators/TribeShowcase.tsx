import {
  MessageCircle,
  Play,
  Trophy,
  Users,
  Radio,
  Sparkles,
  Newspaper,
  Video,
  ArrowUpRight,
} from "lucide-react";

const experiences = [
  {
    icon: Newspaper,
    title: "Share your voice",
    description:
      "Publish posts, share ideas, express opinions and start conversations with other people on Tribe.",
    label: "Posts & conversations",
    color: "text-blue-400",
    background: "bg-blue-500/10",
  },
  {
    icon: Video,
    title: "Create videos",
    description:
      "Share your creativity through video content and short-form entertainment.",
    label: "Video & reels",
    color: "text-purple-400",
    background: "bg-purple-500/10",
  },
  {
    icon: Trophy,
    title: "Experience sports",
    description:
      "Follow sports experiences, explore live matches and connect through sporting conversations.",
    label: "Sports",
    color: "text-yellow-400",
    background: "bg-yellow-500/10",
  },
  {
    icon: Sparkles,
    title: "Take on challenges",
    description:
      "Discover challenges, participate and show people what you can do.",
    label: "Challenges",
    color: "text-pink-400",
    background: "bg-pink-500/10",
  },
  {
    icon: MessageCircle,
    title: "Connect with people",
    description:
      "Have conversations, exchange messages and build meaningful connections.",
    label: "Messaging",
    color: "text-green-400",
    background: "bg-green-500/10",
  },
  {
    icon: Users,
    title: "Build your presence",
    description:
      "Create your profile, share your interests and let people discover your content.",
    label: "Creator experience",
    color: "text-cyan-400",
    background: "bg-cyan-500/10",
  },
];

export default function TribeShowcase() {
  return (
    <section
      id="explore-tribe"
      className="scroll-mt-20 bg-[#0B1120] px-6 py-24 text-white"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section heading */}
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-purple-400/20 bg-purple-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-purple-300">
            <Radio size={14} />
            Discover Tribe
          </span>

          <h2 className="mt-6 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
            More than a place to post.
            <span className="mt-2 block text-purple-400">
              It's a place to participate.
            </span>
          </h2>

          <p className="mt-6 text-base leading-8 text-gray-400 sm:text-lg">
            Tribe brings creators, conversations, entertainment, sports and
            shared experiences together in one platform. Explore different
            ways to express yourself and connect with others.
          </p>
        </div>

        {/* Experience cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {experiences.map((experience) => {
            const Icon = experience.icon;

            return (
              <div
                key={experience.title}
                className="group rounded-2xl border border-white/10 bg-white/[0.035] p-7 transition duration-300 hover:-translate-y-1 hover:border-purple-400/30 hover:bg-white/[0.06]"
              >
                <div className="mb-6 flex items-center justify-between">
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl ${experience.background} ${experience.color}`}
                  >
                    <Icon size={27} />
                  </div>

                  <ArrowUpRight
                    size={20}
                    className="text-gray-600 transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-purple-300"
                  />
                </div>

                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {experience.label}
                </p>

                <h3 className="text-xl font-bold">
                  {experience.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-400">
                  {experience.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Early access information */}
        <div className="mt-14 overflow-hidden rounded-3xl border border-purple-400/20 bg-gradient-to-r from-purple-900/30 via-[#15152B] to-blue-900/30 p-8 sm:p-10">
          <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-purple-300">
                <Play size={16} />
                Early access
              </div>

              <h3 className="text-2xl font-bold sm:text-3xl">
                Experience Tribe before the wider launch.
              </h3>

              <p className="mt-4 text-sm leading-7 text-gray-300 sm:text-base">
                Tribe is currently accessible through its web app (PWA).
                Founding Creators can explore the platform, experience its
                features and begin establishing their presence while we
                continue preparing for the wider mobile release.
              </p>
            </div>

            <div className="shrink-0 rounded-2xl border border-white/10 bg-black/20 px-6 py-5">
              <p className="text-sm text-gray-400">
                Your next step
              </p>

              <p className="mt-2 text-lg font-bold text-white">
                Discover. Create. Connect.
              </p>

              <p className="mt-2 text-xs text-gray-500">
                Find Your Tribe.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
