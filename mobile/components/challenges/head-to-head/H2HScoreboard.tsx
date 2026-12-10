import type { HeadToHeadMatch } from "@/utils/types/challenges";

import { Text, View } from "react-native";

import H2HPlayerCard from "./H2HPlayerCard";

type H2HScoreboardProps = {
  match: HeadToHeadMatch;

  currentUserId?: number | null;

  playerOneName?: string | null;
  playerOneUsername?: string | null;
  playerOneAvatarUrl?: string | null;

  playerTwoName?: string | null;
  playerTwoUsername?: string | null;
  playerTwoAvatarUrl?: string | null;

  opponentOnline?: boolean;
};

export default function H2HScoreboard({
  match,
  currentUserId,

  playerOneName,
  playerOneUsername,
  playerOneAvatarUrl,

  playerTwoName,
  playerTwoUsername,
  playerTwoAvatarUrl,

  opponentOnline,
}: H2HScoreboardProps) {
  const playerOneIsCurrent =
    currentUserId !== null &&
    currentUserId !== undefined &&
    match.player_one === currentUserId;

  const playerTwoIsCurrent =
    currentUserId !== null &&
    currentUserId !== undefined &&
    match.player_two === currentUserId;

  const playerOneWon =
    match.winner !== null &&
    match.winner === match.player_one;

  const playerTwoWon =
    match.winner !== null &&
    match.winner === match.player_two;

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-center">
        <View className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 dark:border-gray-700 dark:bg-gray-800">
          <Text className="text-[9px] font-semibold uppercase tracking-[2px] text-gray-400 dark:text-white/25">
            Match #{match.id}
          </Text>
        </View>
      </View>

      <View className="flex-row items-stretch gap-2">
        <View className="flex-1">
          <H2HPlayerCard
            name={playerOneName}
            username={playerOneUsername}
            avatarUrl={playerOneAvatarUrl}
            score={match.player_one_score}
            isCurrentUser={playerOneIsCurrent}
            isWinner={playerOneWon}
            online={playerOneIsCurrent ? undefined : opponentOnline}
            position="left"
          />
        </View>

        <View className="items-center justify-center px-0.5">
          <View className="h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
            <Text className="text-[9px] font-bold uppercase tracking-wider text-gray-400 dark:text-white/25">
              VS
            </Text>
          </View>
        </View>

        <View className="flex-1">
          <H2HPlayerCard
            name={playerTwoName}
            username={playerTwoUsername}
            avatarUrl={playerTwoAvatarUrl}
            score={match.player_two_score}
            isCurrentUser={playerTwoIsCurrent}
            isWinner={playerTwoWon}
            online={playerTwoIsCurrent ? undefined : opponentOnline}
            position="right"
          />
        </View>
      </View>
    </View>
  );
}