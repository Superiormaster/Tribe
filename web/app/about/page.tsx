"use client";

import AppLink from "@/components/AppLink";
import {
Users,
MessageCircle,
Play,
Trophy,
Sparkles,
Globe,
Video,
Radio,
Coins,
Target,
Zap,
Heart,
ArrowRight,
ShieldCheck,
Gamepad2,
Star,
TrendingUp,
Compass,
} from "lucide-react";

const experiences = [
{
icon: Users,
title: "Discover Your People",
description:
"Find people who share your interests, explore communities, participate in discussions and build meaningful connections around the things you love.",
},
{
icon: MessageCircle,
title: "Messaging and Calls",
description:
"Stay connected through private conversations, voice communication and real-time interactions with people who matter to you.",
},
{
icon: Play,
title: "Posts and Reels",
description:
"Express yourself through posts, images, videos and short-form content. Discover interesting experiences and explore content from other creators.",
},
{
icon: Trophy,
title: "Sports and Live Matches",
description:
"Follow football matches, explore fixtures, competitions and live match information while staying connected to the sports you enjoy.",
},
{
icon: Gamepad2,
title: "Challenges and Participation",
description:
"Take part in interactive challenges, compete, participate and discover new experiences within the Tribe ecosystem.",
},
{
icon: Star,
title: "Creator Opportunities",
description:
"Discover talented creators, explore their content and participate in an ecosystem designed to create opportunities for digital expression.",
},
];

const values = [
{
icon: Heart,
title: "Meaningful Connections",
description:
"We believe technology should bring people closer together. Tribe creates opportunities for relationships, conversations and shared experiences that extend beyond geographical boundaries.",
},
{
icon: Sparkles,
title: "Creativity and Expression",
description:
"Everyone has something worth sharing. We want to give people opportunities to express themselves, showcase their creativity and share their experiences with others.",
},
{
icon: TrendingUp,
title: "Participation and Opportunity",
description:
"We believe people should have opportunities to participate actively in the digital world, discover new possibilities and benefit from their contributions.",
},
{
icon: Globe,
title: "A Connected Digital World",
description:
"Interests, ideas and experiences connect people across different backgrounds and locations. Tribe aims to make those connections easier and more accessible.",
},
];

const ambitions = [
"Helping people discover others who share their interests.",
"Creating more opportunities for creators to develop and share their work.",
"Making digital communication and participation more accessible.",
"Bringing entertainment, sports and interactive experiences together.",
"Exploring innovative ways to reward eligible participation.",
"Building a platform where people can connect, create and participate.",
];

