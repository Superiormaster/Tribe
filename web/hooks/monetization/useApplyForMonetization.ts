"use client";

import { useState } from "react";

import { applyForMonetization } from "@/utils/monetization/services/monetization";

export function useApplyForMonetization() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function submitApplication() {
    if (submitting) {
      return false;
    }

    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const result = await applyForMonetization();

      setMessage(result.detail);

      return true;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit your application."
      );

      return false;
    } finally {
      setSubmitting(false);
    }
  }

  return {
    submitting,
    error,
    message,
    submitApplication,
  };
}