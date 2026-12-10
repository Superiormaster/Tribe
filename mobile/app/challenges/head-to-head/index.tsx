import { useState } from "react";

import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";

import ChallengeAd from "@/components/challenges/ChallengeAd";

import {
  ArrowRight,
  Brain,
  Gamepad2,
  Radio,
  Shuffle,
  Sparkles,
  Trophy,
  Users,
  X,
  BookOpen,
  Clock,
  Coins,
  Target,
  CheckCircle2,
  Bot,
} from "lucide-react-native";

import type { LucideIcon } from "lucide-react-native";

import type {
  HeadToHeadGameType,
} from "@/utils/types/challenges";


type GameConfig = {
  title: string;
  description: string;
  icon: LucideIcon;
  accent: string;
};


const GAME_CONFIG: Record<
  HeadToHeadGameType,
  GameConfig
> = {
  signal: {
    title: "Signal",
    description:
      "Reaction, timing and pattern recognition.",
    icon: Radio,
    accent: "bg-indigo-500/10",
  },

  memory: {
    title: "Memory",
    description:
      "Recall patterns and outplay your opponent.",
    icon: Brain,
    accent: "bg-violet-500/10",
  },

  shift: {
    title: "Shift",
    description:
      "Read the board. Plan your next move.",
    icon: Shuffle,
    accent: "bg-purple-500/10",
  },
};


const games = (
  Object.entries(GAME_CONFIG) as [
    HeadToHeadGameType,
    GameConfig,
  ][]
).map(([gameType, config]) => ({
  gameType,
  title: config.title,
  description: config.description,
  icon: config.icon,
  accent: config.accent,
}));


function RulePoint({
  children,
  color = "#6366F1",
}: {
  children: React.ReactNode;
  color?: string;
}) {
  return (
    <View className="flex-row items-start gap-2">
      <CheckCircle2
        size={16}
        color={color}
        style={{ marginTop: 2 }}
      />

      <Text className="flex-1 text-sm leading-6 text-gray-600 dark:text-white/60">
        {children}
      </Text>
    </View>
  );
}


function RuleSectionTitle({
  icon: Icon,
  title,
  subtitle,
  color = "#4F46E5",
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  color?: string;
}) {
  return (
    <View className="mb-3 flex-row items-center gap-3">
      <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/10">
        <Icon size={20} color={color} />
      </View>

      <View className="flex-1">
        <Text className="text-lg font-bold text-gray-900 dark:text-white">
          {title}
        </Text>

        <Text className="text-xs text-gray-500 dark:text-white/40">
          {subtitle}
        </Text>
      </View>
    </View>
  );
}


function RuleInfoCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
      <Text className="text-sm font-semibold text-gray-900 dark:text-white">
        {title}
      </Text>

      <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
        {children}
      </Text>
    </View>
  );
}


