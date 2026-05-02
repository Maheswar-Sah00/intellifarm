"use client";

import { Shield, Clock, Target } from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";

export function ValuePropSection() {
  const { t } = useTranslation();

  const benefits = [
    {
      icon: Shield,
      title: t("landing.valueProp1Title"),
      description: t("landing.valueProp1Description"),
    },
    {
      icon: Clock,
      title: t("landing.valueProp2Title"),
      description: t("landing.valueProp2Description"),
    },
    {
      icon: Target,
      title: t("landing.valueProp3Title"),
      description: t("landing.valueProp3Description"),
    },
  ];

  return (
    <section className="bg-background py-20 sm:py-28">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={index}
                  className="group relative rounded-2xl border border-border/50 bg-gradient-to-br from-background to-muted/30 p-8 transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1"
                >
                  <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-primary/5 blur-3xl transition-opacity group-hover:opacity-50" />
                  <div className="relative">
                    <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 text-primary shadow-lg shadow-primary/10 transition-transform group-hover:scale-110">
                      <Icon className="h-7 w-7" />
                    </div>
                    <h3 className="mb-3 text-xl font-bold tracking-tight text-foreground">
                      {benefit.title}
                    </h3>
                    <p className="text-base leading-relaxed text-muted-foreground">
                      {benefit.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
