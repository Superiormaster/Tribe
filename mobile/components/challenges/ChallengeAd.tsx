"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/utils/api";
import TribeAdCard, {
  SerializedAd,
} from "@/components/advertising/TribeAdCard";

interface AdsResponse {
  success?: boolean;
  ads?: SerializedAd[];
}

interface ChallengeAdProps {
  label?: string;
  className?: string;
  minHeight?: number;
}

export default function ChallengeAd({
  label = "Advertisement",
  className = "",
  minHeight = 100,
}: ChallengeAdProps) {
  const [ad, setAd] = useState<SerializedAd | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadAd() {
      try {
        const response = await apiRequest(
          "api/advertising/serve?placement=challenges&limit=3"
        ) as AdsResponse;

        if (cancelled) return;

        const ads = Array.isArray(response?.ads)
          ? response.ads
          : [];

        setAd(ads[0] || null);
      } catch (error) {
        console.error(
          "Failed to load challenge advertisement:",
          error
        );

        if (!cancelled) {
          setAd(null);
        }
      }
    }

    loadAd();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!ad) {
    return null;
  }

  return (
    <TribeAdCard
      ad={ad}
      placement="challenges"
      label={label}
      className={className}
      minHeight={minHeight}
    />
  );
}