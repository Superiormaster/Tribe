"use client";

import React from "react";
import type { PremiumSubscription } from "@/lib/premium/types";

interface PremiumSubscriptionStatusProps {
  subscription: PremiumSubscription | null;
  hasPremium?: boolean;
  loading?: boolean;
  cancelling?: boolean;
  onCancel?: () => void | Promise<void>;
  className?: string;
}

function formatDate(value?: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function getStatusLabel(status: string): string {
  switch (status) {
    case "active":
      return "Active";
    case "cancelled":
      return "Cancelled";
    case "expired":
      return "Expired";
    case "past_due":
      return "Payment overdue";
    default:
      return status.replaceAll("_", " ");
  }
}

function getStatusClasses(status: string): string {
  switch (status) {
    case "active":
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300";
    case "cancelled":
      return "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300";
    case "expired":
      return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300";
    case "past_due":
      return "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300";
    default:
      return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
  }
}

export default function PremiumSubscriptionStatus({
  subscription,
  hasPremium,
  loading = false,
  cancelling = false,
  onCancel,
  className = "",
}: PremiumSubscriptionStatusProps) {
  if (loading) {
    return (
      <section
        aria-label="Loading subscription"
        className={`
          animate-pulse rounded-2xl border border-gray-200
          bg-white p-5 dark:border-gray-800 dark:bg-gray-900
          ${className}
        `}
      >
        <div className="mb-4 h-5 w-40 rounded bg-gray-200 dark:bg-gray-700" />
        <div className="mb-3 h-4 w-56 rounded bg-gray-200 dark:bg-gray-700" />
        <div className="h-4 w-36 rounded bg-gray-200 dark:bg-gray-700" />
      </section>
    );
  }

  if (!subscription) {
    return (
      <section
        className={`
          rounded-2xl border border-gray-200 bg-white p-5
          dark:border-gray-800 dark:bg-gray-900
          ${className}
        `}
      >
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">
          Tribe Premium
        </h2>

        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          You don’t currently have a Tribe Premium subscription.
        </p>
      </section>
    );
  }

  const status = subscription.status;
  const isActive = status === "active";
  const shouldShowCancel = isActive && Boolean(onCancel);

  return (
    <section
      className={`
        rounded-2xl border border-gray-200 bg-white p-5
        dark:border-gray-800 dark:bg-gray-900
        ${className}
      `}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            Your subscription
          </p>

          <h2 className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
            {subscription.plan.name}
          </h2>
        </div>

        <span
          className={`
            rounded-full px-3 py-1 text-xs font-semibold
            ${getStatusClasses(status)}
          `}
        >
          {getStatusLabel(status)}
        </span>
      </div>

      {subscription.plan.description ? (
        <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400">
          {subscription.plan.description}
        </p>
      ) : null}

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Plan price
          </p>

          <p className="mt-1 text-base font-bold text-gray-900 dark:text-white">
            {subscription.plan.currency}{" "}
            {Number(subscription.plan.price).toLocaleString()}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Billed {subscription.plan.billing_period}
          </p>
        </div>

        <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Started on
          </p>

          <p className="mt-1 text-base font-semibold text-gray-900 dark:text-white">
            {formatDate(subscription.started_at)}
          </p>
        </div>

        <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Current period
          </p>

          <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
            {formatDate(subscription.current_period_start)}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            to {formatDate(subscription.current_period_end)}
          </p>
        </div>

        {subscription.cancelled_at ? (
          <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Cancelled on
            </p>

            <p className="mt-1 text-base font-semibold text-gray-900 dark:text-white">
              {formatDate(subscription.cancelled_at)}
            </p>
          </div>
        ) : null}
      </div>

      {status === "cancelled" ? (
        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm leading-5 text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
          Your subscription is marked as cancelled. Check the period end
          date above for the end of the current billing period.
        </p>
      ) : null}

      {status === "past_due" ? (
        <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm leading-5 text-red-700 dark:bg-red-900/20 dark:text-red-300">
          Your subscription has a payment issue. Please review your
          payment details.
        </p>
      ) : null}

      {shouldShowCancel ? (
        <button
          type="button"
          onClick={onCancel}
          disabled={cancelling}
          className="
            mt-5 w-full rounded-xl border border-red-200 px-4 py-3
            text-sm font-semibold text-red-600 transition
            hover:bg-red-50
            focus:outline-none focus:ring-2 focus:ring-red-500
            disabled:cursor-not-allowed disabled:opacity-60
            dark:border-red-900 dark:text-red-400
            dark:hover:bg-red-950/40
          "
        >
          {cancelling ? "Cancelling..." : "Cancel subscription"}
        </button>
      ) : null}

      {hasPremium === false && isActive ? (
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
          Your subscription is marked active, but Premium access is
          currently reported as unavailable. Refresh your subscription
          details or contact support if this continues.
        </p>
      ) : null}
    </section>
  );
}