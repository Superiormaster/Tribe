"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  getPublicAds,
} from "@/lib/ads";

import type {
  Ad,
  AdLocation,
} from "@/lib/ads";

import AdRenderer from "./AdRenderer";

type AdSlotProps = {
  location: AdLocation;
  className?: string;
  limit?: number;
};

export default function AdSlot({
  location,
  className = "",
  limit = 1,
}: AdSlotProps) {
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadAds() {
      try {
        setLoading(true);

        const response = await getPublicAds(location);

        if (cancelled) return;

        setAds(
          response.results
            .filter((ad) => ad.location === location)
            .slice(0, Math.max(0, limit))
        );
      } catch (error) {
        console.error(
          `Failed to load ${location} advertisements:`,
          error
        );

        if (!cancelled) {
          setAds([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAds();

    return () => {
      cancelled = true;
    };
  }, [location, limit]);

  if (loading || ads.length === 0) {
    return null;
  }

  return (
    <div
      className={`w-full space-y-3 ${className}`}
      data-ad-location={location}
    >
      {ads.map((ad) => (
        <AdRenderer
          key={ad.id}
          ad={ad}
        />
      ))}
    </div>
  );
}