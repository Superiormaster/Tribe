"use client";

import { Loader2, Send, ShieldCheck } from "lucide-react";

type H2HActionPanelProps = {
  disabled?: boolean;
  submitting?: boolean;
  label?: string;
  description?: string;
  actionLabel?: string;
  onSubmit?: () => void;
  children?: React.ReactNode;
};

export default function H2HActionPanel({
  disabled = false,
  submitting = false,
  label = "Your move",
  description = "Submit your decision when you're ready.",
  actionLabel = "Submit move",
  onSubmit,
  children,
}: H2HActionPanelProps) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900 sm:p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
          <ShieldCheck className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-gray-900 dark:text-white">
            {label}
          </p>

          <p className="mt-0.5 text-[10px] leading-4 text-gray-500 dark:text-white/30">
            {description}
          </p>
        </div>
      </div>

      {children && (
        <div className="mt-3">
          {children}
        </div>
      )}

      {onSubmit && (
        <button
          type="button"
          onClick={onSubmit}
          disabled={disabled || submitting}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Sending...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              {actionLabel}
            </>
          )}
        </button>
      )}
    </div>
  );
}