"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  MessageCircle,
  Newspaper,
  Trophy,
  Users,
  Video,
  Sparkles,
  Play,
} from "lucide-react";

const slides = [
  {
    title: "Your Tribe feed",
    subtitle: "Posts and conversations",
    description:
      "Discover posts, share your thoughts, engage with content and participate in conversations happening across Tribe.",
    image: "/images/founding-creators/tribe-feed.jpg",
    icon: Newspaper,
  },
  {
    title: "Video and reels",
    subtitle: "Bring your creativity to life",
    description:
      "Share videos, entertain people and express yourself through visual storytelling.",
    image: "/images/founding-creators/tribe-reels.jpg",
    icon: Video,
  },
  {
    title: "Sports on Tribe",
    subtitle: "Follow the action",
    description:
      "Explore sports experiences, follow live matches and connect with people through sporting conversations.",
    image: "/images/founding-creators/tribe-sports.jpg",
    icon: Trophy,
  },
  {
    title: "Challenges",
    subtitle: "Show what you can do",
    description:
      "Discover challenges, participate in activities and share your talents with other Tribe users.",
    image: "/images/founding-creators/tribe-challenges.jpg",
    icon: Sparkles,
  },
  {
    title: "Messaging",
    subtitle: "Conversations that connect",
    description:
      "Connect with people through direct conversations and messaging experiences.",
    image: "/images/founding-creators/tribe-chat.jpg",
    icon: MessageCircle,
  },
  {
    title: "Your creator presence",
    subtitle: "Build your identity",
    description:
      "Set up your profile, introduce yourself and give people a place to discover your content.",
    image: "/images/founding-creators/tribe-profile.jpg",
    icon: Users,
  },
];

export default function FeatureSlideshow() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const currentSlide = slides[activeSlide];
  const Icon = currentSlide.icon;

  const nextSlide = () => {
    setActiveSlide((current) => (current + 1) % slides.length);
  };

  const previousSlide = () => {
    setActiveSlide(
      (current) => (current - 1 + slides.length) % slides.length
    );
  };

  useEffect(() => {
    if (paused) return;

    const interval = setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 6000);

    return () => clearInterval(interval);
  }, [paused]);

  return (
    <section
      id="tribe-experience"
      className="bg-[#080D19] px-6 py-24 text-white"
    >
      <div className="mx-auto max-w-7xl">
        {/* Heading */}
        <div className="mx-auto mb-14 max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-blue-300">
            <Play size={14} />
            Inside Tribe
          </span>

          <h2 className="mt-6 text-3xl font-extrabold sm:text-4xl lg:text-5xl">
            Take a closer look at
            <span className="block text-purple-400">the Tribe experience.</span>
          </h2>

          <p className="mt-5 text-base leading-8 text-gray-400 sm:text-lg">
            Explore some of the experiences available on Tribe before
            joining the platform.
          </p>
        </div>

        {/* Slideshow */}
        <div
          className="grid overflow-hidden rounded-3xl border border-white/10 bg-[#111827] lg:grid-cols-2"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* Screenshot */}
          <div className="relative flex min-h-[380px] items-center justify-center overflow-hidden bg-[#151C2D] p-5 sm:min-h-[520px] sm:p-8">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/10 to-blue-600/10" />

            <div className="relative h-[460px] w-full max-w-[290px] overflow-hidden rounded-[2rem] border-[6px] border-gray-700 bg-[#080D19] shadow-2xl">
              <Image
                key={currentSlide.image}
                src={currentSlide.image}
                alt={`${currentSlide.title} screenshot from Tribe`}
                fill
                sizes="290px"
                className="object-cover"
                priority={activeSlide === 0}
              />
            </div>

            <div className="absolute bottom-5 left-5 rounded-full border border-white/10 bg-black/50 px-4 py-2 text-xs text-gray-300 backdrop-blur-md">
              Tribe app preview
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col justify-center p-8 sm:p-12 lg:p-16">
            <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-500/15 text-purple-300">
              <Icon size={32} />
            </div>

            <p className="text-sm font-semibold uppercase tracking-widest text-purple-300">
              {currentSlide.subtitle}
            </p>

            <h3 className="mt-4 text-3xl font-bold sm:text-4xl">
              {currentSlide.title}
            </h3>

            <p className="mt-6 max-w-lg text-base leading-8 text-gray-400">
              {currentSlide.description}
            </p>

            {/* Navigation */}
            <div className="mt-10 flex items-center gap-4">
              <button
                type="button"
                onClick={previousSlide}
                aria-label="Previous slide"
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 transition hover:bg-white/10"
              >
                <ArrowLeft size={20} />
              </button>

              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next slide"
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 transition hover:bg-white/10"
              >
                <ArrowRight size={20} />
              </button>

              <span className="ml-2 text-sm text-gray-500">
                {activeSlide + 1} / {slides.length}
              </span>
            </div>

            {/* Progress indicators */}
            <div className="mt-8 flex flex-wrap gap-2">
              {slides.map((slide, index) => (
                <button
                  key={slide.title}
                  type="button"
                  onClick={() => setActiveSlide(index)}
                  aria-label={`View ${slide.title}`}
                  aria-current={activeSlide === index ? "true" : undefined}
                  className={`h-1.5 rounded-full transition-all ${
                    activeSlide === index
                      ? "w-10 bg-purple-400"
                      : "w-5 bg-gray-700 hover:bg-gray-500"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom navigation labels */}
        <div className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {slides.map((slide, index) => {
            const SlideIcon = slide.icon;

            return (
              <button
                key={slide.title}
                type="button"
                onClick={() => setActiveSlide(index)}
                className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition ${
                  activeSlide === index
                    ? "border-purple-400/40 bg-purple-500/10 text-purple-300"
                    : "border-white/5 bg-white/[0.02] text-gray-500 hover:bg-white/[0.05]"
                }`}
              >
                <SlideIcon size={20} />
                <span className="text-xs font-medium">
                  {slide.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
