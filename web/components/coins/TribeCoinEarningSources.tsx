"use client";

import {
  Eye,
  Flame,
  Gift,
  Heart,
  MessageCircle,
  Repeat2,
  Trophy,
  Users,
  UsersRound,
} from "lucide-react";

interface TribeCoinEarningSourcesProps {
  onSelect?: (source: string) => void;
}

type EarningSource = {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
};

export default function TribeCoinEarningSources({
  onSelect,
}: TribeCoinEarningSourcesProps) {
  const sources: EarningSource[] = [
    {
      id: "engagement",
      title: "Creator engagement",
      description:
        "Earn through genuine engagement your content receives.",
      icon: <Heart size={19} />,
    },
    {
      id: "qualified-views",
      title: "Qualified views",
      description:
        "Meaningful viewing activity can contribute to your rewards.",
      icon: <Eye size={19} />,
    },
    {
      id: "comments",
      title: "Conversations",
      description:
        "Build valuable discussions around your content.",
      icon: <MessageCircle size={19} />,
    },
    {
      id: "reposts",
      title: "Reposts",
      description:
        "Content that people genuinely share can contribute to rewards.",
      icon: <Repeat2 size={19} />,
    },
    {
      id: "stars",
      title: "Stars",
      description:
        "Support from people who choose to Star your creator profile.",
      icon: <Gift size={19} />,
    },
    {
      id: "streaks",
      title: "Creator streaks",
      description:
        "Consistent, meaningful participation can unlock additional opportunities.",
      icon: <Flame size={19} />,
    },
    {
      id: "communities",
      title: "Community creation",
      description:
        "Build and contribute to communities that add value to Tribe.",
      icon: <UsersRound size={19} />,
    },
    {
      id: "referrals",
      title: "Referrals",
      description:
        "Bring genuine new members into the Tribe ecosystem.",
      icon: <Users size={19} />,
    },
    {
      id: "challenges",
      title: "Challenges",
      description:
        "Participate in eligible Tribe challenges and competitions.",
      icon: <Trophy size={19} />,
    },
  ];

  return (
    <section className="mt-5">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-white">
          Earn TRBC
        </h2>

        <p className="mt-1 max-w-2xl text-xs leading-5 text-gray-600 dark:text-white/35">
          Your contribution to Tribe's reward system
          determines your share of available creator
          rewards. There are no guaranteed coins per
          like, view or comment.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sources.map((source) => (
          <button
            key={source.id}
            type="button"
            onClick={() =>
              onSelect?.(source.id)
            }
            className="group flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white dark:dark:bg-[#111111] p-4 text-left transition hover:border-indigo-400/20 hover:bg-white/[0.025]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 transition group-hover:bg-indigo-500/15">
              {source.icon}
            </span>

            <span className="min-w-0">
              <span className="block text-xs font-semibold text-gray-600 dark:text-white/80 dark:group-hover:text-white">
                {source.title}
              </span>

              <span className="mt-1 block text-[11px] leading-5 text-gray-500 dark:text-white/30">
                {source.description}
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}