"use client";

import { useCallback, useEffect, useState } from "react";

import {
  getPremium,
  updateCreatorPremium,
  publishCreatorPremium,
} from "@/lib/premium/api";

import type {
  CreatorPremium,
} from "@/lib/premium/types";

interface UseCreatorPremiumResult {
  premium: CreatorPremium | null;

  loading: boolean;
  saving: boolean;
  publishing: boolean;

  error: string | null;

  refresh: () => Promise<void>;

  update: (
    data: Partial<CreatorPremium>
  ) => Promise<CreatorPremium | null>;

  publish: () => Promise<CreatorPremium | null>;
}

export function useCreatorPremium(
  premiumId: number | null
): UseCreatorPremiumResult {
  const [premium, setPremium] =
    useState<CreatorPremium | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [publishing, setPublishing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!premiumId) {
      setPremium(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result =
        await getPremium(premiumId);

      setPremium(result);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load premium content.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, [premiumId]);

  const update = useCallback(
    async (
      data: Partial<CreatorPremium>
    ): Promise<CreatorPremium | null> => {
      if (!premiumId) {
        return null;
      }

      setSaving(true);
      setError(null);

      try {
        const result =
          await updateCreatorPremium(
            premiumId,
            data
          );

        setPremium(result);

        return result;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to update premium content.";

        setError(message);

        return null;
      } finally {
        setSaving(false);
      }
    },
    [premiumId]
  );

  const publish = useCallback(
    async (): Promise<CreatorPremium | null> => {
      if (!premiumId) {
        return null;
      }

      setPublishing(true);
      setError(null);

      try {
        const result =
          await publishCreatorPremium(
            premiumId
          );

        setPremium(result);

        return result;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to publish premium content.";

        setError(message);

        return null;
      } finally {
        setPublishing(false);
      }
    },
    [premiumId]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    premium,
    loading,
    saving,
    publishing,
    error,
    refresh,
    update,
    publish,
  };
}