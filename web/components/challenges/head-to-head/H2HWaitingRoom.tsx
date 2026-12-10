"use client";

import {
  Clock3,
  MessageCircle,
  ShieldCheck,
  Wifi,
} from "lucide-react";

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
    <div className="w-full space-y-4">

      {/* Waiting status */}
      <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-6 text-center">

        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-500/10">
          <Clock3 className="h-7 w-7 text-blue-500" />
        </div>

        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          {heading}
        </h2>

        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          {description}{" "}
          <span className="font-semibold text-gray-900 dark:text-white">
            {displayName}
          </span>{" "}
          {isShift ? "to submit their decision." : "to finish."}
        </p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-400">
          <span className="h-2 w-2 animate-pulse rounded-full bg-blue-500" />
          {waitingLabel}
        </div>

        <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
          {isShift
            ? "The next turn will become available when both players have submitted their decisions."
            : "The next round will begin automatically when both players have completed this round."}
        </p>
      </div>

      {/* Opponent status */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">

        <div className="flex items-center justify-between gap-3">

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
              <ShieldCheck className="h-5 w-5 text-gray-500" />
            </div>

            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {displayName}
              </p>

              <p className="text-xs text-gray-500 dark:text-gray-400">
                {opponentOnline ? "Online" : "Currently offline"}
              </p>
            </div>
          </div>

          <div
            className={`flex items-center gap-1.5 text-xs font-medium ${
              opponentOnline
                ? "text-green-500"
                : "text-gray-400"
            }`}
          >
            <Wifi className="h-4 w-4" />
            {opponentOnline ? "Connected" : "Offline"}
          </div>

        </div>
      </div>

      {/* Reserved opponent conversation area */}
      <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">

        <div className="flex items-center gap-2 border-b border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
          <MessageCircle className="h-4 w-4 text-gray-500" />

          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
            Opponent conversation
          </h3>

          <span className="ml-auto rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400">
            Coming soon
          </span>
        </div>

        <div className="flex min-h-[150px] flex-col items-center justify-center px-5 py-6 text-center">

          <MessageCircle className="mb-3 h-8 w-8 text-gray-300 dark:text-gray-700" />

          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Chat with your opponent
          </p>

          <p className="mt-1 max-w-xs text-xs text-gray-500 dark:text-gray-400">
            You'll be able to communicate with your opponent here during your match.
          </p>

        </div>

        <div className="border-t border-gray-200 p-3 dark:border-gray-800">
          <div className="flex items-center gap-2">

            <div className="flex-1 rounded-lg bg-gray-100 px-3 py-2.5 text-xs text-gray-400 dark:bg-gray-800">
              Messaging is not available yet...
            </div>

            <button
              type="button"
              disabled
              aria-label="Send message"
              className="rounded-lg bg-blue-600/40 px-4 py-2.5 text-xs font-semibold text-white opacity-50"
            >
              Send
            </button>

          </div>
        </div>

      </div>

    </div>
  );
}