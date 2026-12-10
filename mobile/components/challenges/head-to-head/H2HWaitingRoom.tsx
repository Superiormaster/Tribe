import {
  Clock3,
  MessageCircle,
  ShieldCheck,
  Wifi,
} from "lucide-react-native";

import { Pressable, Text, View } from "react-native";

type H2HWaitingRoomProps = {
  opponentName?: string | null;
  opponentOnline?: boolean;
  roundNumber: number;
  roundType?: string;
};

export default function H2HWaitingRoom({
  opponentName,
  opponentOnline = false,
  roundNumber,
  roundType,
}: H2HWaitingRoomProps) {
  const displayName = opponentName || "Your opponent";

  const isShift = roundType === "shift";

  const heading = isShift
    ? `Decision ${roundNumber} submitted`
    : `Round ${roundNumber} completed`;

  const description = isShift
    ? "You've submitted your decision. You're waiting for"
    : "You've finished this round. You're now waiting for";

  const waitingLabel = isShift
    ? "Waiting for opponent's decision"
    : "Waiting for opponent";

  return (
    <View className="w-full gap-4">
      {/* Waiting status */}
      <View className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-6">
        <View className="mb-4 h-14 w-14 items-center justify-center self-center rounded-full bg-blue-500/10">
          <Clock3 size={28} color="#3B82F6" />
        </View>

        <Text className="text-center text-xl font-bold text-gray-900 dark:text-white">
          {heading}
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
          {description}{" "}
          <Text className="font-semibold text-gray-900 dark:text-white">
            {displayName}
          </Text>{" "}
          {isShift ? "to submit their decision." : "to finish."}
        </Text>

        <View className="mt-5 flex-row items-center self-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-2">
          <View className="h-2 w-2 rounded-full bg-blue-500" />

          <Text className="text-sm font-medium text-blue-600 dark:text-blue-400">
            {waitingLabel}
          </Text>
        </View>

        <Text className="mt-4 text-center text-xs text-gray-500 dark:text-gray-400">
          {isShift
            ? "The next turn will become available when both players have submitted their decisions."
            : "The next round will begin automatically when both players have completed this round."}
        </Text>
      </View>

      {/* Opponent status */}
      <View className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1 flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
              <ShieldCheck size={20} color="#6B7280" />
            </View>

            <View className="flex-1">
              <Text
                numberOfLines={1}
                className="text-sm font-semibold text-gray-900 dark:text-white"
              >
                {displayName}
              </Text>

              <Text className="text-xs text-gray-500 dark:text-gray-400">
                {opponentOnline ? "Online" : "Currently offline"}
              </Text>
            </View>
          </View>

          <View
            className={`flex-row items-center gap-1.5 ${
              opponentOnline ? "text-green-500" : "text-gray-400"
            }`}
          >
            <Wifi
              size={16}
              color={opponentOnline ? "#22C55E" : "#9CA3AF"}
            />

            <Text
              className={`text-xs font-medium ${
                opponentOnline ? "text-green-500" : "text-gray-400"
              }`}
            >
              {opponentOnline ? "Connected" : "Offline"}
            </Text>
          </View>
        </View>
      </View>

      {/* Reserved opponent conversation area */}
      <View className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
        <View className="flex-row items-center gap-2 border-b border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
          <MessageCircle size={16} color="#6B7280" />

          <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200">
            Opponent conversation
          </Text>

          <View className="ml-auto rounded-full bg-gray-200 px-2 py-0.5 dark:bg-gray-800">
            <Text className="text-[10px] font-medium text-gray-600 dark:text-gray-400">
              Coming soon
            </Text>
          </View>
        </View>

        <View className="min-h-[150px] items-center justify-center px-5 py-6">
          <MessageCircle
            size={32}
            color="#D1D5DB"
          />

          <Text className="mt-3 text-sm font-medium text-gray-700 dark:text-gray-300">
            Chat with your opponent
          </Text>

          <Text className="mt-1 max-w-xs text-center text-xs text-gray-500 dark:text-gray-400">
            You'll be able to communicate with your opponent here during your match.
          </Text>
        </View>

        <View className="border-t border-gray-200 p-3 dark:border-gray-800">
          <View className="flex-row items-center gap-2">
            <View className="flex-1 rounded-lg bg-gray-100 px-3 py-2.5 dark:bg-gray-800">
              <Text className="text-xs text-gray-400">
                Messaging is not available yet...
              </Text>
            </View>

            <Pressable
              disabled
              accessibilityLabel="Send message"
              className="rounded-lg bg-blue-600/40 px-4 py-2.5 opacity-50"
            >
              <Text className="text-xs font-semibold text-white">
                Send
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}