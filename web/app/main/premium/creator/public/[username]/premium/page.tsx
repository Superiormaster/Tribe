"use client";

import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import AppLink from "@/components/AppLink";
import { useNavigation } from "@/utils/useNavigation";

import { apiRequest } from "@/utils/api";
import type { CreatorPremium } from "@/lib/premium/types";

import {
  Crown,
  ArrowLeft,
  PackageOpen,
  LockKeyhole,
  RefreshCw,
} from "lucide-react";

interface CreatorPremiumPageProps {
  params: Promise<{
    username: string;
  }>;
}

type AccessStatus =
  | "checking"
  | "has_access"
  | "no_access"
  | "error";

export default function CreatorPublicPremiumPage({
  params,
}: CreatorPremiumPageProps) {
  const [username, setUsername] = useState("");
  const [premiums, setPremiums] = useState<CreatorPremium[]>([]);
  const [accessStatuses, setAccessStatuses] = useState<
    Record<number, AccessStatus>
  >({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { back } = useNavigation();

  // Resolve the username from the route.
  useEffect(() => {
    let cancelled = false;

    const loadParams = async () => {
      try {
        const resolvedParams = await params;

        if (!cancelled) {
          setUsername(
            decodeURIComponent(resolvedParams.username)
          );
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load this creator's page.");
          setLoading(false);
        }
      }
    };

    loadParams();

    return () => {
      cancelled = true;
    };
  }, [params]);

  // Check whether the current user can access a product.
  const checkProductAccess = useCallback(
    async (premiumId: number) => {
      setAccessStatuses((previous) => ({
        ...previous,
        [premiumId]: "checking",
      }));

      try {
        const data = await apiRequest(
          `api/wallets/creator-premium/${premiumId}/access/`
        );

        const hasAccess =
          data?.has_access ??
          data?.hasAccess ??
          data?.has_purchased ??
          data?.access;

        if (typeof hasAccess !== "boolean") {
          throw new Error(
            "The access endpoint returned an unexpected response."
          );
        }

        setAccessStatuses((previous) => ({
          ...previous,
          [premiumId]: hasAccess
            ? "has_access"
            : "no_access",
        }));
      } catch (err) {
        console.error(
          `Failed to check access for premium product ${premiumId}:`,
          err
        );

        setAccessStatuses((previous) => ({
          ...previous,
          [premiumId]: "error",
        }));
      }
    },
    []
  );

  // Load published products for this creator.
  const loadPremiums = useCallback(async () => {
    if (!username) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await apiRequest(
        `api/wallets/creator-premium/?creator=${encodeURIComponent(
          username
        )}`
      );

      const products: CreatorPremium[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : [];

      setPremiums(products);

      // Initialize access states.
      const initialStatuses: Record<number, AccessStatus> = {};

      products.forEach((premium) => {
        initialStatuses[premium.id] = "checking";
      });

      setAccessStatuses(initialStatuses);

      // Check access for all products in parallel.
      await Promise.all(
        products.map((premium) =>
          checkProductAccess(premium.id)
        )
      );
    } catch (err) {
      console.error(
        "Failed to load creator premium products:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load this creator's premium products."
      );
    } finally {
      setLoading(false);
    }
  }, [username, checkProductAccess]);

  useEffect(() => {
    loadPremiums();
  }, [loadPremiums]);

  const creatorName =
    premiums[0]?.creator_username || username;

  return (
    <main className="min-h-screen bg-gray-50 mb-14 dark:bg-gray-900">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={back}
            aria-label="Go back"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Crown className="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />

              <h1 className="truncate text-lg font-bold text-gray-900 dark:text-white">
                Creator Premium
              </h1>
            </div>

            {username ? (
              <p className="mt-0.5 truncate text-sm text-gray-500 dark:text-gray-400">
                @{username}
              </p>
            ) : null}
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Creator heading */}
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
              <Crown className="h-6 w-6" />
            </div>

            <div className="min-w-0">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {creatorName}
              </h2>

              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                Explore this creator's premium products.
              </p>
            </div>
          </div>
        </div>

        {/* Loading error */}
        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
            <p className="text-sm leading-6 text-red-700 dark:text-red-300">
              {error}
            </p>

            <button
              type="button"
              onClick={loadPremiums}
              className="mt-4 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        ) : null}

        {/* Loading skeletons */}
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="aspect-[16/8] animate-pulse bg-gray-200 dark:bg-gray-800" />

                <div className="space-y-3 p-5">
                  <div className="h-5 w-2/3 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

                  <div className="h-4 w-full animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

                  <div className="h-4 w-1/2 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

                  <div className="h-10 w-full animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {/* Empty state */}
        {!loading && !error && premiums.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-900">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              <PackageOpen className="h-7 w-7" />
            </div>

            <h3 className="mt-5 text-lg font-semibold text-gray-900 dark:text-white">
              No premium products yet
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">
              This creator has not published any premium
              products yet.
            </p>
          </div>
        ) : null}

        {/* Product list */}
        {!loading && !error && premiums.length > 0 ? (
          <section>
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  Premium products
                </h3>

                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                  {premiums.length}{" "}
                  {premiums.length === 1
                    ? "product"
                    : "products"}{" "}
                  available
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {premiums.map((premium) => {
                const videoUrl =
                  premium.video_media?.original_url || null;

                const videoThumbnail =
                  premium.video_media?.thumbnail_url || null;

                const coverUrl =
                  premium.cover_media?.thumbnail_url ||
                  premium.cover_media?.original_url ||
                  premium.cover_image ||
                  null;

                const hasVideo = Boolean(videoUrl);
                const hasCover = Boolean(coverUrl);

                const formattedPrice = Number(
                  premium.price || 0
                ).toLocaleString();

                const accessStatus =
                  accessStatuses[premium.id] || "checking";

                const canView =
                  accessStatus === "has_access";

                const checkingAccess =
                  accessStatus === "checking";

                const accessCheckFailed =
                  accessStatus === "error";

                return (
                  <article
                    key={premium.id}
                    className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
                  >
                    {/* Product media */}
                    <div className="aspect-[16/8] overflow-hidden bg-gray-100 dark:bg-gray-800">
                      {hasVideo ? (
                        <video
                          src={videoUrl ?? undefined}
                          poster={videoThumbnail ?? undefined}
                          controls
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                      ) : hasCover ? (
                        <img
                          src={coverUrl ?? undefined}
                          alt={premium.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Crown className="h-8 w-8 text-gray-400" />
                        </div>
                      )}
                    </div>

                    <div className="p-5">
                      {/* Product title and badge */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                            {premium.title}
                          </h3>

                          <p className="mt-1 text-xs capitalize text-gray-500 dark:text-gray-400">
                            {premium.premium_type}
                          </p>
                        </div>

                        <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400">
                          Premium
                        </span>
                      </div>

                      {/* Description */}
                      {premium.description ? (
                        <p className="mt-3 line-clamp-3 text-sm leading-6 text-gray-600 dark:text-gray-400">
                          {premium.description}
                        </p>
                      ) : null}

                      {/* Price and access action */}
                      <div className="mt-5 border-t border-gray-100 pt-4 dark:border-gray-800">
                        <div className="flex items-end justify-between gap-3">
                          <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              Price
                            </p>

                            <p className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                              {premium.currency} {formattedPrice}
                            </p>
                          </div>

                          {/* Access is being checked */}
                          {checkingAccess ? (
                            <button
                              type="button"
                              disabled
                              className="inline-flex items-center gap-2 rounded-xl bg-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                            >
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              Checking
                            </button>
                          ) : null}

                          {/* User already has access */}
                          {canView ? (
                            <AppLink
                              href={`/main/premium/creator/detail/${premium.id}`}
                              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                            >
                              View product
                            </AppLink>
                          ) : null}

                          {/* User does not have access */}
                          {accessStatus === "no_access" ? (
                            <AppLink
                              href={`/main/premium/creator/checkout/${premium.id}`}
                              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                            >
                              <LockKeyhole className="h-4 w-4" />
                              Buy premium
                            </AppLink>
                          ) : null}

                          {/* Access check failed */}
                          {accessCheckFailed ? (
                            <button
                              type="button"
                              onClick={() =>
                                checkProductAccess(premium.id)
                              }
                              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                            >
                              <RefreshCw className="h-4 w-4" />
                              Retry
                            </button>
                          ) : null}
                        </div>

                        {accessCheckFailed ? (
                          <p className="mt-3 text-xs leading-5 text-red-600 dark:text-red-400">
                            We couldn't verify your access.
                            Please try again.
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}