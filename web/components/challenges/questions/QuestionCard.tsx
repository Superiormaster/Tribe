"use client";

import type { ChallengeQuestion } from "@/utils/types/challenges";
import OptionButton from "./OptionButton";

interface QuestionCardProps {
  question: ChallengeQuestion;
  selectedOption: number | null;
  disabled?: boolean;
  onSelect: (optionId: number) => void;
}

export default function QuestionCard({
  question,
  selectedOption,
  disabled = false,
  onSelect,
}: QuestionCardProps) {
  const sortedOptions = [...question.options].sort(
    (a, b) => a.order - b.order
  );

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Question
          </p>

          <h2 className="mt-2 text-lg font-semibold leading-7 text-gray-900 dark:text-white sm:text-xl">
            {question.question}
          </h2>
        </div>

        <div className="shrink-0 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400">
          {question.points}{" "}
          {question.points === 1 ? "point" : "points"}
        </div>
      </div>

      {question.time_limit_seconds !== null && (
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
          Time limit: {question.time_limit_seconds}s
        </p>
      )}

      <div className="mt-6 space-y-3">
        {sortedOptions.map((option, index) => (
          <OptionButton
            key={option.id}
            option={option}
            index={index}
            selected={selectedOption === option.id}
            disabled={disabled}
            onClick={() => onSelect(option.id)}
          />
        ))}
      </div>
    </section>
  );
}