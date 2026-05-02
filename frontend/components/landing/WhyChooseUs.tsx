"use client";

import { Brain, Zap, Eye, Scale, User, CheckCircle2, TrendingUp, BarChart3 } from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";

export function WhyChooseUs() {
  const { t } = useTranslation();

  const advantages = [
    {
      icon: Brain,
      title: t("landing.whyChooseUs1Title"),
      description: t("landing.whyChooseUs1Description"),
      stat: t("landing.whyChooseUs1Stat"),
      statLabel: t("landing.whyChooseUs1StatLabel"),
      highlight: true,
    },
    {
      icon: Zap,
      title: t("landing.whyChooseUs2Title"),
      description: t("landing.whyChooseUs2Description"),
      stat: t("landing.whyChooseUs2Stat"),
      statLabel: t("landing.whyChooseUs2StatLabel"),
      highlight: false,
    },
    {
      icon: Eye,
      title: t("landing.whyChooseUs3Title"),
      description: t("landing.whyChooseUs3Description"),
      stat: t("landing.whyChooseUs3Stat"),
      statLabel: t("landing.whyChooseUs3StatLabel"),
      highlight: false,
    },
    {
      icon: Scale,
      title: t("landing.whyChooseUs4Title"),
      description: t("landing.whyChooseUs4Description"),
      stat: t("landing.whyChooseUs4Stat"),
      statLabel: t("landing.whyChooseUs4StatLabel"),
      highlight: false,
    },
    {
      icon: User,
      title: t("landing.whyChooseUs5Title"),
      description: t("landing.whyChooseUs5Description"),
      stat: t("landing.whyChooseUs5Stat"),
      statLabel: t("landing.whyChooseUs5StatLabel"),
      highlight: false,
    },
  ];

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-background via-primary/5 to-background py-20 sm:py-28">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-topographic opacity-30" />
      <div className="absolute right-0 top-0 h-96 w-96 rounded-full bg-primary/5 blur-3xl" />
      <div className="absolute bottom-0 left-0 h-96 w-96 rounded-full bg-primary/5 blur-3xl" />
      
      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center mb-16">
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-primary">{t("landing.competitiveAdvantage")}</span>
          </div>
          <h2 className="mb-4 font-serif text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            {t("landing.whyChooseUsTitle")}
          </h2>
          <p className="text-lg leading-relaxed text-muted-foreground">
            {t("landing.whyChooseUsSubtitle")}
          </p>
        </div>
        
        <div className="mx-auto max-w-7xl">
          {/* Featured Card - First Advantage */}
          <div className="mb-8 grid gap-6 lg:grid-cols-2">
            {advantages.slice(0, 1).map((advantage, index) => {
              const Icon = advantage.icon;
              return (
                <div
                  key={index}
                  className="group relative overflow-hidden rounded-2xl border-2 border-primary/30 bg-gradient-to-br from-primary/10 via-white to-primary/5 p-8 shadow-xl transition-all duration-500 hover:border-primary/50 hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-1"
                >
                  <div className="absolute right-0 top-0 h-64 w-64 rounded-full bg-primary/10 blur-3xl transition-opacity group-hover:opacity-50" />
                  <div className="relative z-10">
                    <div className="mb-6 flex items-center justify-between">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-white shadow-lg shadow-primary/30 transition-transform group-hover:scale-110 group-hover:rotate-3">
                        <Icon className="h-8 w-8" />
                      </div>
                      <div className="text-right">
                        <div className="text-3xl font-bold text-primary">{advantage.stat}</div>
                        <div className="text-xs font-medium text-muted-foreground">{advantage.statLabel}</div>
                      </div>
                    </div>
                    <h3 className="mb-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                      {advantage.title}
                    </h3>
                    <p className="text-base leading-relaxed text-muted-foreground">
                      {advantage.description}
                    </p>
                    <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-primary">
                      <TrendingUp className="h-4 w-4" />
                      <span>{t("landing.industryLeading")}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            
            {/* Comparison Card */}
            <div className="group relative overflow-hidden rounded-2xl border-2 border-primary/20 bg-gradient-to-br from-white to-primary/5 p-8 shadow-lg transition-all duration-300 hover:border-primary/30 hover:shadow-xl">
              <div className="absolute right-0 top-0 h-48 w-48 rounded-full bg-primary/5 blur-2xl" />
              <div className="relative z-10">
                <div className="mb-4 flex items-center gap-3">
                  <BarChart3 className="h-6 w-6 text-primary" />
                  <h3 className="text-xl font-bold text-foreground">{t("landing.whyWeStandOut")}</h3>
                </div>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/20">
                      <CheckCircle2 className="h-3 w-3 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{t("landing.standOut1Title")}</p>
                      <p className="text-xs text-muted-foreground">{t("landing.standOut1Description")}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/20">
                      <CheckCircle2 className="h-3 w-3 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{t("landing.standOut2Title")}</p>
                      <p className="text-xs text-muted-foreground">{t("landing.standOut2Description")}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/20">
                      <CheckCircle2 className="h-3 w-3 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{t("landing.standOut3Title")}</p>
                      <p className="text-xs text-muted-foreground">{t("landing.standOut3Description")}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Grid of Remaining Advantages */}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {advantages.slice(1).map((advantage, index) => {
              const Icon = advantage.icon;
              return (
                <div
                  key={index + 1}
                  className="group relative overflow-hidden rounded-xl border-2 border-primary/20 bg-gradient-to-br from-white to-primary/5 p-6 shadow-md transition-all duration-300 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10 hover:-translate-y-1"
                >
                  <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-primary/5 blur-2xl transition-opacity group-hover:opacity-50" />
                  <div className="relative z-10">
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 text-primary shadow-md transition-transform group-hover:scale-110">
                        <Icon className="h-6 w-6" />
                      </div>
                    </div>
                    <div className="mb-3 text-right">
                      <div className="text-2xl font-bold text-primary">{advantage.stat}</div>
                      <div className="text-xs font-medium text-muted-foreground">{advantage.statLabel}</div>
                    </div>
                    <h3 className="mb-2 text-lg font-bold tracking-tight text-foreground">
                      {advantage.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {advantage.description}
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
