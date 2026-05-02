"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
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

export default function Home() {
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  useOffline();

  useEffect(() => {
    // If user is logged in, redirect to dashboard
    if (isLoaded && isSignedIn) {
      router.push("/farms");
      return;
    }
  }, [isSignedIn, isLoaded, router]);

  // Don't render landing page if user is logged in (will redirect)
  if (isLoaded && isSignedIn) {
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
