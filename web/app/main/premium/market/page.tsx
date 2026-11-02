"use client";

import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import AppLink from "@/components/AppLink";
import { apiRequest } from "@/utils/api";
import type { CreatorPremium } from "@/lib/premium/types";

import {
  Crown,
  LockKeyhole,
  RefreshCw,
  Store,
  PackageOpen,
} from "lucide-react";

type AccessStatus =
  | "checking"
  | "has_access"
  | "no_access"
  | "error";

interface PaginatedPremiumResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: CreatorPremium[];
}

export default function CreatorPremiumMarketPage() {
  const [products, setProducts] = useState<CreatorPremium[]>([]);
  const [accessStatuses, setAccessStatuses] = useState<
    Record<number, AccessStatus>
  >({});

  const [nextPage, setNextPage] = useState<string | null>(
    "api/wallets/creator-premium/?page=1"
  );

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

        if (typeof data?.has_access !== "boolean") {
          throw new Error("Unexpected access-check response.");
        }

        setAccessStatuses((previous) => ({
          ...previous,
          [premiumId]: data.has_access
            ? "has_access"
            : "no_access",
        }));
      } catch (err) {
        console.error(
          `Could not check access for product ${premiumId}:`,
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

  const loadProducts = useCallback(
    async (reset = false) => {
      if (loading) return;

      const requestedPage = reset
        ? "api/wallets/creator-premium/?page=1"
        : nextPage;

      if (!requestedPage) return;

      try {
        setLoading(true);
        setError(null);

        const response = await apiRequest(requestedPage);

        const pageData: PaginatedPremiumResponse =
          Array.isArray(response)
            ? {
                count: response.length,
                next: null,
                previous: null,
                results: response,
              }
            : response;

        const incomingProducts = Array.isArray(pageData.results)
          ? pageData.results
          : [];

        setProducts((previous) => {
          if (reset) return incomingProducts;

          const existingIds = new Set(
            previous.map((product) => product.id)
          );

          return [
            ...previous,
            ...incomingProducts.filter(
              (product) => !existingIds.has(product.id)
            ),
          ];
        });

        setNextPage(pageData.next);

        // Check access for each newly received product.
        const newStatuses: Record<number, AccessStatus> = {};

        incomingProducts.forEach((product) => {
          newStatuses[product.id] = "checking";
        });

        setAccessStatuses((previous) => ({
          ...previous,
          ...newStatuses,
        }));

        await Promise.all(
          incomingProducts.map((product) =>
            checkProductAccess(product.id)
          )
        );
      } catch (err) {
        console.error("Failed to load premium marketplace:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load premium products."
        );
      } finally {
        setLoading(false);
        setInitialLoading(false);
      }
    },
    [loading, nextPage, checkProductAccess]
  );

  useEffect(() => {
    loadProducts(true);
    // Load the first page when the component mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasProducts = products.length > 0;

  return (
    <main className="min-h-screen bg-gray-50 pb-14 dark:bg-gray-900">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
            <Store className="h-6 w-6" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">
              Creator Premium Market
            </h1>

            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Discover premium products from Tribe creators.
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        {/* Error */}
        {error ? (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
            <p className="text-sm text-red-700 dark:text-red-300">
              {error}
            </p>

            <button
              type="button"
              onClick={() => loadProducts(!hasProducts)}
              disabled={loading}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>
          </div>
        ) : null}

        {/* Initial loading */}
        {initialLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="aspect-[16/9] animate-pulse bg-gray-200 dark:bg-gray-800" />

                <div className="space-y-3 p-5">
                  <div className="h-5 w-2/3 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-4 w-full animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-10 w-full animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {/* Empty state */}
        {!initialLoading && !error && !hasProducts ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-900">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              <PackageOpen className="h-7 w-7" />
            </div>

            <h2 className="mt-5 text-lg font-semibold text-gray-900 dark:text-white">
              No premium products yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-gray-600 dark:text-gray-400">
              Published creator premium products will appear here.
            </p>
          </div>
        ) : null}

        {/* Product grid */}
        {hasProducts ? (
          <>
            <div className="mb-5">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Explore products
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {products.length} products loaded
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((premium) => {
                const videoUrl =
                  premium.video_media?.original_url || null;

                const videoThumbnail =
                  premium.video_media?.thumbnail_url || null;

                const coverUrl =
                  premium.cover_media?.thumbnail_url ||
                  premium.cover_media?.original_url ||
                  premium.cover_image ||
                  null;

                const accessStatus =
                  accessStatuses[premium.id] || "checking";

                const formattedPrice = Number(
                  premium.price || 0
                ).toLocaleString();

                return (
                  <article
                    key={premium.id}
                    className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
                  >
                    {/* Product media: video OR image */}
                    <div className="aspect-[16/9] overflow-hidden bg-gray-100 dark:bg-gray-800">
                      {videoUrl ? (
                        <video
                          src={videoUrl}
                          poster={videoThumbnail || undefined}
                          controls
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                      ) : coverUrl ? (
                        <img
                          src={coverUrl}
                          alt={premium.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Crown className="h-9 w-9 text-gray-400" />
                        </div>
                      )}
                    </div>

                    <div className="p-5">
                      {/* Creator */}
                      <p className="mb-2 text-xs text-gray-500 dark:text-gray-400">
                        By{" "}
                        <AppLink
                          href={`/main/premium/creator/${encodeURIComponent(
                            premium.creator_username || ""
                          )}/premium`}
                          className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          @{premium.creator_username || "creator"}
                        </AppLink>
                      </p>

                      {/* Title */}
                      <h3 className="line-clamp-2 text-base font-bold text-gray-900 dark:text-white">
                        {premium.title}
                      </h3>

                      <p className="mt-1 text-xs capitalize text-gray-500 dark:text-gray-400">
                        {premium.premium_type}
                      </p>

                      {/* Description */}
                      {premium.description ? (
                        <p className="mt-3 line-clamp-3 text-sm leading-6 text-gray-600 dark:text-gray-400">
                          {premium.description}
                        </p>
                      ) : null}

                      {/* Price */}
                      <div className="mt-5 border-t border-gray-100 pt-4 dark:border-gray-800">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Price
                        </p>

                        <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
                          {premium.currency} {formattedPrice}
                        </p>

                        <div className="mt-4">
                          {accessStatus === "checking" ? (
                            <button
                              type="button"
                              disabled
                              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gray-200 px-4 py-3 text-sm font-semibold text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                            >
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              Checking access
                            </button>
                          ) : null}

                          {accessStatus === "has_access" ? (
                            <AppLink
                              href={`/main/premium/creator/detail/${premium.id}`}
                              className="block w-full rounded-xl bg-indigo-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-indigo-700"
                            >
                              View product
                            </AppLink>
                          ) : null}

                          {accessStatus === "no_access" ? (
                            <AppLink
                              href={`/main/premium/creator/checkout/${premium.id}`}
                              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                            >
                              <LockKeyhole className="h-4 w-4" />
                              Buy premium
                            </AppLink>
                          ) : null}

                          {accessStatus === "error" ? (
                            <button
                              type="button"
                              onClick={() =>
                                checkProductAccess(premium.id)
                              }
                              className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                            >
                              <RefreshCw className="h-4 w-4" />
                              Retry access check
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Load more */}
            <div className="mt-10 flex flex-col items-center">
              {nextPage ? (
                <button
                  type="button"
                  onClick={() => loadProducts(false)}
                  disabled={loading}
                  className="inline-flex min-w-44 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    "Load more"
                  )}
                </button>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  You've reached the end of the marketplace.
                </p>
              )}
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}