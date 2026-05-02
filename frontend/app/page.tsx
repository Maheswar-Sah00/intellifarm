"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Hero } from "@/components/landing/Hero";
import { TrustBar } from "@/components/landing/TrustBar";
import { ValuePropSection } from "@/components/landing/ValuePropSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { FeatureSection } from "@/components/landing/FeatureSection";
import { WhyChooseUs } from "@/components/landing/WhyChooseUs";
import { UseCasesSection } from "@/components/landing/UseCasesSection";
import { TestimonialSection } from "@/components/landing/TestimonialSection";
import { CTABanner } from "@/components/landing/CTABanner";
import { useOffline } from "@/lib/hooks/use-offline";
import { getFarms } from "@/lib/api-mock/farms";

export default function Home() {
  const router = useRouter();
  const user = useStore((state) => state.user);
  const setFarms = useStore((state) => state.setFarms);
  useOffline();

  useEffect(() => {
    // If user is logged in, redirect to dashboard
    if (user) {
      router.push("/farms");
      return;
    }
    // Load demo farms for landing page
    getFarms().then(setFarms).catch(console.error);
  }, [user, router, setFarms]);

  // Don't render landing page if user is logged in (will redirect)
  if (user) {
    return null;
  }

  return (
    <div className="flex w-full flex-col">
      <Hero />
      <TrustBar />
      <ValuePropSection />
      <HowItWorks />
      <FeatureSection />
      <WhyChooseUs />
      <UseCasesSection />
      <TestimonialSection />
      <CTABanner />
    </div>
  );
}
