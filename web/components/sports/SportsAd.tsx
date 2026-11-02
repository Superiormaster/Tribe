"use client";

import { useEffect, useState } from "react";
import { fetchPublicSportsAds } from "@/utils/api";
import TribeAdCard, {
  SerializedAd,
} from "@/components/advertising/TribeAdCard";

interface AdsResponse {
  success?: boolean;
  ads?: SerializedAd[];
}

interface SportsAdProps {
  label?: string;
  className?: string;
  minHeight?: number;
}

export default function SportsAd({
  label = "Advertisement",
  className = "",
  minHeight = 100,
}: SportsAdProps) {
  const [ad, setAd] = useState<SerializedAd | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadAd() {
      try {
        const response = (
          await fetchPublicSportsAds()
        ) as AdsResponse;

        if (cancelled) return;

        const ads = Array.isArray(response?.ads)
          ? response.ads
          : [];

        setAd(ads[0] || null);
      } catch (error) {
        console.error(
          "Failed to load sports advertisement:",
          error
        );

        if (!cancelled) {
          setAd(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAd();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading || !ad) {
    return null;
  }

  return (
    <TribeAdCard
      ad={ad}
      placement="sports"
      label={label}
      className={className}
      minHeight={minHeight}
    />
  );
}