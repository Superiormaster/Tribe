import { Text, View } from "react-native";

interface ChallengeParticipantsProps {
  current: number;
  maximum?: number | null;
}

export default function ChallengeParticipants({
  current,
  maximum = null,
}: ChallengeParticipantsProps) {
  const safeCurrent = Math.max(0, current);

  const hasMaximum =
    maximum !== null &&
    maximum !== undefined &&
    maximum > 0;

  const percentage = hasMaximum
    ? Math.min(100, (safeCurrent / maximum) * 100)
    : 0;

  const isFull =
    hasMaximum && safeCurrent >= maximum;

  const remaining = hasMaximum
    ? Math.max(0, maximum - safeCurrent)
    : 0;

  return (
    <View className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="text-xs font-medium text-gray-500 dark:text-gray-400">
          Participants
        </Text>

        <Text
          className={[
            "text-xs font-semibold",
            isFull
              ? "text-red-600 dark:text-red-400"
              : "text-gray-600 dark:text-gray-300",
          ].join(" ")}
        >
          {safeCurrent.toLocaleString()}
          {hasMaximum
            ? ` / ${maximum.toLocaleString()}`
            : ""}
        </Text>
      </View>

      {hasMaximum && (
        <View className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
          <View
            className={[
              "h-full rounded-full",
              isFull
                ? "bg-red-500"
                : "bg-indigo-600 dark:bg-indigo-500",
            ].join(" ")}
            style={{
              width: `${percentage}%`,
            }}
          />
        </View>
      )}

      <Text className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        {isFull
          ? "Challenge is full"
          : hasMaximum
            ? `${remaining.toLocaleString()} spots remaining`
            : "Open participation"}
      </Text>
    </View>
  );
}