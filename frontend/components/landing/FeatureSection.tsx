"use client";

import {
  CloudRain,
  Satellite,
  Camera,
  Cpu,
  Target,
  BarChart3,
  Bell,
} from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";

export function FeatureSection() {
  const { t } = useTranslation();

  const features = [
    {
      icon: CloudRain,
      title: t("landing.feature1Title"),
      description: t("landing.feature1Description"),
    },
    {
      icon: Satellite,
      title: t("landing.feature2Title"),
      description: t("landing.feature2Description"),
    },
    {
      icon: Camera,
      title: t("landing.feature3Title"),
      description: t("landing.feature3Description"),
    },
    {
      icon: Cpu,
      title: t("landing.feature4Title"),
      description: t("landing.feature4Description"),
    },
    {
      icon: Target,
      title: t("landing.feature5Title"),
      description: t("landing.feature5Description"),
    },
    {
      icon: BarChart3,
      title: t("landing.feature6Title"),
      description: t("landing.feature6Description"),
    },
    {
      icon: Bell,
      title: t("landing.feature7Title"),
      description: t("landing.feature7Description"),
    },
  ];

  return (
    <section className="bg-primary/5 py-20 sm:py-28">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center mb-16">
          <h2 className="mb-4 font-serif text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            {t("landing.featuresTitle")}
          </h2>
          <p className="text-lg leading-relaxed text-muted-foreground">
            {t("landing.featuresSubtitle")}
          </p>
        </div>
        <div className="mx-auto grid max-w-7xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={index}
                className="group relative rounded-xl border border-primary/20 bg-white p-6 shadow-sm transition-all duration-300 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-1"
              >
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/80 text-white shadow-md transition-transform group-hover:scale-110">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mb-2 text-lg font-semibold tracking-tight text-foreground">
                  {feature.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
