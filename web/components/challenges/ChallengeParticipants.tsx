"use client";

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
    hasMaximum && safeCurrent >= (maximum as number);

  return (
    <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
          Participants
        </p>

        <span
          className={`text-xs font-semibold ${
            isFull
              ? "text-red-600 dark:text-red-400"
              : "text-gray-600 dark:text-gray-300"
          }`}
        >
          {safeCurrent.toLocaleString()}
          {hasMaximum
            ? ` / ${maximum?.toLocaleString()}`
            : ""}
        </span>
      </div>

      {hasMaximum && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
          <div
            className={`h-full rounded-full transition-all ${
              isFull
                ? "bg-red-500"
                : "bg-indigo-600 dark:bg-indigo-500"
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      )}

      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        {isFull
          ? "Challenge is full"
          : hasMaximum
            ? `${Math.max(
                0,
                (maximum as number) - safeCurrent
              ).toLocaleString()} spots remaining`
            : "Open participation"}
      </p>
    </div>
  );
}