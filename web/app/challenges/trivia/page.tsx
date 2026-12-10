"use client";

import AppLink from '@/components/AppLink';
import { useCallback, useEffect, useState } from "react";
import { useNavigation } from "@/utils/useNavigation";

import {
  createQuiz,
  getQuizTypes,
  type QuizType,
} from "@/lib/challenges/questions";

import QuizSetupModal from "@/components/challenges/questions/QuizSetupModal";

const fallbackIcons: Record<string, string> = {
  trivia: "🧠",
  news: "📰",
  entertainment: "🎬",
  tech: "💻",
  finance: "💰",
  general: "🌎",
};

const typeGradients: Record<string, string> = {
  trivia:
    "from-indigo-500/10 via-indigo-500/5 to-transparent",
  news:
    "from-blue-500/10 via-blue-500/5 to-transparent",
  entertainment:
    "from-pink-500/10 via-pink-500/5 to-transparent",
  tech:
    "from-cyan-500/10 via-cyan-500/5 to-transparent",
  finance:
    "from-emerald-500/10 via-emerald-500/5 to-transparent",
  general:
    "from-amber-500/10 via-amber-500/5 to-transparent",
};

export default function TriviaGamesPage() {
  const [types, setTypes] = useState<QuizType[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { push } = useNavigation();

  const [selectedType, setSelectedType] =
    useState<QuizType | null>(null);

  const loadTypes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getQuizTypes();

      setTypes(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load quiz types."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTypes();
  }, [loadTypes]);

  const handleCreateQuiz = async ({
    difficulty,
    questionCount,
    topic,
  }: {
    difficulty: "easy" | "medium" | "hard";
    questionCount: number;
    topic: string;
  }) => {
    if (!selectedType || creating) {
      return;
    }
  
    try {
      setCreating(true);
      setCreateError(null);
      setError(null);
  
      const quiz = await createQuiz({
        challenge_type: selectedType.type,
        difficulty,
        question_count: questionCount,
        topic: topic.trim(),
      });
  
      setSelectedType(null);
  
      push(
        `/challenges/trivia/${quiz.challenge.id}`
      );
  
    } catch (err) {
      console.error("Quiz creation failed:", err);
  
      setCreateError(
        "We couldn't generate your quiz right now. Please check your connection and try again shortly."
      );
  
    } finally {
      setCreating(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <AppLink
            href="/challenges"
            className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
          >
            <span aria-hidden="true">←</span>
            All Challenges
          </AppLink>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 flex items-center gap-3">
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-2xl dark:bg-indigo-950/50"
                  aria-hidden="true"
                >
                  🧠
                </span>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                    Tribe Games
                  </p>

                  <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
                    Trivia Games
                  </h1>
                </div>
              </div>

              <p className="text-sm leading-6 text-gray-600 dark:text-gray-400 sm:text-base">
                Choose a quiz category and Tribe will generate a
                fresh solo challenge for you. Answer each question,
                earn points, and see your result at the end.
              </p>
            </div>

            <AppLink
              href="/challenges/stats"
              className="inline-flex w-fit items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-indigo-300 hover:text-indigo-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-indigo-700 dark:hover:text-indigo-400"
            >
              My Stats
            </AppLink>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-red-700 dark:text-red-400">
                  Something went wrong
                </p>

                <p className="mt-1 text-sm text-red-600 dark:text-red-500">
                  {error}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void loadTypes()}
                className="shrink-0 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Section heading */}
        <div className="mb-4">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Choose your quiz
          </h2>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Pick a category to generate your challenge.
          </p>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-48 animate-pulse rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
              />
            ))}
          </div>
        ) : types.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-3 text-4xl">🧠</div>

            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              No quiz types available
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
              Quiz categories are currently unavailable.
              Please try again shortly.
            </p>

            <button
              type="button"
              onClick={() => void loadTypes()}
              className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {types.map((type) => {
              const icon =
                type.icon ||
                fallbackIcons[type.type] ||
                "🧠";

              const gradient =
                typeGradients[type.type] ||
                typeGradients.trivia;

              return (
                <button
                  key={type.type}
                  type="button"
                  disabled={creating}
                  onClick={() => setSelectedType(type)}
                  className="group text-left"
                >
                  <div
                    className={`relative h-full overflow-hidden rounded-2xl border border-gray-200 bg-gradient-to-br ${gradient} bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-700`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-2xl shadow-sm dark:bg-gray-800">
                        {icon}
                      </div>

                      <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                        Solo
                      </span>
                    </div>

                    <div className="mt-5">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                        {type.label}
                      </h3>

                      <p className="mt-2 min-h-[48px] text-sm leading-6 text-gray-500 dark:text-gray-400">
                        {type.description}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-gray-200/70 pt-4 dark:border-gray-800">
                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        Generate quiz
                      </span>

                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white transition group-hover:translate-x-0.5 dark:bg-indigo-500">
                        →
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Setup modal */}
      <QuizSetupModal
        type={selectedType}
        open={selectedType !== null}
        loading={creating}
        error={createError}
        onClose={() => {
          if (!creating) {
            setSelectedType(null);
            setCreateError(null);
          }
        }}
        onCreate={handleCreateQuiz}
      />
    </main>
  );
}