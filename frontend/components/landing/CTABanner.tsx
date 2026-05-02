"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { SignUpButton } from "@clerk/nextjs";
import { useTranslation } from "@/lib/hooks/use-translation";

export function CTABanner() {
  const { t } = useTranslation();

  return (
      <section className="relative overflow-hidden bg-gradient-to-br from-primary via-primary/95 to-primary/90 py-20 sm:py-28">
        <div className="absolute inset-0 bg-leaf-pattern opacity-10" />
        <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <h2 className="mb-6 font-serif text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl lg:text-5xl">
              {t("landing.ctaBannerTitle")}
            </h2>
            <p className="mb-10 text-lg leading-relaxed text-primary-foreground/90 sm:text-xl">
              {t("landing.ctaBannerDescription")}
            </p>
          <SignUpButton mode="modal">
            <Button 
              size="lg" 
              className="group h-14 min-w-[240px] bg-primary px-10 text-lg font-semibold text-primary-foreground shadow-2xl shadow-primary/30 transition-all hover:bg-primary/90 hover:scale-105 hover:shadow-3xl"
            >
              {t("landing.ctaBannerButton")}
              <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Button>
          </SignUpButton>
            <p className="mt-6 text-sm text-primary-foreground/80">
              {t("landing.ctaBannerSubtext")}
            </p>
          </div>
        </div>
      </section>
  );
}
