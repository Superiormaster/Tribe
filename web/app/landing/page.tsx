"use client";

import { useContext, useEffect } from "react";
import Image from "next/image";
import {
  CalendarDays,
  ChevronRight,
  MessageCircle,
  Play,
  Radio,
  Users,
  Trophy,
  PenSquare,
  Sparkles,
} from "lucide-react";

import { tribe2, tiger } from "@/assets";
import AppLink from "@/components/AppLink";
import LoadingScreen from "@/components/LoadingScreen";
import { UserContext } from "@/components/UserContext";
import { useNavigation } from "@/utils/useNavigation";
import { captureReferralCode } from "@/lib/referrals";

export default function Home() {
  const { replace } = useNavigation();

  // Capture referral code immediately when someone opens
  // a referral link to the Tribe landing page.
  useEffect(() => {
    captureReferralCode();
  }, []);
  
  const { user, authReady, loadingUser } =
    useContext(UserContext)!;

  if (!authReady || loadingUser) {
    return <LoadingScreen onComplete={() => {}} />;
  }

  if (user) {
    replace("/main/home");
    return null;
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gray-100 text-gray-900 dark:bg-gray-950 dark:text-gray-100">

      {/* Animated Gradient Background */}
      <div className="absolute inset-0 animated-bg -z-10" />

      {/* Floating Blobs / Soft Lights */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="blob blob1" />
        <div className="blob blob2" />
        <div className="blob blob3" />
      </div>

      <div className="relative z-10">

        <nav className="border-b border-gray-600 dark:border-gray-400">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">

            {/* Logo */}
            <AppLink href="/" className="shrink-0">
              <div className="h-14 w-14 overflow-hidden rounded-full border border-indigo-600 shadow sm:h-16 sm:w-16">
                <Image
                  src={tribe2}
                  alt="Tribe Logo"
                  className="h-full w-full object-cover"
                />
              </div>
            </AppLink>

            {/* Navigation */}
            <div className="flex items-center gap-2 sm:gap-4">

              {/* Sports */}
              <AppLink
                href="/sports"
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-gray-700 transition hover:text-indigo-600 dark:text-gray-200 dark:hover:text-indigo-400 sm:px-4"
              >
                <span className="text-base">⚽</span>
                <span>Sports</span>
              </AppLink>

              {/* Login */}
              <AppLink
                href="/auth/login"
                className="rounded-lg border border-indigo-600 px-3 py-2 text-sm font-semibold transition hover:bg-indigo-50 dark:border-gray-200 dark:hover:bg-gray-900 sm:px-4"
              >
                Login
              </AppLink>

              {/* Get Started */}
              <AppLink
                href="/auth/register"
                className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:px-4"
              >
                <span className="sm:hidden">
                  Join
                </span>
                <span className="hidden sm:inline">
                  Get Started
                </span>
              </AppLink>

            </div>
          </div>
        </nav>

        <section className="px-6 py-24 text-center sm:py-28 lg:py-32">

          <div className="mx-auto max-w-4xl">

            {/* Small label */}
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/60 px-4 py-2 text-xs font-bold text-indigo-600 shadow-sm backdrop-blur dark:border-indigo-900 dark:bg-gray-900/60 dark:text-indigo-400">
              <Sparkles className="h-3.5 w-3.5" />
              Connect. Share. Belong.
            </div>

            <h1 className="text-5xl font-black tracking-tight sm:text-6xl lg:text-7xl">
              Find Your{" "}
              <span className="text-indigo-600 dark:text-indigo-400">
                Tribe
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-gray-600 dark:text-gray-400 sm:text-lg">
              A community-driven social platform where
              people connect, share ideas, discover
              communities, and build meaningful
              conversations around the things they love.
            </p>

            {/* Hero buttons */}
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">

              <AppLink
                href="/auth/register"
                className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-7 py-3.5 text-base font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700"
              >
                Join Tribe
              </AppLink>

              <AppLink
                href="/sports"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-600 bg-white/50 px-7 py-3.5 text-base font-bold text-indigo-600 backdrop-blur transition hover:bg-indigo-50 dark:border-indigo-400 dark:bg-gray-900/40 dark:text-indigo-400 dark:hover:bg-gray-900"
              >
                ⚽ Explore Sports
                <ChevronRight className="h-4 w-4" />
              </AppLink>

            </div>

          </div>
        </section>

        <section className="px-6 pb-20">
          <div className="mx-auto max-w-6xl">

            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">

              <div>
                <div className="mb-2 flex items-center gap-2 text-sm font-bold text-indigo-600 dark:text-indigo-400">
                  <span>⚽</span>
                  TRIBE SPORTS
                </div>

                <h2 className="text-3xl font-black">
                  Follow the game.
                </h2>

                <p className="mt-2 max-w-xl text-sm leading-6 text-gray-600 dark:text-gray-400">
                  Live matches, today's fixtures,
                  competitions and more — all in one
                  place.
                </p>
              </div>

              <AppLink
                href="/sports"
                className="group inline-flex items-center gap-1 text-sm font-bold text-indigo-600 dark:text-indigo-400"
              >
                Explore Sports
                <ChevronRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </AppLink>
            </div>

            {/* Sports cards */}
            <div className="grid gap-4 md:grid-cols-3">

              {/* Live */}
              <AppLink
                href="/sports/live"
                className="group rounded-2xl border border-gray-200 bg-white/70 p-6 shadow-sm backdrop-blur transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900/70 dark:hover:border-indigo-700"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-500 dark:bg-red-950/30 dark:text-red-400">
                  <Radio className="h-5 w-5" />
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <h3 className="font-bold">
                    Live Matches
                  </h3>

                  <ChevronRight className="h-4 w-4 text-gray-400 transition group-hover:translate-x-1 group-hover:text-indigo-600" />
                </div>

                <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
                  Follow matches happening right now
                  with live scores and updates.
                </p>
              </AppLink>


              {/* Fixtures */}
              <AppLink
                href="/sports/fixtures"
                className="group rounded-2xl border border-gray-200 bg-white/70 p-6 shadow-sm backdrop-blur transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900/70 dark:hover:border-indigo-700"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400">
                  <CalendarDays className="h-5 w-5" />
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <h3 className="font-bold">
                    Today's Fixtures
                  </h3>

                  <ChevronRight className="h-4 w-4 text-gray-400 transition group-hover:translate-x-1 group-hover:text-indigo-600" />
                </div>

                <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
                  See today's matches and upcoming
                  games across major competitions.
                </p>
              </AppLink>


              {/* Competitions */}
              <AppLink
                href="/sports/competitions"
                className="group rounded-2xl border border-gray-200 bg-white/70 p-6 shadow-sm backdrop-blur transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900/70 dark:hover:border-indigo-700"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400">
                  <Trophy className="h-5 w-5" />
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <h3 className="font-bold">
                    Popular Competitions
                  </h3>

                  <ChevronRight className="h-4 w-4 text-gray-400 transition group-hover:translate-x-1 group-hover:text-indigo-600" />
                </div>

                <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
                  Explore leagues, tournaments,
                  standings and teams.
                </p>
              </AppLink>

            </div>
          </div>
        </section>

        <section className="border-y border-gray-300/70 bg-gray-50/70 px-6 py-20 dark:border-gray-800 dark:bg-gray-900/40">

          <div className="mx-auto max-w-6xl">

            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="mb-2 text-sm font-bold text-indigo-600 dark:text-indigo-400">
                THE TRIBE EXPERIENCE
              </p>

              <h2 className="text-3xl font-black sm:text-4xl">
                More than just a social feed.
              </h2>

              <p className="mt-4 text-sm leading-6 text-gray-500 dark:text-gray-400 sm:text-base">
                Discover people, communities and
                conversations that match your interests.
              </p>
            </div>


            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

              {/* Communities */}
              <FeatureCard
                icon={<Users className="h-5 w-5" />}
                title="Communities"
                description="Find and join communities built around the things you care about."
              />

              {/* Posts */}
              <FeatureCard
                icon={<PenSquare className="h-5 w-5" />}
                title="Posts"
                description="Share thoughts, ideas, images and moments with your Tribe."
              />

              {/* Reels */}
              <FeatureCard
                icon={<Play className="h-5 w-5" />}
                title="Reels"
                description="Discover short-form content and share your best moments."
              />

              {/* Chat */}
              <FeatureCard
                icon={<MessageCircle className="h-5 w-5" />}
                title="Chat"
                description="Have real conversations with people and communities."
              />

            </div>
          </div>
        </section>

        <section className="px-6 py-24">

          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">

            <div>
              <p className="mb-3 text-sm font-bold text-indigo-600 dark:text-indigo-400">
                WHY TRIBE?
              </p>

              <h2 className="text-3xl font-black sm:text-4xl">
                A place to find people who get you.
              </h2>

              <p className="mt-5 max-w-xl text-base leading-7 text-gray-600 dark:text-gray-400">
                Tribe brings communities, conversations,
                entertainment and interests together in
                one place.
              </p>

              <p className="mt-4 max-w-xl text-base leading-7 text-gray-600 dark:text-gray-400">
                Whether you're here to meet people,
                share your creativity, follow sports or
                simply discover something new, there's a
                Tribe for you.
              </p>

              <AppLink
                href="/auth/register"
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-bold text-white transition hover:bg-indigo-700"
              >
                Find Your Tribe
                <ChevronRight className="h-4 w-4" />
              </AppLink>
            </div>

            {/* Why Tribe cards */}
            <div className="grid gap-4 sm:grid-cols-2">

              <WhyCard
                number="01"
                title="Discover"
                text="Explore communities, creators, sports and conversations."
              />

              <WhyCard
                number="02"
                title="Connect"
                text="Meet people who share your interests and passions."
              />

              <WhyCard
                number="03"
                title="Create"
                text="Post, share, comment and contribute to your communities."
              />

              <WhyCard
                number="04"
                title="Belong"
                text="Build meaningful connections around the things you love."
              />

            </div>

          </div>
        </section>

        <section className="bg-gray-50 px-6 py-24 text-center dark:bg-gray-900">

          <div className="mx-auto max-w-3xl">

            <h2 className="text-3xl font-black sm:text-4xl">
              Ready to find your Tribe?
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-gray-500 dark:text-gray-400 sm:text-base">
              Join the community, discover your
              interests and start connecting today.
            </p>

            <AppLink
              href="/auth/register"
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-8 py-3.5 text-base font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700"
            >
              Create Account
              <ChevronRight className="h-4 w-4" />
            </AppLink>

          </div>
        </section>

        <footer className="border-t border-gray-600 py-12 dark:border-gray-400">

          <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-6 text-sm text-gray-500">

            {/* Company */}
            <div className="flex flex-col items-center">

              <div className="h-20 w-20 overflow-hidden rounded-full border border-indigo-600 shadow">
                <Image
                  src={tiger}
                  alt="Superior Masters Logo"
                  className="h-full w-full object-cover"
                />
              </div>

              <h3 className="mt-3 text-base font-semibold text-gray-800 dark:text-gray-200">
                Superior Masters Int'l Ltd.
              </h3>

            </div>

            {/* Copyright */}
            <p className="text-center">
              © {new Date().getFullYear()}{" "}
              Superior Masters Int'l Ltd.
              All rights reserved.
            </p>

            {/* Links */}
            <div className="flex flex-wrap items-center justify-center gap-5">

              <AppLink
                href="/privacy-policy"
                className="transition-colors hover:text-indigo-600"
              >
                Privacy Policy
              </AppLink>

              <AppLink
                href="/terms"
                className="transition-colors hover:text-indigo-600"
              >
                Terms & Conditions
              </AppLink>

              <AppLink
                href="/contact"
                className="transition-colors hover:text-indigo-600"
              >
                Contact
              </AppLink>

              <AppLink
                href="/sports"
                className="transition-colors hover:text-indigo-600"
              >
                Sports
              </AppLink>

            </div>

          </div>
        </footer>

      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white/70 p-6 shadow-sm backdrop-blur dark:border-gray-800 dark:bg-gray-950/50">

      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400">
        {icon}
      </div>

      <h3 className="mt-5 text-base font-bold">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
        {description}
      </p>

    </div>
  );
}

function WhyCard({
  number,
  title,
  text,
}: {
  number: string;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white/60 p-5 backdrop-blur dark:border-gray-800 dark:bg-gray-900/60">

      <span className="text-xs font-black text-indigo-600 dark:text-indigo-400">
        {number}
      </span>

      <h3 className="mt-3 font-bold">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
        {text}
      </p>

    </div>
  );
}