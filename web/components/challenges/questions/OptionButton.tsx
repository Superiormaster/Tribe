"use client";

import type { ChallengeOption } from "@/utils/types/challenges";

interface OptionButtonProps {
  option: ChallengeOption;
  index: number;
  selected?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

const optionLetters = ["A", "B", "C", "D", "E", "F"];

export default function OptionButton({
  option,
  index,
  selected = false,
  disabled = false,
  onClick,
}: OptionButtonProps) {
  const letter = optionLetters[index] ?? String(index + 1);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`group flex w-full items-center gap-3 rounded-xl border p-4 text-left transition ${
        selected
          ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/30"
          : "border-gray-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-gray-700 dark:bg-gray-900 dark:hover:border-indigo-600 dark:hover:bg-indigo-950/20"
      } ${
        disabled
          ? "cursor-not-allowed opacity-60"
          : "cursor-pointer"
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold transition ${
          selected
            ? "bg-indigo-600 text-white dark:bg-indigo-500"
            : "bg-gray-100 text-gray-600 group-hover:bg-indigo-100 group-hover:text-indigo-700 dark:bg-gray-800 dark:text-gray-300 dark:group-hover:bg-indigo-950/50 dark:group-hover:text-indigo-400"
        }`}
      >
        {letter}
      </span>

      <span
        className={`min-w-0 flex-1 text-sm font-medium sm:text-base ${
          selected
            ? "text-indigo-900 dark:text-indigo-100"
            : "text-gray-800 dark:text-gray-200"
        }`}
      >
        {option.text}
      </span>

      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
          selected
            ? "border-indigo-600 dark:border-indigo-500"
            : "border-gray-300 dark:border-gray-600"
        }`}
        aria-hidden="true"
      >
        {selected && (
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-600 dark:bg-indigo-500" />
        )}
      </span>
    </button>
  );
}