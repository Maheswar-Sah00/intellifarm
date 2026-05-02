"use client";

import { Quote } from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";

export function TestimonialSection() {
  const { t } = useTranslation();

  return (
    <section className="bg-muted/30 py-20 sm:py-28">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="relative rounded-2xl border-2 border-primary/20 bg-gradient-to-br from-white to-primary/5 p-10 shadow-xl sm:p-14 overflow-hidden">
            <div 
              className="absolute inset-0 bg-cover bg-center opacity-10"
              style={{
                backgroundImage: "url('/wheat-field-hero.jpg')",
                backgroundSize: "cover",
                backgroundPosition: "center"
              }}
            />
            <div className="absolute right-8 top-8 h-24 w-24 rounded-full bg-primary/5 blur-3xl" />
            <div className="relative z-10">
              <div className="mb-8 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
                <Quote className="h-7 w-7 text-primary" />
              </div>
              <blockquote className="mb-8 font-serif text-2xl italic leading-relaxed text-foreground sm:text-3xl">
                "{t("landing.testimonialQuote")}"
              </blockquote>
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-white text-xl font-bold shadow-lg">
                  R
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    {t("landing.testimonialAttribution")}
                  </p>
                  <p className="text-sm text-muted-foreground">{t("landing.testimonialLocation")}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
