"use client";

import {
  useEffect,
  useRef,
} from "react";

import type { Ad } from "@/lib/ads";

type AdRendererProps = {
  ad: Ad;
  className?: string;
};

export default function AdRenderer({
  ad,
  className = "",
}: AdRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;

    if (!container || !ad.html_code || ad.type === "custom") {
      return;
    }

    // Ad HTML must come from trusted, admin-managed content.
    container.innerHTML = ad.html_code;

    // Scripts inserted through innerHTML do not execute.
    // Recreate them so external ad-network scripts can run.
    const originalScripts = Array.from(
      container.querySelectorAll("script")
    );

    const activeScripts: HTMLScriptElement[] = [];

    originalScripts.forEach((originalScript) => {
      const script = document.createElement("script");

      Array.from(originalScript.attributes).forEach(
        (attribute) => {
          script.setAttribute(
            attribute.name,
            attribute.value
          );
        }
      );

      script.textContent = originalScript.textContent;

      originalScript.replaceWith(script);
      activeScripts.push(script);
    });

    return () => {
      container.innerHTML = "";
      activeScripts.length = 0;
    };
  }, [ad.id, ad.html_code, ad.type]);

  if (ad.type === "custom") {
    if (!ad.image_url) {
      return null;
    }

    return (
      <div className={className}>
        <a
          href={ad.target_url || undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={ad.title || ad.name}
          className="block overflow-hidden rounded-xl"
        >
          <img
            src={ad.image_url}
            alt={ad.title || ad.name}
            className="h-auto w-full rounded-xl object-cover"
            loading="lazy"
          />
        </a>
      </div>
    );
  }

  if (!ad.html_code) {
    return null;
  }

  return (
    <div className={className}>
      <div
        ref={containerRef}
        className="w-full overflow-hidden"
      />
    </div>
  );
}