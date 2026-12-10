"use client";

import type { ChallengeAnswerResult } from "@/utils/types/challenges";

interface AnswerFeedbackProps {
  result: ChallengeAnswerResult | null;
  visible?: boolean;
  correctOptionText?: string | null;
  onContinue?: () => void;
}

export default function AnswerFeedback({
  result,
  visible = true,
  correctOptionText,
  onContinue,
}: AnswerFeedbackProps) {
  if (!visible || !result) {
    return null;
  }

  const isCorrect = result.is_correct;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="answer-feedback-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-gray-800 bg-gray-900 shadow-2xl">
        <div
          className={`p-6 text-center ${
            isCorrect
              ? "bg-emerald-500/10"
              : "bg-red-500/10"
          }`}
        >
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full text-3xl font-bold ${
              isCorrect
                ? "bg-emerald-500/15 text-emerald-400"
                : "bg-red-500/15 text-red-400"
            }`}
          >
            {isCorrect ? "✓" : "×"}
          </div>

          <h2
            id="answer-feedback-title"
            className={`mt-4 text-xl font-bold ${
              isCorrect
                ? "text-emerald-400"
                : "text-red-400"
            }`}
          >
            {isCorrect
              ? "Correct answer!"
              : "Not quite"}
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            {Number(result.points_awarded) > 0
              ? `You earned ${result.points_awarded} ${
                  result.points_awarded === 1
                    ? "point"
                    : "points"
                }.`
              : "No points were awarded for this answer."}
          </p>
        </div>

        <div className="p-6">
          {!isCorrect &&
            correctOptionText && (
              <div className="rounded-2xl border border-gray-800 bg-gray-950 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Correct answer
                </p>

                <p className="mt-1 text-sm font-semibold text-white">
                  {correctOptionText}
                </p>
              </div>
            )}

          {result.explanation && (
            <div className="mt-4 rounded-2xl border border-gray-800 bg-gray-950 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Explanation
              </p>

              <p className="mt-2 text-sm leading-6 text-gray-300">
                {result.explanation}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onContinue}
            className="mt-6 w-full rounded-xl bg-indigo-600 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-gray-900"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}