export default function AboutPage() {
return (
<main className="relative min-h-screen overflow-hidden bg-background text-gray-700 dark:text-gray-300">

  {/* Background Effects */}
  <div className="pointer-events-none absolute inset-0 overflow-hidden">
    <div className="absolute -top-20 left-0 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />
    <div className="absolute right-0 top-[35%] h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
    <div className="absolute bottom-20 left-1/4 h-80 w-80 rounded-full bg-indigo-500/10 blur-3xl" />
  </div>

  <div className="relative z-10 mx-auto max-w-7xl px-5 py-16 sm:px-8">

    {/* INTRODUCTION */}
    <section className="mx-auto max-w-4xl text-center">

      <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-blue-500">
        <Sparkles className="h-4 w-4" />
        Discover Tribe
      </div>

      <h1 className="mt-7 text-4xl font-black leading-tight tracking-tight text-gray-900 dark:text-white sm:text-5xl md:text-6xl">
        Find Your People.
        <span className="block bg-gradient-to-r from-blue-500 via-cyan-400 to-indigo-500 bg-clip-text text-transparent">
          Find Your Tribe.
        </span>
      </h1>

      <p className="mt-7 text-lg font-medium leading-relaxed text-gray-700 dark:text-gray-200 sm:text-xl">
        More than connecting. More than sharing. A place to
        discover, participate, express yourself and belong.
      </p>

      <p className="mx-auto mt-5 max-w-3xl text-base leading-8 text-gray-500 dark:text-gray-400">
        Tribe is a social platform developed by Superior Master
        Int'l, bringing people, conversations, content, creators,
        sports and interactive experiences together in one
        connected digital environment.
      </p>

      <div className="mt-9 flex flex-wrap justify-center gap-4">

        <AppLink
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-blue-500"
        >
          Explore Tribe
          <ArrowRight className="h-4 w-4" />
        </AppLink>

        <AppLink
          href="https://superiormasterintl.tribe-app.app/guidelines"
          className="inline-flex items-center gap-2 rounded-xl border border-gray-300 px-7 py-3.5 text-sm font-bold text-gray-700 transition hover:bg-gray-100 dark:border-white/10 dark:text-white dark:hover:bg-white/5"
        >
          Community Guidelines
        </AppLink>

      </div>

      <div className="mt-12 flex flex-wrap justify-center gap-x-7 gap-y-4 text-sm text-gray-500 dark:text-gray-400">

        {[
          "Connections",
          "Messaging",
          "Creators",
          "Reels",
          "Sports",
          "Challenges",
        ].map((item) => (
          <span key={item} className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
            {item}
          </span>
        ))}

      </div>

    </section>

    {/* OUR STORY */}
    <section className="mt-24 rounded-3xl border border-gray-200 bg-white/50 p-7 backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.03] sm:p-10 md:p-14">

      <div className="mx-auto max-w-4xl">

        <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
          Our Story
        </span>

        <h2 className="mt-4 text-3xl font-black text-gray-900 dark:text-white sm:text-4xl">
          An Idea Built Around Human Connection
        </h2>

        <p className="mt-7 text-base leading-8 text-gray-600 dark:text-gray-400">
          The digital world has transformed how people
          communicate, share experiences, discover information
          and interact with one another. Social platforms have
          become important parts of everyday life, but we believe
          there is still more room to create meaningful digital
          experiences.
        </p>

        <p className="mt-5 text-base leading-8 text-gray-600 dark:text-gray-400">
          We envisioned a platform where people could do more
          than simply consume content. A place where they could
          connect with others, express their creativity, discover
          creators, participate in sports and challenges, and
          explore different interests.
        </p>

        <p className="mt-5 text-base leading-8 text-gray-600 dark:text-gray-400">
          That thinking inspired Tribe. Developed by Superior
          Master Int'l, Tribe brings together different social
          experiences within one platform, creating opportunities
          for people to connect and participate in ways that
          matter to them.
        </p>

        <p className="mt-6 text-lg font-bold leading-relaxed text-gray-900 dark:text-white">
          Tribe is built around one simple idea: everyone
          deserves a place to find their people.
        </p>

      </div>

    </section>

    {/* WHAT WE BELIEVE */}
    <section className="mt-24">

      <div className="mx-auto max-w-3xl text-center">

        <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
          What We Believe
        </span>

        <h2 className="mt-4 text-3xl font-black text-gray-900 dark:text-white sm:text-4xl">
          Technology Should Bring People Together
        </h2>

        <p className="mt-5 leading-8 text-gray-500 dark:text-gray-400">
          Our philosophy is built around creating digital
          experiences that encourage connection, creativity,
          participation and meaningful opportunities.
        </p>

      </div>

      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

        {values.map((value) => {
          const Icon = value.icon;

          return (
            <div
              key={value.title}
              className="rounded-2xl border border-gray-200 bg-white/50 p-7 transition duration-300 hover:-translate-y-1 hover:border-blue-400/40 hover:bg-white dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
            >

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
                <Icon className="h-6 w-6" />
              </div>

              <h3 className="mt-6 text-lg font-bold text-gray-900 dark:text-white">
                {value.title}
              </h3>

              <p className="mt-4 text-sm leading-7 text-gray-500 dark:text-gray-400">
                {value.description}
              </p>

            </div>
          );
        })}

      </div>

    </section>

    {/* THE TRIBE EXPERIENCE */}
    <section className="mt-24">

      <div className="max-w-3xl">

        <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
          The Tribe Experience
        </span>

        <h2 className="mt-4 text-3xl font-black text-gray-900 dark:text-white sm:text-4xl">
          Different Experiences. One Tribe.
        </h2>

        <p className="mt-5 leading-8 text-gray-500 dark:text-gray-400">
          Tribe brings together different ways to connect,
          communicate, create, discover and participate.
          Every experience contributes to a more connected
          social platform.
        </p>

      </div>

      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

        {experiences.map((experience) => {
          const Icon = experience.icon;

          return (
            <div
              key={experience.title}
              className="rounded-2xl border border-gray-200 bg-white/50 p-7 transition duration-300 hover:-translate-y-1 hover:border-blue-400/40 dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
            >

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
                <Icon className="h-6 w-6" />
              </div>

              <h3 className="mt-6 text-lg font-bold text-gray-900 dark:text-white">
                {experience.title}
              </h3>

              <p className="mt-4 text-sm leading-7 text-gray-500 dark:text-gray-400">
                {experience.description}
              </p>

            </div>
          );
        })}

      </div>

    </section>

    {/* TRIBE COIN */}
    <section className="mt-24 overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-blue-500/10 via-white/5 to-cyan-500/10 p-8 dark:from-blue-500/10 dark:via-white/[0.02] dark:to-cyan-500/10 sm:p-12">

      <div className="grid items-center gap-10 md:grid-cols-2">

        <div>

          <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
            Participation and Rewards
          </span>

          <h2 className="mt-4 text-3xl font-black text-gray-900 dark:text-white sm:text-4xl">
            Introducing TRBC
          </h2>

          <p className="mt-6 leading-8 text-gray-600 dark:text-gray-400">
            Tribe introduces TRBC, its digital reward currency,
            as part of its approach to eligible participation
            and opportunities within the platform.
          </p>

          <p className="mt-4 leading-8 text-gray-600 dark:text-gray-400">
            Eligible activities may include referrals, premium
            content sales and qualifying challenges. TRBC
            supports selected experiences within the Tribe
            ecosystem.
          </p>

        </div>

        <div className="flex flex-col items-center justify-center rounded-3xl border border-blue-500/20 bg-white/60 p-10 text-center dark:bg-gray-950/40">

          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-500/10 text-blue-500">
            <Coins className="h-10 w-10" />
          </div>

          <h3 className="mt-6 text-3xl font-black text-gray-900 dark:text-white">
            TRBC
          </h3>

          <p className="mt-3 text-sm leading-7 text-gray-500 dark:text-gray-400">
            Participation. Rewards. Possibilities.
          </p>

          <div className="mt-7 flex items-center gap-2 text-sm font-semibold text-blue-500">
            <Zap className="h-4 w-4" />
            Part of the Tribe ecosystem
          </div>

        </div>

      </div>

    </section>

    {/* OUR AMBITION */}
    <section className="mt-24">

      <div className="rounded-3xl border border-gray-200 bg-white/50 p-8 dark:border-white/10 dark:bg-white/[0.03] sm:p-12 md:p-14">

        <div className="mx-auto max-w-4xl">

          <div className="text-center">

            <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
              Looking Ahead
            </span>

            <h2 className="mt-4 text-3xl font-black text-gray-900 dark:text-white sm:text-4xl">
              The Future We Want to Build
            </h2>

            <p className="mt-5 leading-8 text-gray-500 dark:text-gray-400">
              Our ambition goes beyond building another social
              platform. We want to contribute to a digital
              environment where people have more opportunities
              to connect, create, discover and participate.
            </p>

          </div>

          <div className="mt-10 space-y-5">

            {ambitions.map((ambition, index) => (
              <div
                key={index}
                className="flex items-start gap-4"
              >

                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-500">
                  <ShieldCheck className="h-4 w-4" />
                </div>

                <p className="text-sm leading-7 text-gray-600 dark:text-gray-400">
                  {ambition}
                </p>

              </div>
            ))}

          </div>

        </div>

      </div>

    </section>

    {/* OUR COMMITMENT */}
    <section className="mt-24 text-center">

      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-500">
        <Compass className="h-7 w-7" />
      </div>

      <h2 className="mt-6 text-3xl font-black text-gray-900 dark:text-white sm:text-4xl">
        Your Interests. Your Experiences.
        <span className="block text-blue-500">
          Your Tribe.
        </span>
      </h2>

      <p className="mx-auto mt-5 max-w-2xl leading-8 text-gray-500 dark:text-gray-400">
        Whether you are here to connect with people, discover
        creators, share your experiences, follow sports or
        participate in challenges, Tribe gives you a place
        to explore what matters to you.
      </p>

      <AppLink
        href="/"
        className="mt-9 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-4 text-sm font-bold text-white shadow-lg shadow-blue-900/20 transition hover:-translate-y-1 hover:bg-blue-500"
      >
        Find Your Tribe
        <ArrowRight className="h-4 w-4" />
      </AppLink>

    </section>

    {/* FOOTER NOTE */}
    <div className="mt-24 border-t border-gray-200 pt-8 text-center dark:border-white/10">

      <p className="text-sm text-gray-500 dark:text-gray-400">
        Tribe is developed and operated by Superior Master Int'l.
      </p>

      <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
        Connect. Create. Participate. Find Your Tribe.
      </p>

    </div>

  </div>
</main>

);
}