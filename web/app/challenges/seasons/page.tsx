"use client";

import { Fragment, useEffect, useState } from "react";

import {
  ArrowLeft,
  BookOpen,
  Brain,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Eye,
  Gamepad2,
  Loader2,
  Plus,
  Swords,
  Trophy,
  Users,
  X,
  History,
  Zap,
} from "lucide-react";

import ChallengeAd from "@/components/challenges/ChallengeAd";
import { useNavigation } from "@/utils/useNavigation";

import SeasonCard from "@/components/challenges/seasons/SeasonCard";
import { useChallengeSeasons } from "@/hooks/challenges/useChallengeSeasons";

function SeasonGuideModal({
  onClose,
}: {
  onClose: () => void;
}) {
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="season-guide-title"
        className="relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900 sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Modal header */}
        <div className="relative shrink-0 overflow-hidden border-b border-gray-200 px-5 py-6 dark:border-gray-800 sm:px-7">
          <div className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-indigo-600/10 blur-3xl" />

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                <BookOpen className="h-3.5 w-3.5" />
                Competition guide
              </div>

              <h2
                id="season-guide-title"
                className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl"
              >
                How Seasons Work
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500 dark:text-white/50">
                Everything you need to know about competing,
                playing fixtures, climbing the leaderboard
                and earning TRBC.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close season guide"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:bg-gray-700 dark:hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal content */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-7">

          {/* Introduction */}
          <section>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-500/20 dark:bg-indigo-500/[0.07]">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                <Trophy className="h-5 w-5" />
                <h3 className="font-bold">
                  Compete throughout a season
                </h3>
              </div>

              <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-white/60">
                A Head-to-Head Season is a scheduled competition
                where registered players face assigned opponents
                across multiple fixtures. Your results earn season
                points, determine your leaderboard position and
                influence your chance of receiving a TRBC reward
                from the final prize pool.
              </p>
            </div>
          </section>

          {/* How seasons work */}
          <section className="mt-8">
            <SectionHeading
              icon={<CalendarDays className="h-5 w-5" />}
              title="How a season works"
              subtitle="From registration to the final leaderboard."
            />

            <div className="mt-5 space-y-5">
              <TimelineItem
                number="01"
                title="Join a season"
                description="Choose an available season and register before registration closes. Each season has a minimum and maximum number of participants."
              />

              <TimelineItem
                number="02"
                title="Registration closes"
                description="Once the creator locks registration, the participant list is finalized. No new players can join after registration is locked."
              />

              <TimelineItem
                number="03"
                title="Fixtures are generated"
                description="The season scheduler creates the matchups. In the supported round-robin format, each player is scheduled to face every other player once. If the number of players is odd, some players receive a bye in a round."
              />

              <TimelineItem
                number="04"
                title="Play your scheduled fixtures"
                description="Each fixture has an assigned opponent, game type, scheduled time and entry deadline. You must enter the fixture within its available entry window."
              />

              <TimelineItem
                number="05"
                title="Earn season points"
                description="Your fixture result determines how many points you receive. Winning, drawing or losing a fixture affects your position on the leaderboard."
              />

              <TimelineItem
                number="06"
                title="Final rankings and rewards"
                description="After the season ends and all fixtures are settled, the final leaderboard determines the finishing positions. Eligible top-ranked players receive rewards from the season prize pool."
                last
              />
            </div>
          </section>

          {/* Fixture structure */}
          <section className="mt-9">
            <SectionHeading
              icon={<Swords className="h-5 w-5" />}
              title="Understanding your fixtures"
              subtitle="A fixture is your scheduled competition against another player."
            />

            <div className="mt-4 rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-800 dark:bg-gray-800/50">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                  <Gamepad2 className="h-5 w-5" />
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Three rounds per fixture
                  </h3>
                  <p className="mt-1 text-xs text-gray-500 dark:text-white/40">
                    One opponent. One selected game. Three rounds.
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-6 text-gray-600 dark:text-white/60">
                Each season fixture consists of three rounds
                using the same assigned game. The player who
                wins more rounds wins the fixture. If both
                players win the same number of rounds, the
                fixture is a draw.
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {["Round 1", "Round 2", "Round 3"].map((round) => (
                  <div
                    key={round}
                    className="rounded-xl border border-gray-200 bg-white px-2 py-3 text-center text-xs font-semibold text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-white/60"
                  >
                    {round}
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs leading-5 text-gray-500 dark:text-white/40">
                Your total points across the three rounds are
                recorded for leaderboard statistics, but they
                do not break a tie in the number of rounds won.
              </p>
            </div>
          </section>

          {/* Season points */}
          <section className="mt-9">
            <SectionHeading
              icon={<Trophy className="h-5 w-5" />}
              title="How season points work"
              subtitle="Points are awarded for the final fixture result, not individual rounds."
            />

            <div className="mt-4 grid grid-cols-3 gap-3">
              <ResultCard
                label="Win"
                points="+3"
                description="Season points"
                className="border-emerald-200 bg-emerald-50 dark:border-emerald-500/20 dark:bg-emerald-500/[0.06]"
                valueClass="text-emerald-600 dark:text-emerald-400"
              />

              <ResultCard
                label="Draw"
                points="+1"
                description="Season points"
                className="border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/[0.06]"
                valueClass="text-amber-600 dark:text-amber-400"
              />

              <ResultCard
                label="Loss"
                points="0"
                description="Season points"
                className="border-red-200 bg-red-50 dark:border-red-500/20 dark:bg-red-500/[0.06]"
                valueClass="text-red-600 dark:text-red-400"
              />
            </div>

            <div className="mt-4 space-y-3 rounded-2xl border border-gray-200 p-4 dark:border-gray-800">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                What happens if you miss a fixture?
              </p>

              <ul className="space-y-3 text-sm leading-6 text-gray-600 dark:text-white/60">
                <li className="flex gap-2">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>
                    <strong className="text-gray-900 dark:text-white">
                      Neither player enters:
                    </strong>{" "}
                    Both receive 1 point.
                  </span>
                </li>

                <li className="flex gap-2">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>
                    <strong className="text-gray-900 dark:text-white">
                      Only one player enters:
                    </strong>{" "}
                    The player who enters receives 3 points.
                  </span>
                </li>

                <li className="flex gap-2">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>
                    <strong className="text-gray-900 dark:text-white">
                      Both enter but neither completes:
                    </strong>{" "}
                    Both receive 1 point.
                  </span>
                </li>
              </ul>
            </div>
          </section>

          {/* Games */}
          <section className="mt-9">
            <SectionHeading
              icon={<Gamepad2 className="h-5 w-5" />}
              title="The three games"
              subtitle="Every fixture is assigned one of these games."
            />

            {/* Signal */}
            <GameGuideCard
              icon={<Zap className="h-5 w-5" />}
              name="Signal"
              tagline="Reason. Decode. Solve."
              description="Signal tests your ability to identify patterns, understand relationships and solve reasoning puzzles."
              details={[
                "Both players receive the same puzzle, although their private examples may differ.",
                "You can request up to three clues to help you solve the puzzle.",
                "Clues reduce your possible score: the first costs 1 point, the second 2 points and the third 3 points.",
                "A correct answer earns up to 10 points after clue deductions. An incorrect answer earns zero.",
                "You get only one final answer submission, so think carefully before submitting.",
              ]}
              accent="indigo"
            />

            {/* Memory */}
            <GameGuideCard
              icon={<Brain className="h-5 w-5" />}
              name="Memory"
              tagline="Observe. Remember. Identify."
              description="Memory challenges your ability to remember symbols, colours and their positions on a board."
              details={[
                "Study the initial board during the observation period.",
                "A second board appears with a number of positions changed.",
                "Identify the exact positions that changed. A symbol, its colour or both may have changed.",
                "You must submit the exact number of changed positions. Duplicate positions are not accepted.",
                "An exact answer earns 10 points. An incorrect answer earns zero.",
              ]}
              accent="purple"
            />

            {/* Shift */}
            <GameGuideCard
              icon={<Eye className="h-5 w-5" />}
              name="Shift"
              tagline="Choose. Adapt. Outplay."
              description="Shift is a strategic decision-making game where your choices affect your position, energy and scoring opportunities."
              details={[
                "Each turn, choose between A (Conservative), B (Balanced) or C (Aggressive).",
                "Conservative builds energy and earns safe points.",
                "Balanced earns points based on your current position and the environment.",
                "Aggressive spends energy to pursue a larger reward, but can produce a lower score if the risk condition is not met.",
                "The environment changes depending on both players' choices, affecting pressure and volatility.",
                "Your total points across all turns determine your round result.",
              ]}
              accent="amber"
            />

            <div className="mt-4 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/50">
              <div className="flex items-center gap-2 text-gray-900 dark:text-white">
                <Clock className="h-4 w-4 text-indigo-500" />
                <p className="text-sm font-semibold">
                  Difficulty and game timing
                </p>
              </div>

              <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-white/50">
                Individual game difficulty controls the time
                available for decisions and observations. The
                exact timing depends on the game and its difficulty
                level.
              </p>
            </div>
          </section>

          {/* Leaderboard */}
          <section className="mt-9">
            <SectionHeading
              icon={<Trophy className="h-5 w-5" />}
              title="How the leaderboard works"
              subtitle="Your position is determined by your season performance."
            />

            <div className="mt-4 space-y-3">
              {[
                {
                  number: "1",
                  title: "Season points",
                  text: "Players with more season points rank higher.",
                },
                {
                  number: "2",
                  title: "Score difference",
                  text: "If points are equal, the difference between your total score for and score against is considered.",
                },
                {
                  number: "3",
                  title: "Score for",
                  text: "If still tied, the player with the higher total score earned ranks higher.",
                },
                {
                  number: "4",
                  title: "Wins",
                  text: "If the previous statistics are equal, the player with more fixture wins ranks higher.",
                },
                {
                  number: "5",
                  title: "Final tie-break",
                  text: "If every statistic is identical, player ID determines the final ordering.",
                },
              ].map((item) => (
                <div
                  key={item.number}
                  className="flex gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-800"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-sm font-bold text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                    {item.number}
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                      {item.title}
                    </h4>

                    <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                      {item.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Rewards */}
          <section className="mt-9">
            <SectionHeading
              icon={<Coins className="h-5 w-5" />}
              title="Season rewards"
              subtitle="Your final position determines whether you qualify for a TRBC reward."
            />

            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/20 dark:bg-amber-500/[0.06]">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                  <Coins className="h-5 w-5" />
                </div>

                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">
                    Compete for the prize pool
                  </h3>

                  <p className="mt-1 text-xs text-gray-500 dark:text-white/50">
                    Rewards are paid in TRBC.
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-6 text-gray-600 dark:text-white/60">
                When the season ends and every fixture has
                been settled, the final leaderboard is used
                to determine the qualifying positions. The
                configured reward structure determines how
                the available prize pool is shared.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {[
                  ["2–3 players", "Top 2 rewarded"],
                  ["4–5 players", "Top 3 rewarded"],
                  ["6–9 players", "Top 4 rewarded"],
                  ["10–12 players", "Top 5 rewarded"],
                  ["13–16 players", "Top 6 rewarded"],
                  ["17–20 players", "Top 8 rewarded"],
                ].map(([count, positions]) => (
                  <div
                    key={count}
                    className="rounded-xl border border-amber-200/70 bg-white/70 p-3 dark:border-amber-500/10 dark:bg-gray-900/50"
                  >
                    <p className="text-xs font-bold text-gray-900 dark:text-white">
                      {count}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-500 dark:text-white/40">
                      {positions}
                    </p>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs leading-5 text-gray-500 dark:text-white/40">
                A season with only one player does not qualify
                for competitive prize distribution.
              </p>
            </div>
          </section>

          {/* Important reminders */}
          <section className="mt-9">
            <SectionHeading
              icon={<Users className="h-5 w-5" />}
              title="Important things to remember"
            />

            <div className="mt-4 space-y-3">
              {[
                "Register before the season starts and registration is locked.",
                "Check your fixture schedule so you do not miss your entry window.",
                "Every fixture uses its assigned game type for all three rounds.",
                "A fixture win is worth 3 season points, regardless of the individual round scores.",
                "Your leaderboard position depends on your overall season performance.",
                "Final TRBC rewards are distributed after the season and its fixtures have been finalized.",
              ].map((item, index) => (
                <div
                  key={index}
                  className="flex gap-2.5 text-sm leading-6 text-gray-600 dark:text-white/60"
                >
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Final message */}
          <div className="mt-9 rounded-2xl bg-indigo-600 p-5 text-white">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5" />
              <h3 className="font-bold">
                Ready to compete?
              </h3>
            </div>

            <p className="mt-2 text-sm leading-6 text-white/80">
              Find a season, challenge your opponents, build
              your record and fight for the top of the
              leaderboard.
            </p>
          </div>
        </div>

        {/* Modal footer */}
        <div className="shrink-0 border-t border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Got it, let's compete
          </button>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
        {icon}
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
          {title}
        </h3>
      </div>

      {subtitle && (
        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
          {subtitle}
        </p>
      )}
    </div>
  );
}

function TimelineItem({
  number,
  title,
  description,
  last = false,
}: {
  number: string;
  title: string;
  description: string;
  last?: boolean;
}) {
  return (
    <div className="relative flex gap-4">
      {!last && (
        <div className="absolute left-[17px] top-10 h-[calc(100%+4px)] w-px bg-gray-200 dark:bg-gray-700" />
      )}

      <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-xs font-bold text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
        {number}
      </div>

      <div className="pb-2">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
          {title}
        </h4>

        <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-white/50">
          {description}
        </p>
      </div>
    </div>
  );
}

function ResultCard({
  label,
  points,
  description,
  className,
  valueClass,
}: {
  label: string;
  points: string;
  description: string;
  className: string;
  valueClass: string;
}) {
  return (
    <div className={`rounded-2xl border p-3 text-center ${className}`}>
      <p className="text-xs font-semibold text-gray-600 dark:text-white/60">
        {label}
      </p>

      <p className={`mt-2 text-2xl font-bold ${valueClass}`}>
        {points}
      </p>

      <p className="mt-1 text-[10px] text-gray-500 dark:text-white/40">
        {description}
      </p>
    </div>
  );
}

function GameGuideCard({
  icon,
  name,
  tagline,
  description,
  details,
  accent,
}: {
  icon: React.ReactNode;
  name: string;
  tagline: string;
  description: string;
  details: string[];
  accent: "indigo" | "purple" | "amber";
}) {
  const accentClasses = {
    indigo: {
      icon: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400",
      badge: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400",
    },
    purple: {
      icon: "bg-purple-50 text-purple-600 dark:bg-purple-500/10 dark:text-purple-400",
      badge: "bg-purple-50 text-purple-600 dark:bg-purple-500/10 dark:text-purple-400",
    },
    amber: {
      icon: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
      badge: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
    },
  };

  const styles = accentClasses[accent];

  return (
    <div className="mt-4 rounded-2xl border border-gray-200 p-5 dark:border-gray-800">
      <div className="flex items-start gap-3">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${styles.icon}`}>
          {icon}
        </div>

        <div className="min-w-0">
          <h4 className="font-bold text-gray-900 dark:text-white">
            {name}
          </h4>

          <span className={`mt-1 inline-block rounded-full px-2 py-1 text-[10px] font-semibold ${styles.badge}`}>
            {tagline}
          </span>
        </div>
      </div>

      <p className="mt-4 text-sm leading-6 text-gray-600 dark:text-white/60">
        {description}
      </p>

      <ul className="mt-4 space-y-2.5">
        {details.map((detail, index) => (
          <li
            key={index}
            className="flex gap-2 text-xs leading-5 text-gray-500 dark:text-white/50"
          >
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span>{detail}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SeasonsPage() {
  const { push, back } = useNavigation();

  const [showGuide, setShowGuide] = useState(false);

  const {
    seasons,
    loading,
    error,
    refetch,
  } = useChallengeSeasons();

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">

        {/* Top navigation */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={back}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:bg-gray-700 dark:hover:text-white"
            aria-label="Go back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-100 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-400 dark:hover:bg-indigo-500/20"
            >
              <BookOpen className="h-4 w-4" />
              <span className="hidden sm:inline">
                How Seasons Work
              </span>
              <span className="sm:hidden">
                Guide
              </span>
            </button>

            <button
              type="button"
              onClick={() => push("/challenges/seasons/history")}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:bg-gray-700 dark:hover:text-white"
            >
              <History className="h-4 w-4" />
              <span className="hidden sm:inline">History</span>
            </button>

            <button
              type="button"
              onClick={() => push("/challenges/seasons/create")}
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 sm:px-4"
            >
              <Plus className="h-4 w-4" />
              Create Season
            </button>
          </div>
        </div>

        {/* Hero */}
        <section className="relative mt-6 overflow-hidden rounded-3xl border border-gray-200 bg-white px-5 py-8 sm:px-8 sm:py-10 dark:border-gray-800 dark:bg-gray-900">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-600/[0.06] blur-3xl dark:bg-indigo-600/10" />
          <div className="pointer-events-none absolute -bottom-32 left-10 h-64 w-64 rounded-full bg-purple-600/[0.04] blur-3xl dark:bg-purple-600/[0.07]" />

          <div className="relative max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
              <Trophy className="h-4 w-4" />
              Head-to-Head Seasons
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl">
              Compete. Climb. Earn TRBC.
            </h1>

            <p className="mt-4 text-sm leading-6 text-gray-500 dark:text-white/45 sm:text-base">
              Join a season, play your scheduled head-to-head fixtures,
              climb the leaderboard and compete for the final reward pool.
            </p>

            <button
              type="button"
              onClick={() => push("/challenges/head-to-head")}
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              <Swords className="h-4 w-4" />
              Play an instant duel instead
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Seasons */}
        <section className="mt-8">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 dark:text-white/30">
                Available seasons
              </p>

              <h2 className="mt-1 text-xl font-semibold text-gray-900 dark:text-white">
                Choose your competition
              </h2>
            </div>

            {!loading && seasons.length > 0 && (
              <span className="text-xs text-gray-400 dark:text-white/30">
                {seasons.length}{" "}
                {seasons.length === 1 ? "season" : "seasons"}
              </span>
            )}
          </div>

          {loading && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-64 animate-pulse rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-800"
                />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-500/15 dark:bg-red-500/[0.05]">
              <p className="text-sm text-red-600 dark:text-red-300">
                {error}
              </p>

              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white/70 dark:hover:bg-gray-700 dark:hover:text-white"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && seasons.length === 0 && (
            <div className="rounded-3xl border border-gray-200 bg-white px-6 py-14 text-center dark:border-gray-800 dark:bg-gray-900">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/30">
                <Trophy className="h-6 w-6" />
              </div>

              <h3 className="mt-5 text-lg font-semibold text-gray-900 dark:text-white">
                No seasons available
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500 dark:text-white/40">
                There are no public head-to-head seasons available right
                now. Check back later or create your own season.
              </p>

              <button
                type="button"
                onClick={() =>
                  push("/challenges/seasons/create")
                }
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                <Plus className="h-4 w-4" />
                Create a season
              </button>
            </div>
          )}

          {/* Season cards with ads after every 3 seasons */}
          {!loading && !error && seasons.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {seasons.map((season, index) => (
                <Fragment key={season.id}>
                  <SeasonCard
                    season={season}
                    onClick={() =>
                      push(`/challenges/seasons/${season.id}`)
                    }
                  />
          
                  {(index + 1) % 3 === 0 && (
                    <div className="col-span-full w-full">
                      <ChallengeAd />
                    </div>
                  )}
                </Fragment>
              ))}
            </div>
          )}
        </section>

        <div className="my-6">
          <ChallengeAd />
        </div>

        {/* Footer hint */}
        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-gray-400 dark:text-white/20">
          <Loader2 className="h-3.5 w-3.5" />
          Season fixtures and results are controlled by the server.
        </div>
      </div>

      {/* Season guide modal */}
      {showGuide && (
        <SeasonGuideModal
          onClose={() => setShowGuide(false)}
        />
      )}
    </main>
  );
}