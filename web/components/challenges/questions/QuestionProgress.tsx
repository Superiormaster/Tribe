"use client";

interface QuestionProgressProps {
  current: number;
  total: number;
  answered?: number;
}

export default function QuestionProgress({
  current,
  total,
  answered = 0,
}: QuestionProgressProps) {
  const safeTotal = Math.max(0, total);
  const safeCurrent =
    safeTotal > 0 ? Math.min(Math.max(current, 1), safeTotal) : 0;

  const safeAnswered = Math.min(
    Math.max(answered, 0),
    safeTotal
  );

  const progress =
    safeTotal > 0 ? (safeCurrent / safeTotal) * 100 : 0;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-gray-900 dark:text-white">
          Question {safeCurrent} of {safeTotal}
        </p>

        <p className="text-xs text-gray-500 dark:text-gray-400">
          {safeAnswered}/{safeTotal} answered
        </p>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}