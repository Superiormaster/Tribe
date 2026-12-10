import { useEffect } from "react";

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
  useEffect(() => {
    if (!id || !src) return;

    // External ad-network JavaScript cannot run in React Native.
    // Keep callbacks available for API compatibility.
  }, [id, src, strategy, onLoad, onError]);

  return null;
}