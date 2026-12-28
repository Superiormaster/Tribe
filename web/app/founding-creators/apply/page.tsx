import type { Metadata } from "next";
import ApplicationForm from "@/components/founding-creators/ApplicationForm";

export const metadata: Metadata = {
  title: "Apply to Become a Founding Creator | Tribe",
  description:
    "Apply to join the Tribe Founding Creators programme and be part of the early creator experience on Tribe.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function FoundingCreatorApplyPage() {
  return <ApplicationForm />;
}
