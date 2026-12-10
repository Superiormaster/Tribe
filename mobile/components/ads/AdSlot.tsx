import {
  useEffect,
  useState,
} from "react";

import {
  View,
} from "react-native";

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
      } catch (error: unknown) {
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
    <View
      className={`w-full ${className}`}
      accessibilityLabel={`${location} advertisements`}
    >
      {ads.map((ad) => (
        <View key={ad.id} className="mb-3 w-full">
          <AdRenderer ad={ad} />
        </View>
      ))}
    </View>
  );
}