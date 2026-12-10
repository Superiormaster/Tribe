"use client";

import Script from "next/script";

type AdNetworkScriptProps = {
  id: string;
  src: string;
  strategy?: "beforeInteractive" | "afterInteractive" | "lazyOnload";
  onLoad?: () => void;
  onError?: () => void;
};

export default function AdNetworkScript({
  id,
  src,
  strategy = "afterInteractive",
  onLoad,
  onError,
}: AdNetworkScriptProps) {
  if (!id || !src) {
    return null;
  }

  return (
    <Script
      id={id}
      src={src}
      strategy={strategy}
      onLoad={onLoad}
      onError={onError}
    />
  );
}