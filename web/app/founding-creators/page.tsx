import FoundingHero from "@/components/founding-creators/FoundingHero";
import TribeShowcase from "@/components/founding-creators/TribeShowcase";
import FeatureSlideshow from "@/components/founding-creators/FeatureSlideshow";
import CreatorBenefits from "@/components/founding-creators/CreatorBenefits";
import CreatorCategories from "@/components/founding-creators/CreatorCategories";
import HowItWorks from "@/components/founding-creators/HowItWorks";
import CreatorCTA from "@/components/founding-creators/CreatorCTA";
import FoundingFooter from "@/components/founding-creators/FoundingFooter";

export default function FoundingCreatorsPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#080D19]">
      <FoundingHero />

      <TribeShowcase />

      <FeatureSlideshow />

      <CreatorBenefits />

      <CreatorCategories />

      <HowItWorks />

      <CreatorCTA />

      <FoundingFooter />
    </main>
  );
}
