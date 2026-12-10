"use client";

import { useEffect, useState } from "react";

import type { QuizType } from "@/lib/challenges/questions";

interface QuizSetupModalProps {
  type: QuizType | null;
  open: boolean;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
  onCreate: (data: {
    difficulty: "easy" | "medium" | "hard";
    questionCount: number;
    topic: string;
  }) => void;
}

export default function QuizSetupModal({
  type,
  open,
  loading = false,
  error = null,
  onClose,
  onCreate,
}: QuizSetupModalProps) {
  const [difficulty, setDifficulty] = useState<
    "easy" | "medium" | "hard"
  >("medium");

  const [questionCount, setQuestionCount] =
    useState(10);

  const [topic, setTopic] = useState("");

  useEffect(() => {
    if (open) {
      setDifficulty("medium");
      setQuestionCount(10);
      setTopic("");
    }
  }, [open, type]);

  if (!open || !type) {
    return null;
  }

  const requiresTopic = type.type === "finance";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-gray-950/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-setup-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-t-3xl border border-gray-800 bg-gray-900 shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-gray-800 p-5 sm:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
              Quiz setup
            </p>

            <h2
              id="quiz-setup-title"
              className="mt-1 text-xl font-bold text-white"
            >
              {type.icon} {type.label}
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Customize your quiz before we generate it.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-xl text-gray-400 transition hover:bg-gray-800 hover:text-white disabled:opacity-50"
          >
            ×
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          {/* Difficulty */}
          <div>
            <label className="text-sm font-semibold text-gray-200">
              Difficulty
            </label>

            <div className="mt-3 grid grid-cols-3 gap-2">
              {(
                [
                  ["easy", "Easy"],
                  ["medium", "Medium"],
                  ["hard", "Hard"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  disabled={loading}
                  onClick={() => setDifficulty(value)}
                  className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                    difficulty === value
                      ? "border-indigo-500 bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500"
                      : "border-gray-700 bg-gray-800 text-gray-300 hover:border-gray-600 hover:bg-gray-750"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Number of questions */}
          <div>
            <label className="text-sm font-semibold text-gray-200">
              Number of questions
            </label>

            <div className="mt-3 grid grid-cols-4 gap-2">
              {[5, 10, 15, 20].map((count) => (
                <button
                  key={count}
                  type="button"
                  disabled={loading}
                  onClick={() => setQuestionCount(count)}
                  className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                    questionCount === count
                      ? "border-indigo-500 bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500"
                      : "border-gray-700 bg-gray-800 text-gray-300 hover:border-gray-600"
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          {/* Topic */}
          <div>
            <label
              htmlFor="quiz-topic"
              className="text-sm font-semibold text-gray-200"
            >
              Topic{" "}
              {!requiresTopic && (
                <span className="font-normal text-gray-500">
                  (optional)
                </span>
              )}
            </label>

            <input
              id="quiz-topic"
              type="text"
              value={topic}
              disabled={loading}
              onChange={(event) =>
                setTopic(event.target.value)
              }
              placeholder={
                requiresTopic
                  ? "e.g. Nigerian stocks"
                  : "e.g. African history"
              }
              className="mt-3 w-full rounded-xl border border-gray-700 bg-gray-800 px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60"
            />

            {requiresTopic && (
              <p className="mt-2 text-xs text-gray-500">
                Finance quizzes need a specific topic.
              </p>
            )}
          </div>

          {/* Generation error */}
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4"
            >
              <div className="flex items-start gap-3">
                <span className="text-lg">⚠️</span>
          
                <div>
                  <p className="text-sm font-semibold text-amber-400">
                    Quiz temporarily unavailable
                  </p>
          
                  <p className="mt-1 text-xs leading-5 text-amber-300/80">
                    {error}
                  </p>
                </div>
              </div>
            </div>
          )}
  
          {/* Action */}
          <button
            type="button"
            disabled={
              loading ||
              (requiresTopic && !topic.trim())
            }
            onClick={() =>
              onCreate({
                difficulty,
                questionCount,
                topic,
              })
            }
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Generating your quiz...
              </>
            ) : (
              <>
                Generate Quiz
                <span aria-hidden="true">→</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}