"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock3 } from "lucide-react";

type H2HTimerProps = {
  durationSeconds: number;
  startedAt?: string | null;
  running?: boolean;
  onExpire?: () => void;
  className?: string;
};

function getRemainingSeconds(
  durationSeconds: number,
  startedAt?: string | null
) {
  if (!startedAt) {
    return durationSeconds;
  }

  const started = new Date(startedAt).getTime();

  if (Number.isNaN(started)) {
    return durationSeconds;
  }

  const elapsed = Math.floor(
    (Date.now() - started) / 1000
  );

  return Math.max(0, durationSeconds - elapsed);
}

export default function H2HTimer({
  durationSeconds,
  startedAt,
  running = true,
  onExpire,
  className = "",
}: H2HTimerProps) {
  const initial = useMemo(
    () => getRemainingSeconds(durationSeconds, startedAt),
    [durationSeconds, startedAt]
  );

  const [remaining, setRemaining] = useState(initial);

  useEffect(() => {
    setRemaining(
      getRemainingSeconds(durationSeconds, startedAt)
    );
  }, [durationSeconds, startedAt]);

  useEffect(() => {
    if (!running || remaining <= 0) {
      return;
    }

    const interval = window.setInterval(() => {
      setRemaining((current) => {
        if (current <= 1) {
          window.clearInterval(interval);
          onExpire?.();
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [running, onExpire, remaining]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  const isUrgent = remaining <= 10;
  const isWarning = remaining <= 30;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 ${
        isUrgent
          ? "border-red-200 bg-red-50 text-red-600 dark:border-red-400/20 dark:bg-red-400/[0.08] dark:text-red-300"
          : isWarning
            ? "border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-400/15 dark:bg-amber-400/[0.06] dark:text-amber-300"
            : "border-gray-200 bg-gray-50 text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white/65"
      } ${className}`}
    >
      <Clock3
        className={`h-3.5 w-3.5 ${
          isUrgent ? "animate-pulse" : ""
        }`}
      />

      <span className="font-mono text-sm font-bold tabular-nums tracking-wider">
        {minutes.toString().padStart(2, "0")}:
        {seconds.toString().padStart(2, "0")}
      </span>
    </div>
  );
}