export default function HeadToHeadPage() {
  const { push } = useNavigation();

  const [showRules, setShowRules] = useState(false);

  const [selectedGameType, setSelectedGameType] =
    useState<HeadToHeadGameType | null>(null);

  const selectedGame = selectedGameType
    ? GAME_CONFIG[selectedGameType]
    : null;


  const openGameMode = (
    gameType: HeadToHeadGameType
  ) => {
    setSelectedGameType(gameType);
  };


  const closeGameMode = () => {
    setSelectedGameType(null);
  };


  const openPractice = () => {
    if (!selectedGameType) {
      return;
    }

    push(
      `/challenges/head-to-head/practice/create?game_type=${selectedGameType}`
    );

    closeGameMode();
  };


  const openPublicMatch = () => {
    if (!selectedGameType) {
      return;
    }

    push(
      `/challenges/head-to-head/create?game_type=${selectedGameType}`
    );

    closeGameMode();
  };


  const openCreatePage = (
    gameType: HeadToHeadGameType
  ) => {
    push(
      `/challenges/head-to-head/create?game_type=${gameType}`
    );
  };


  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 32,
          paddingBottom: 64,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-6xl">

          {/* Header */}
          <View className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white px-5 py-8 dark:border-gray-800 dark:bg-gray-900">

            <View className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-indigo-500/10" />

            <View className="absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-purple-500/10" />

            <View>

              <View className="mb-4 flex-row flex-wrap items-center justify-between gap-3">

                <View className="flex-row items-center gap-2">
                  <Gamepad2
                    size={16}
                    color="#4F46E5"
                  />

                  <Text className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-300">
                    Tribe Duels
                  </Text>
                </View>


                {/* How to Play */}
                <Pressable
                  onPress={() => setShowRules(true)}
                  className="flex-row items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 dark:border-indigo-500/20 dark:bg-indigo-500/10"
                >
                  <BookOpen
                    size={16}
                    color="#4F46E5"
                  />

                  <Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                    How to Play
                  </Text>
                </Pressable>

              </View>


              <Text className="max-w-2xl text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                Choose your battlefield.
              </Text>

              <Text className="mt-3 max-w-xl text-sm leading-6 text-gray-500 dark:text-white/50">
                Challenge another player in a fast head-to-head match.
                Choose your game, create your room and wait for an opponent.
              </Text>


              <View className="mt-6 flex-row flex-wrap gap-3">

                <View className="flex-row items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800">
                  <Users
                    size={14}
                    color="#4F46E5"
                  />

                  <Text className="text-xs text-gray-500 dark:text-white/60">
                    Public waiting rooms
                  </Text>
                </View>

                <View className="flex-row items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800">
                  <Trophy
                    size={14}
                    color="#4F46E5"
                  />

                  <Text className="text-xs text-gray-500 dark:text-white/60">
                    Head-to-head
                  </Text>
                </View>

              </View>
            </View>
          </View>


          {/* First Ad */}
          <View className="my-6">
            <ChallengeAd />
          </View>


          {/* Games */}
          <View className="mt-8">

            <View className="mb-4">
              <Text className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-white/35">
                Choose a game
              </Text>
            </View>


            <View className="gap-4">

              {games.map((game) => {
                const Icon = game.icon;

                return (
                  <Pressable
                    key={game.gameType}
                    onPress={() =>
                      openGameMode(game.gameType)
                    }
                    className="overflow-hidden rounded-3xl border border-gray-200 bg-white p-5 active:opacity-80 dark:border-gray-800 dark:bg-gray-900"
                  >
                    <View className="flex-row items-start justify-between">

                      <View className={`h-12 w-12 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 dark:border-indigo-500/20 dark:bg-indigo-500/10`}>
                        <Icon
                          size={24}
                          color="#4F46E5"
                        />
                      </View>

                      <ArrowRight
                        size={20}
                        color="#9CA3AF"
                      />

                    </View>


                    <Text className="mt-6 text-xl font-semibold text-gray-900 dark:text-white">
                      {game.title}
                    </Text>

                    <Text className="mt-2 text-sm leading-6 text-gray-500 dark:text-white/45">
                      {game.description}
                    </Text>


                    <View className="mt-5 flex-row items-center gap-2">
                      <Text className="text-sm font-medium text-indigo-600 dark:text-indigo-300">
                        Choose game mode
                      </Text>

                      <ArrowRight
                        size={16}
                        color="#4F46E5"
                      />
                    </View>

                  </Pressable>
                );
              })}

            </View>
          </View>


          {/* Second Ad */}
          <View className="my-6">
            <ChallengeAd />
          </View>


          {/* Create room */}
          {games.length > 0 && (
            <View className="mt-8">

              <View className="relative overflow-hidden rounded-3xl border border-indigo-200 bg-indigo-50 p-6 dark:border-indigo-500/20 dark:bg-indigo-500/[0.09]">

                <View className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-indigo-500/10" />

                <View>

                  <View className="flex-row items-center gap-2">
                    <Sparkles
                      size={16}
                      color="#4F46E5"
                    />

                    <Text className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-300">
                      Create a room
                    </Text>
                  </View>


                  <Text className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
                    Ready for a challenge?
                  </Text>

                  <Text className="mt-2 text-sm leading-6 text-gray-500 dark:text-white/45">
                    Choose a game, review the entry fee and create a public
                    waiting room for another player to join.
                  </Text>


                  <Pressable
                    onPress={() =>
                      openGameMode("signal")
                    }
                    className="mt-6 min-h-12 flex-row items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 active:opacity-80"
                  >
                    <Text className="text-sm font-semibold text-white">
                      Create a room
                    </Text>

                    <ArrowRight
                      size={16}
                      color="#FFFFFF"
                    />
                  </Pressable>

                </View>
              </View>
            </View>
          )}

        </View>
      </ScrollView>


      {/* GAME MODE SELECTION MODAL */}
      <Modal
        visible={Boolean(selectedGameType && selectedGame)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeGameMode}
      >
        <View className="flex-1 justify-center bg-black/70 px-4 py-6">

          <Pressable
            className="absolute inset-0"
            onPress={closeGameMode}
          />

          {selectedGame && (
            <View className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-900">

              {/* Close */}
              <Pressable
                onPress={closeGameMode}
                accessibilityLabel="Close game mode selection"
                className="absolute right-4 top-4 z-10 h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800"
              >
                <X
                  size={20}
                  color="#6B7280"
                />
              </Pressable>


              {/* Header */}
              <View className="items-center">

                <View className="h-16 w-16 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 dark:border-indigo-500/20 dark:bg-indigo-500/10">
                  {(() => {
                    const Icon = selectedGame.icon;

                    return (
                      <Icon
                        size={32}
                        color="#4F46E5"
                      />
                    );
                  })()}
                </View>


                <Text className="mt-5 text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-300">
                  {selectedGame.title}
                </Text>

                <Text className="mt-2 text-center text-2xl font-bold text-gray-900 dark:text-white">
                  How do you want to play?
                </Text>

                <Text className="mt-2 text-center text-sm leading-6 text-gray-500 dark:text-white/45">
                  Choose whether to practise against Tribe Bot
                  or compete with another player.
                </Text>

              </View>


              {/* Practice */}
              <Pressable
                onPress={openPractice}
                className="mt-7 flex-row items-center gap-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 active:opacity-80 dark:border-indigo-500/20 dark:bg-indigo-500/[0.07]"
              >
                <View className="h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-600">
                  <Bot
                    size={24}
                    color="#FFFFFF"
                  />
                </View>

                <View className="min-w-0 flex-1">
                  <Text className="font-semibold text-gray-900 dark:text-white">
                    Practice with Bot
                  </Text>

                  <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/45">
                    Improve your skills against Tribe Practice Bot.
                    No entry fee or competitive rewards.
                  </Text>
                </View>

                <ArrowRight
                  size={20}
                  color="#4F46E5"
                />
              </Pressable>


              {/* Public match */}
              <Pressable
                onPress={openPublicMatch}
                className="mt-3 flex-row items-center gap-4 rounded-2xl border border-gray-200 bg-gray-50 p-4 active:opacity-80 dark:border-gray-700 dark:bg-gray-800"
              >
                <View className="h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
                  <Users
                    size={24}
                    color="#4F46E5"
                  />
                </View>

                <View className="min-w-0 flex-1">
                  <Text className="font-semibold text-gray-900 dark:text-white">
                    Play with Someone
                  </Text>

                  <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/45">
                    Create a public room and compete against
                    another Tribe player.
                  </Text>
                </View>

                <ArrowRight
                  size={20}
                  color="#9CA3AF"
                />
              </Pressable>


              <Pressable
                onPress={closeGameMode}
                className="mt-5 w-full items-center rounded-xl px-4 py-3"
              >
                <Text className="text-sm font-medium text-gray-500 dark:text-white/40">
                  Cancel
                </Text>
              </Pressable>

            </View>
          )}
        </View>
      </Modal>


      {/* HOW TO PLAY MODAL */}
      <Modal
        visible={showRules}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setShowRules(false)}
      >
        <View className="flex-1 justify-center bg-black/70 px-3 py-6">

          <View className="mx-auto max-h-[90%] w-full max-w-2xl flex-1 overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">

            {/* Modal Header */}
            <View className="shrink-0 border-b border-gray-200 bg-indigo-50 px-5 py-5 dark:border-gray-800 dark:bg-indigo-500/10">

              <View className="flex-row items-start justify-between gap-4">

                <View className="flex-1">

                  <View className="mb-2 flex-row items-center gap-2">
                    <BookOpen
                      size={16}
                      color="#4F46E5"
                    />

                    <Text className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-300">
                      Tribe Duels Guide
                    </Text>
                  </View>

                  <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                    How to Play
                  </Text>

                  <Text className="mt-1 text-sm text-gray-500 dark:text-white/50">
                    Everything you need to know before challenging another player.
                  </Text>

                </View>


                <Pressable
                  onPress={() => setShowRules(false)}
                  accessibilityLabel="Close instructions"
                  className="h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
                >
                  <X
                    size={20}
                    color="#6B7280"
                  />
                </Pressable>

              </View>
            </View>


            {/* Modal Content */}
            <ScrollView
              className="flex-1"
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingVertical: 24,
              }}
              showsVerticalScrollIndicator={true}
            >

              {/* Introduction */}
              <View className="mb-7 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/[0.07]">

                <View className="flex-row items-start gap-3">
                  <Trophy
                    size={20}
                    color="#4F46E5"
                  />

                  <View className="flex-1">
                    <Text className="font-semibold text-gray-900 dark:text-white">
                      What are Tribe Duels?
                    </Text>

                    <Text className="mt-1 text-sm leading-6 text-gray-600 dark:text-white/60">
                      Tribe Duels lets two players compete against each other
                      in a series of quick games. Choose a game, create a public
                      room, set your entry fee and wait for another player to join.
                      Both players compete for the prize pool.
                    </Text>
                  </View>
                </View>
              </View>


              {/* SIGNAL */}
              <View className="mb-7">

                <RuleSectionTitle
                  icon={Radio}
                  title="1. Signal"
                  subtitle="Think fast. Find the answer."
                />

                <Text className="text-sm leading-6 text-gray-600 dark:text-white/60">
                  Signal is a reasoning puzzle game. You and your opponent
                  receive a puzzle and must figure out the correct answer
                  before time runs out.
                </Text>

                <View className="mt-3 gap-2">
                  <RulePoint>
                    Solve puzzles involving sequences, patterns, relationships,
                    classification and logical deduction.
                  </RulePoint>

                  <RulePoint>
                    You can request up to three clues to help you solve the puzzle.
                  </RulePoint>

                  <RulePoint>
                    Each clue costs points: the first costs 1 point, the second
                    costs 2 points and the third costs 3 points.
                  </RulePoint>

                  <RulePoint>
                    A correct answer earns up to 10 points, minus the total
                    cost of the clues you used.
                  </RulePoint>
                </View>

                <View className="mt-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-800/70">
                  <Text className="text-xs font-semibold text-gray-800 dark:text-white">
                    Important
                  </Text>

                  <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                    You get only one final answer submission. An incorrect
                    answer earns zero points, so think carefully before submitting.
                  </Text>
                </View>

              </View>


              <View className="mb-7 border-t border-gray-200 dark:border-gray-800" />


              {/* MEMORY */}
              <View className="mb-7">

                <RuleSectionTitle
                  icon={Brain}
                  title="2. Memory"
                  subtitle="Observe. Remember. Find the changes."
                  color="#8B5CF6"
                />

                <Text className="text-sm leading-6 text-gray-600 dark:text-white/60">
                  Memory tests how well you can observe and remember details.
                  You are shown a board containing different symbols and colours.
                  Pay close attention because some positions will change.
                </Text>

                <View className="mt-3 gap-2">
                  <RulePoint color="#8B5CF6">
                    Study the original board during the observation period.
                  </RulePoint>

                  <RulePoint color="#8B5CF6">
                    A new board appears with some positions changed.
                  </RulePoint>

                  <RulePoint color="#8B5CF6">
                    Identify the exact positions where symbols or colours changed.
                  </RulePoint>

                  <RulePoint color="#8B5CF6">
                    You must submit the exact number of changed positions.
                    Duplicate positions are not allowed.
                  </RulePoint>
                </View>

                <View className="mt-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-800/70">
                  <Text className="text-xs font-semibold text-gray-800 dark:text-white">
                    Scoring
                  </Text>

                  <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                    You earn 10 points if every changed position is correct.
                    An incomplete or incorrect selection earns zero points.
                    Speed does not give you extra points.
                  </Text>
                </View>

              </View>


              <View className="mb-7 border-t border-gray-200 dark:border-gray-800" />


              {/* SHIFT */}
              <View className="mb-7">

                <RuleSectionTitle
                  icon={Shuffle}
                  title="3. Shift"
                  subtitle="Make smart decisions. Manage your energy."
                  color="#9333EA"
                />

                <Text className="text-sm leading-6 text-gray-600 dark:text-white/60">
                  Shift is a strategic decision-making game. You and your
                  opponent make choices across several turns. Every decision
                  affects your position, energy and potential score.
                </Text>

                <View className="mt-3 gap-3">

                  <RuleInfoCard title="A — Conservative">
                    A safer move. You gain energy and earn safe points,
                    but your position moves backwards.
                  </RuleInfoCard>

                  <RuleInfoCard title="B — Balanced">
                    Maintain your position and energy. Your points depend
                    on your position and the current pressure.
                  </RuleInfoCard>

                  <RuleInfoCard title="C — Aggressive">
                    Move forward and spend energy. If your advantage is
                    strong enough, you earn a bigger reward. Otherwise,
                    you may earn fewer points.
                  </RuleInfoCard>

                </View>

                <View className="mt-3 gap-2">
                  <RulePoint color="#9333EA">
                    Each player makes one decision per turn.
                  </RulePoint>

                  <RulePoint color="#9333EA">
                    The game environment changes depending on the choices
                    made by both players.
                  </RulePoint>

                  <RulePoint color="#9333EA">
                    Your final score is the total points earned across all turns.
                  </RulePoint>
                </View>

              </View>


              <View className="mb-7 border-t border-gray-200 dark:border-gray-800" />


              {/* MATCH RULES */}
              <View className="mb-7">

                <View className="mb-3 flex-row items-center gap-2">
                  <Trophy
                    size={20}
                    color="#D97706"
                  />

                  <Text className="text-lg font-bold text-gray-900 dark:text-white">
                    How the match is decided
                  </Text>
                </View>

                <View className="gap-3">
                  <Text className="text-sm leading-6 text-gray-600 dark:text-white/60">
                    A match consists of a configured number of rounds.
                    Each round produces a winner or a draw.
                  </Text>

                  <Text className="text-sm leading-6 text-gray-600 dark:text-white/60">
                    The player who wins the most rounds wins the match.
                    Your total points across different rounds do not determine
                    the overall match winner.
                  </Text>

                  <Text className="text-sm leading-6 text-gray-600 dark:text-white/60">
                    If both players win the same number of rounds, the match
                    ends in a draw.
                  </Text>
                </View>

              </View>


              {/* TIMEOUT */}
              <View className="mb-7 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/[0.06]">

                <View className="flex-row items-center gap-2">
                  <Clock
                    size={20}
                    color="#D97706"
                  />

                  <Text className="flex-1 font-semibold text-gray-900 dark:text-white">
                    What happens if time runs out?
                  </Text>
                </View>

                <View className="mt-3 gap-2">
                  <Text className="text-xs leading-5 text-gray-600 dark:text-white/60">
                    If a match times out, a winner can only be determined
                    after at least two rounds have been completed.
                  </Text>

                  <Text className="text-xs leading-5 text-gray-600 dark:text-white/60">
                    If fewer than two rounds are completed, the match ends
                    without a winner.
                  </Text>

                  <Text className="text-xs leading-5 text-gray-600 dark:text-white/60">
                    If at least two rounds are completed, the player with
                    more round wins can still win the match.
                  </Text>
                </View>

              </View>


              {/* TRBC SETTLEMENT */}
              <View className="mb-2">

                <View className="mb-3 flex-row items-center gap-2">
                  <Coins
                    size={20}
                    color="#059669"
                  />

                  <Text className="text-lg font-bold text-gray-900 dark:text-white">
                    Entry fees and rewards
                  </Text>
                </View>

                <View className="gap-3">

                  <RuleInfoCard title="Match winner">
                    The winner receives the entire prize pool, which
                    consists of both players' entry fees.
                  </RuleInfoCard>

                  <RuleInfoCard title="Completed draw">
                    If all planned rounds are completed and the match
                    ends in a draw, each player receives their own
                    entry fee back.
                  </RuleInfoCard>

                  <RuleInfoCard title="Timeout without a winner">
                    If the match times out without producing a winner,
                    neither player receives a refund or the prize pool.
                  </RuleInfoCard>

                  <RuleInfoCard title="Room expires before an opponent joins">
                    If nobody joins your waiting room and it expires,
                    your entry fee is refunded.
                  </RuleInfoCard>

                </View>

              </View>


              {/* Final Reminder */}
              <View className="mt-6 rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/70">

                <View className="flex-row items-start gap-2">
                  <Target
                    size={20}
                    color="#4F46E5"
                  />

                  <Text className="flex-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                    <Text className="font-bold text-gray-800 dark:text-white">
                      Play smart.
                    </Text>{" "}
                    Understand the rules, watch your timer and make your
                    decisions carefully. Your performance determines
                    whether you win the round and ultimately the match.
                  </Text>
                </View>

              </View>

            </ScrollView>


            {/* Modal Footer */}
            <View className="shrink-0 border-t border-gray-200 bg-white px-5 py-4 dark:border-gray-800 dark:bg-gray-900">

              <Pressable
                onPress={() => setShowRules(false)}
                className="items-center rounded-xl bg-indigo-600 px-5 py-3 active:opacity-80"
              >
                <Text className="text-sm font-semibold text-white">
                  Got it, let's play
                </Text>
              </Pressable>

            </View>

          </View>
        </View>
      </Modal>

    </View>
  );
}