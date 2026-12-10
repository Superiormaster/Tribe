import { Fragment, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import type { ReactNode } from "react";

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
  History,
  Loader2,
  Plus,
  Swords,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react-native";

import ChallengeAd from "@/components/challenges/ChallengeAd";
import { useNavigation } from "@/utils/useNavigation";

import SeasonCard from "@/components/challenges/seasons/SeasonCard";
import { useChallengeSeasons } from "@/hooks/challenges/useChallengeSeasons";

/* -------------------------------------------------------------------------- */
/*                               GUIDE HELPERS                                */
/* -------------------------------------------------------------------------- */

function SectionHeading({
  icon,
  title,
  subtitle,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <View>
      <View className="flex-row items-center gap-2">
        {icon}
        <Text className="text-lg font-bold text-gray-900 dark:text-white">
          {title}
        </Text>
      </View>

      {subtitle ? (
        <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
          {subtitle}
        </Text>
      ) : null}
    </View>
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
    <View className="relative flex-row gap-4">
      {!last && (
        <View className="absolute left-[17px] top-10 h-full w-px bg-gray-200 dark:bg-gray-700" />
      )}

      <View className="z-10 h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/10">
        <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
          {number}
        </Text>
      </View>

      <View className="flex-1 pb-2">
        <Text className="text-sm font-semibold text-gray-900 dark:text-white">
          {title}
        </Text>

        <Text className="mt-1 text-sm leading-6 text-gray-500 dark:text-white/50">
          {description}
        </Text>
      </View>
    </View>
  );
}

function ResultCard({
  label,
  points,
  description,
  variant,
}: {
  label: string;
  points: string;
  description: string;
  variant: "win" | "draw" | "loss";
}) {
  const styles = {
    win: {
      container:
        "border-emerald-200 bg-emerald-50 dark:border-emerald-500/20 dark:bg-emerald-500/[0.06]",
      value: "text-emerald-600 dark:text-emerald-400",
    },
    draw: {
      container:
        "border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/[0.06]",
      value: "text-amber-600 dark:text-amber-400",
    },
    loss: {
      container:
        "border-red-200 bg-red-50 dark:border-red-500/20 dark:bg-red-500/[0.06]",
      value: "text-red-600 dark:text-red-400",
    },
  };

  const style = styles[variant];

  return (
    <View className={`flex-1 rounded-2xl border p-3 ${style.container}`}>
      <Text className="text-center text-xs font-semibold text-gray-600 dark:text-white/60">
        {label}
      </Text>

      <Text className={`mt-2 text-center text-2xl font-bold ${style.value}`}>
        {points}
      </Text>

      <Text className="mt-1 text-center text-[10px] text-gray-500 dark:text-white/40">
        {description}
      </Text>
    </View>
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
  icon: ReactNode;
  name: string;
  tagline: string;
  description: string;
  details: string[];
  accent: "indigo" | "purple" | "amber";
}) {
  const accentClasses = {
    indigo: {
      icon: "bg-indigo-50 dark:bg-indigo-500/10",
      iconColor: "#4F46E5",
      badge: "bg-indigo-50 dark:bg-indigo-500/10",
      badgeText: "text-indigo-600 dark:text-indigo-400",
    },
    purple: {
      icon: "bg-purple-50 dark:bg-purple-500/10",
      iconColor: "#9333EA",
      badge: "bg-purple-50 dark:bg-purple-500/10",
      badgeText: "text-purple-600 dark:text-purple-400",
    },
    amber: {
      icon: "bg-amber-50 dark:bg-amber-500/10",
      iconColor: "#D97706",
      badge: "bg-amber-50 dark:bg-amber-500/10",
      badgeText: "text-amber-600 dark:text-amber-400",
    },
  };

  const styles = accentClasses[accent];

  return (
    <View className="mt-4 rounded-2xl border border-gray-200 p-5 dark:border-gray-800">
      <View className="flex-row items-start gap-3">
        <View
          className={`h-11 w-11 shrink-0 items-center justify-center rounded-xl ${styles.icon}`}
        >
          {icon}
        </View>

        <View className="min-w-0 flex-1">
          <Text className="font-bold text-gray-900 dark:text-white">
            {name}
          </Text>

          <View className={`mt-1 self-start rounded-full px-2 py-1 ${styles.badge}`}>
            <Text className={`text-[10px] font-semibold ${styles.badgeText}`}>
              {tagline}
            </Text>
          </View>
        </View>
      </View>

      <Text className="mt-4 text-sm leading-6 text-gray-600 dark:text-white/60">
        {description}
      </Text>

      <View className="mt-4 gap-3">
        {details.map((detail, index) => (
          <View key={index} className="flex-row items-start gap-2">
            <CheckCircle2
              size={14}
              color="#10B981"
              style={{ marginTop: 3 }}
            />
            <Text className="flex-1 text-xs leading-5 text-gray-500 dark:text-white/50">
              {detail}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                             SEASON GUIDE MODAL                             */
/* -------------------------------------------------------------------------- */

function SeasonGuideModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { height } = useWindowDimensions();
  
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      
      <View className="flex-1 justify-end bg-black/60 sm:justify-center sm:p-4">
        <View
          style={{ maxHeight: height * 0.92 }}
          className="w-full overflow-hidden rounded-t-3xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900 sm:mx-auto sm:max-w-3xl sm:rounded-3xl"
        >
          {/* Modal header */}
          <View className="relative shrink-0 overflow-hidden border-b border-gray-200 px-5 py-6 dark:border-gray-800 sm:px-7">
            <View className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-indigo-600/10" />

            <View className="relative flex-row items-start justify-between gap-4">
              <View className="flex-1">
                <View className="mb-3 flex-row items-center self-start gap-2 rounded-full bg-indigo-50 px-3 py-1.5 dark:bg-indigo-500/10">
                  <BookOpen size={14} color="#4F46E5" />
                  <Text className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    Competition guide
                  </Text>
                </View>

                <Text className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
                  How Seasons Work
                </Text>

                <Text className="mt-2 max-w-xl text-sm leading-6 text-gray-500 dark:text-white/50">
                  Everything you need to know about competing,
                  playing fixtures, climbing the leaderboard
                  and earning TRBC.
                </Text>
              </View>

              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close season guide"
                className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800"
              >
                <X size={20} color="#6B7280" />
              </Pressable>
            </View>
          </View>

          {/* Modal content */}
          <ScrollView
            style={{ flexGrow: 0, flexShrink: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingVertical: 24,
              paddingBottom: 32,
            }}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled
          >
            {/* Introduction */}
            <View>
              <View className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-500/20 dark:bg-indigo-500/[0.07]">
                <View className="flex-row items-center gap-2">
                  <Trophy size={20} color="#4F46E5" />
                  <Text className="font-bold text-indigo-600 dark:text-indigo-400">
                    Compete throughout a season
                  </Text>
                </View>

                <Text className="mt-3 text-sm leading-6 text-gray-600 dark:text-white/60">
                  A Head-to-Head Season is a scheduled competition
                  where registered players face assigned opponents
                  across multiple fixtures. Your results earn season
                  points, determine your leaderboard position and
                  influence your chance of receiving a TRBC reward
                  from the final prize pool.
                </Text>
              </View>
            </View>

            {/* How seasons work */}
            <View className="mt-8">
              <SectionHeading
                icon={<CalendarDays size={20} color="#4F46E5" />}
                title="How a season works"
                subtitle="From registration to the final leaderboard."
              />

              <View className="mt-5 gap-5">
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
              </View>
            </View>

            {/* Fixture structure */}
            <View className="mt-9">
              <SectionHeading
                icon={<Swords size={20} color="#4F46E5" />}
                title="Understanding your fixtures"
                subtitle="A fixture is your scheduled competition against another player."
              />

              <View className="mt-4 rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-800 dark:bg-gray-800/50">
                <View className="flex-row items-center gap-3">
                  <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-500/10">
                    <Gamepad2 size={20} color="#4F46E5" />
                  </View>

                  <View className="flex-1">
                    <Text className="font-semibold text-gray-900 dark:text-white">
                      Three rounds per fixture
                    </Text>
                    <Text className="mt-1 text-xs text-gray-500 dark:text-white/40">
                      One opponent. One selected game. Three rounds.
                    </Text>
                  </View>
                </View>

                <Text className="mt-4 text-sm leading-6 text-gray-600 dark:text-white/60">
                  Each season fixture consists of three rounds
                  using the same assigned game. The player who
                  wins more rounds wins the fixture. If both
                  players win the same number of rounds, the
                  fixture is a draw.
                </Text>

                <View className="mt-4 flex-row gap-2">
                  {["Round 1", "Round 2", "Round 3"].map((round) => (
                    <View
                      key={round}
                      className="flex-1 items-center rounded-xl border border-gray-200 bg-white px-2 py-3 dark:border-gray-700 dark:bg-gray-900"
                    >
                      <Text className="text-xs font-semibold text-gray-600 dark:text-white/60">
                        {round}
                      </Text>
                    </View>
                  ))}
                </View>

                <Text className="mt-4 text-xs leading-5 text-gray-500 dark:text-white/40">
                  Your total points across the three rounds are
                  recorded for leaderboard statistics, but they
                  do not break a tie in the number of rounds won.
                </Text>
              </View>
            </View>

            {/* Season points */}
            <View className="mt-9">
              <SectionHeading
                icon={<Trophy size={20} color="#4F46E5" />}
                title="How season points work"
                subtitle="Points are awarded for the final fixture result, not individual rounds."
              />

              <View className="mt-4 flex-row gap-3">
                <ResultCard
                  label="Win"
                  points="+3"
                  description="Season points"
                  variant="win"
                />

                <ResultCard
                  label="Draw"
                  points="+1"
                  description="Season points"
                  variant="draw"
                />

                <ResultCard
                  label="Loss"
                  points="0"
                  description="Season points"
                  variant="loss"
                />
              </View>

              <View className="mt-4 rounded-2xl border border-gray-200 p-4 dark:border-gray-800">
                <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                  What happens if you miss a fixture?
                </Text>

                <View className="mt-3 gap-3">
                  {[
                    {
                      title: "Neither player enters:",
                      text: "Both receive 1 point.",
                    },
                    {
                      title: "Only one player enters:",
                      text: "The player who enters receives 3 points.",
                    },
                    {
                      title: "Both enter but neither completes:",
                      text: "Both receive 1 point.",
                    },
                  ].map((item, index) => (
                    <View key={index} className="flex-row items-start gap-2">
                      <CheckCircle2
                        size={16}
                        color="#10B981"
                        style={{ marginTop: 4 }}
                      />
                      <Text className="flex-1 text-sm leading-6 text-gray-600 dark:text-white/60">
                        <Text className="font-bold text-gray-900 dark:text-white">
                          {item.title}
                        </Text>{" "}
                        {item.text}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>

            {/* Games */}
            <View className="mt-9">
              <SectionHeading
                icon={<Gamepad2 size={20} color="#4F46E5" />}
                title="The three games"
                subtitle="Every fixture is assigned one of these games."
              />

              <GameGuideCard
                icon={<Zap size={20} color="#4F46E5" />}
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

              <GameGuideCard
                icon={<Brain size={20} color="#9333EA" />}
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

              <GameGuideCard
                icon={<Eye size={20} color="#D97706" />}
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

              <View className="mt-4 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/50">
                <View className="flex-row items-center gap-2">
                  <Clock size={16} color="#6366F1" />
                  <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                    Difficulty and game timing
                  </Text>
                </View>

                <Text className="mt-2 text-xs leading-5 text-gray-500 dark:text-white/50">
                  Individual game difficulty controls the time
                  available for decisions and observations. The
                  exact timing depends on the game and its difficulty
                  level.
                </Text>
              </View>
            </View>

            {/* Leaderboard */}
            <View className="mt-9">
              <SectionHeading
                icon={<Trophy size={20} color="#4F46E5" />}
                title="How the leaderboard works"
                subtitle="Your position is determined by your season performance."
              />

              <View className="mt-4 gap-3">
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
                  <View
                    key={item.number}
                    className="flex-row gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-800"
                  >
                    <View className="h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-500/10">
                      <Text className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                        {item.number}
                      </Text>
                    </View>

                    <View className="flex-1">
                      <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                        {item.title}
                      </Text>

                      <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                        {item.text}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* Rewards */}
            <View className="mt-9">
              <SectionHeading
                icon={<Coins size={20} color="#4F46E5" />}
                title="Season rewards"
                subtitle="Your final position determines whether you qualify for a TRBC reward."
              />

              <View className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/20 dark:bg-amber-500/[0.06]">
                <View className="flex-row items-center gap-3">
                  <View className="h-11 w-11 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-500/10">
                    <Coins size={20} color="#D97706" />
                  </View>

                  <View className="flex-1">
                    <Text className="font-bold text-gray-900 dark:text-white">
                      Compete for the prize pool
                    </Text>

                    <Text className="mt-1 text-xs text-gray-500 dark:text-white/50">
                      Rewards are paid in TRBC.
                    </Text>
                  </View>
                </View>

                <Text className="mt-4 text-sm leading-6 text-gray-600 dark:text-white/60">
                  When the season ends and every fixture has
                  been settled, the final leaderboard is used
                  to determine the qualifying positions. The
                  configured reward structure determines how
                  the available prize pool is shared.
                </Text>

                <View className="mt-4 flex-row flex-wrap gap-2">
                  {[
                    ["2–3 players", "Top 2 rewarded"],
                    ["4–5 players", "Top 3 rewarded"],
                    ["6–9 players", "Top 4 rewarded"],
                    ["10–12 players", "Top 5 rewarded"],
                    ["13–16 players", "Top 6 rewarded"],
                    ["17–20 players", "Top 8 rewarded"],
                  ].map(([count, positions]) => (
                    <View
                      key={count}
                      className="w-[48%] flex-1 rounded-xl border border-amber-200/70 bg-white/70 p-3 dark:border-amber-500/10 dark:bg-gray-900/50"
                    >
                      <Text className="text-xs font-bold text-gray-900 dark:text-white">
                        {count}
                      </Text>
                      <Text className="mt-1 text-[11px] text-gray-500 dark:text-white/40">
                        {positions}
                      </Text>
                    </View>
                  ))}
                </View>

                <Text className="mt-4 text-xs leading-5 text-gray-500 dark:text-white/40">
                  A season with only one player does not qualify
                  for competitive prize distribution.
                </Text>
              </View>
            </View>

            {/* Important reminders */}
            <View className="mt-9">
              <SectionHeading
                icon={<Users size={20} color="#4F46E5" />}
                title="Important things to remember"
              />

              <View className="mt-4 gap-3">
                {[
                  "Register before the season starts and registration is locked.",
                  "Check your fixture schedule so you do not miss your entry window.",
                  "Every fixture uses its assigned game type for all three rounds.",
                  "A fixture win is worth 3 season points, regardless of the individual round scores.",
                  "Your leaderboard position depends on your overall season performance.",
                  "Final TRBC rewards are distributed after the season and its fixtures have been finalized.",
                ].map((item, index) => (
                  <View
                    key={index}
                    className="flex-row items-start gap-2.5"
                  >
                    <CheckCircle2
                      size={16}
                      color="#10B981"
                      style={{ marginTop: 4 }}
                    />
                    <Text className="flex-1 text-sm leading-6 text-gray-600 dark:text-white/60">
                      {item}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Final message */}
            <View className="mt-9 rounded-2xl bg-indigo-600 p-5">
              <View className="flex-row items-center gap-2">
                <Trophy size={20} color="#FFFFFF" />
                <Text className="font-bold text-white">
                  Ready to compete?
                </Text>
              </View>

              <Text className="mt-2 text-sm leading-6 text-white/80">
                Find a season, challenge your opponents, build
                your record and fight for the top of the
                leaderboard.
              </Text>
            </View>
          </ScrollView>

          {/* Modal footer */}
          <View className="shrink-0 border-t border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:px-7">
            <Pressable
              onPress={onClose}
              className="w-full items-center rounded-xl bg-indigo-600 px-5 py-3"
            >
              <Text className="text-sm font-semibold text-white">
                Got it, let's compete
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/*                                SEASONS PAGE                                */
/* -------------------------------------------------------------------------- */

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
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
          {/* Top navigation */}
          <View className="flex-row items-center justify-between gap-3">
            <Pressable
              onPress={back}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
            >
              <ArrowLeft size={20} color="#6B7280" />
            </Pressable>

            <View className="flex-1 flex-row items-center justify-end gap-2">
              <Pressable
                onPress={() => setShowGuide(true)}
                className="flex-row items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 dark:border-indigo-500/20 dark:bg-indigo-500/10"
              >
                <BookOpen size={16} color="#4F46E5" />
                <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                  Guide
                </Text>
              </Pressable>

              <Pressable
                onPress={() => push("/challenges/seasons/history")}
                className="flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-700 dark:bg-gray-800"
              >
                <History size={16} color="#6B7280" />
                <Text className="text-sm font-semibold text-gray-600 dark:text-white/60">
                  History
                </Text>
              </Pressable>

              <Pressable
                onPress={() => push("/challenges/seasons/create")}
                className="flex-row items-center gap-1 rounded-xl bg-indigo-600 px-3 py-2.5 sm:px-4"
              >
                <Plus size={16} color="#FFFFFF" />
                <Text className="text-sm font-semibold text-white">
                  Create
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Hero */}
          <View className="relative mt-6 overflow-hidden rounded-3xl border border-gray-200 bg-white px-5 py-8 dark:border-gray-800 dark:bg-gray-900 sm:px-8 sm:py-10">
            <View className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-indigo-500/10" />
            <View className="absolute -bottom-20 left-10 h-56 w-56 rounded-full bg-purple-500/10" />

            <View className="relative max-w-2xl">
              <View className="flex-row items-center gap-2">
                <Trophy size={16} color="#4F46E5" />
                <Text className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                  Head-to-Head Seasons
                </Text>
              </View>

              <Text className="mt-4 text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl">
                Compete. Climb. Earn TRBC.
              </Text>

              <Text className="mt-4 text-sm leading-6 text-gray-500 dark:text-white/45 sm:text-base">
                Join a season, play your scheduled head-to-head fixtures,
                climb the leaderboard and compete for the final reward pool.
              </Text>

              <Pressable
                onPress={() => push("/challenges/head-to-head")}
                className="mt-6 flex-row items-center gap-2 self-start"
              >
                <Swords size={16} color="#4F46E5" />
                <Text className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
                  Play an instant duel instead
                </Text>
                <ChevronRight size={16} color="#4F46E5" />
              </Pressable>
            </View>
          </View>

          {/* Seasons */}
          <View className="mt-8">
            <View className="mb-5 flex-row items-end justify-between">
              <View>
                <Text className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-white/30">
                  Available seasons
                </Text>

                <Text className="mt-1 text-xl font-semibold text-gray-900 dark:text-white">
                  Choose your competition
                </Text>
              </View>

              {!loading && seasons.length > 0 && (
                <Text className="text-xs text-gray-400 dark:text-white/30">
                  {seasons.length}{" "}
                  {seasons.length === 1 ? "season" : "seasons"}
                </Text>
              )}
            </View>

            {/* Loading */}
            {loading && (
              <View className="gap-4">
                {[1, 2, 3].map((item) => (
                  <View
                    key={item}
                    className="h-64 items-center justify-center rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-800"
                  >
                    <ActivityIndicator size="small" color="#6366F1" />
                  </View>
                ))}
              </View>
            )}

            {/* Error */}
            {!loading && error && (
              <View className="items-center rounded-3xl border border-red-200 bg-red-50 p-6 dark:border-red-500/15 dark:bg-red-500/[0.05]">
                <Text className="text-center text-sm text-red-600 dark:text-red-300">
                  {error}
                </Text>

                <Pressable
                  onPress={() => refetch()}
                  className="mt-4 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800"
                >
                  <Text className="text-sm font-medium text-gray-600 dark:text-white/70">
                    Try again
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Empty state */}
            {!loading && !error && seasons.length === 0 && (
              <View className="items-center rounded-3xl border border-gray-200 bg-white px-6 py-14 dark:border-gray-800 dark:bg-gray-900">
                <View className="h-14 w-14 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
                  <Trophy size={24} color="#9CA3AF" />
                </View>

                <Text className="mt-5 text-center text-lg font-semibold text-gray-900 dark:text-white">
                  No seasons available
                </Text>

                <Text className="mt-2 max-w-sm text-center text-sm leading-6 text-gray-500 dark:text-white/40">
                  There are no public head-to-head seasons available right
                  now. Check back later or create your own season.
                </Text>

                <Pressable
                  onPress={() => push("/challenges/seasons/create")}
                  className="mt-6 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3"
                >
                  <Plus size={16} color="#FFFFFF" />
                  <Text className="text-sm font-semibold text-white">
                    Create a season
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Season cards with ads after every 3 seasons */}
            {!loading && !error && seasons.length > 0 && (
              <View className="gap-4">
                {seasons.map((season, index) => (
                  <Fragment key={season.id}>
                    <SeasonCard
                      season={season}
                      onClick={() =>
                        push(`/challenges/seasons/${season.id}`)
                      }
                    />

                    {(index + 1) % 3 === 0 && (
                      <View className="w-full">
                        <ChallengeAd />
                      </View>
                    )}
                  </Fragment>
                ))}
              </View>
            )}
          </View>

          {/* Bottom ad */}
          <View className="my-6">
            <ChallengeAd />
          </View>

          {/* Footer hint */}
          <View className="mt-8 flex-row items-center justify-center gap-2">
            <Loader2 size={14} color="#9CA3AF" />
            <Text className="text-center text-xs text-gray-400 dark:text-white/20">
              Season fixtures and results are controlled by the server.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Season guide modal */}
      <SeasonGuideModal
        visible={showGuide}
        onClose={() => setShowGuide(false)}
      />
    </View>
  );
}