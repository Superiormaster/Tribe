import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: {
    default: "Tribe Founding Creators | Find Your Tribe",
    template: "%s | Tribe Founding Creators",
  },
  description:
    "Join the Tribe Founding Creators programme. Explore Tribe, introduce your creativity and become part of the platform's first generation of creators.",
  openGraph: {
    title: "Tribe Founding Creators | Find Your Tribe",
    description:
      "Be part of Tribe's beginning. Discover the platform and apply to become a Founding Creator.",
    type: "website",
    siteName: "Tribe",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tribe Founding Creators",
    description:
      "Discover Tribe and apply to become part of its first generation of creators.",
  },
};

interface FoundingCreatorsLayoutProps {
  children: ReactNode;
}

export default function FoundingCreatorsLayout({
  children,
}: FoundingCreatorsLayoutProps) {
  return <>{children}</>;
}
